import type { CaptureToken } from "./capture-token";
import { onlineColumnOf } from "./companion-candidates";
import type { DraftMeta } from "./draft-meta";
import { findPost, imageKeyOf, nowInSeconds, type PostRow } from "./post-row";

/** 検証を終えた下書き */
export interface NewDraft {
    token: CaptureToken;
    meta: DraftMeta;
    image: Uint8Array<ArrayBuffer>;
}

/** 下書きを保存した結果。created は新しく作ったとき、existing は既にあったとき */
export type StoreDraftResult =
    | "created"
    | "existing"
    | "draft_discarded"
    | "image_mismatch";

/** 既にある行に同じトークンで再び送られたときの扱い。resume は、前回の途中から続ける */
export const resolveRetry = (
    existing: Pick<PostRow, "status" | "image_sha256">,
    imageSha256: string,
): Exclude<StoreDraftResult, "created"> | "resume" => {
    switch (existing.status) {
        case "uploading":
            return existing.image_sha256 === imageSha256
                ? "resume"
                : "image_mismatch";
        case "discarded":
            return "draft_discarded";
        default:
            return "existing";
    }
};

const sha256Hex = async (bytes: Uint8Array<ArrayBuffer>): Promise<string> =>
    Array.from(
        new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
        (byte) => byte.toString(16).padStart(2, "0"),
    ).join("");

/** uploading の行を足す。同じトークンの行が既にあれば、何も変えずに false */
const insertUploading = async (
    db: D1Database,
    { token, meta, image }: NewDraft,
    imageSha256: string,
): Promise<boolean> => {
    const columns = {
        id: token.jti,
        status: "uploading",
        player_uuid: token.sub,
        server: token.server,
        world: token.world,
        x: token.pos.x,
        y: token.pos.y,
        z: token.pos.z,
        captured_at: token.iat,
        nearby: JSON.stringify(token.nearby),
        online: onlineColumnOf(token),
        width: meta.width,
        height: meta.height,
        image_bytes: image.byteLength,
        image_sha256: imageSha256,
        blurhash: meta.blurhash,
        shader_state: meta.shader.state,
        shader_pack: meta.shader.pack,
        shader_profile: meta.shader.profile,
        mod_version: meta.client.mod,
        minecraft_version: meta.client.minecraft,
        created_at: nowInSeconds(),
    };
    // 列名は上の固定のキーだけで、値はすべて bind で渡す
    const names = Object.keys(columns);
    const { meta: result } = await db
        .prepare(
            `INSERT INTO moristagram_posts (${names.join(", ")})
             VALUES (${names.map(() => "?").join(", ")})
             ON CONFLICT (id) DO NOTHING`,
        )
        .bind(...Object.values(columns))
        .run();
    return result.changes > 0;
};

/**
 * 画像を R2 に、情報を D1 に保存して下書きにする。
 * 行を先に uploading で作るので、途中で失敗しても、同じトークンと同じ画像の再送で続きから進められる
 */
export const storeDraft = async (
    db: D1Database,
    bucket: R2Bucket,
    draft: NewDraft,
): Promise<StoreDraftResult> => {
    const id = draft.token.jti;
    const imageSha256 = await sha256Hex(draft.image);
    const resolveExisting = async () => {
        const existing = await findPost(db, id);
        if (!existing) {
            throw new Error(`下書き ${id} の行がありません`);
        }
        return resolveRetry(existing, imageSha256);
    };

    if (!(await insertUploading(db, draft, imageSha256))) {
        const retry = await resolveExisting();
        if (retry !== "resume") {
            return retry;
        }
    }
    await bucket.put(imageKeyOf(id), draft.image, {
        httpMetadata: { contentType: "image/avif" },
    });
    const { meta } = await db
        .prepare(
            "UPDATE moristagram_posts SET status = 'draft' WHERE id = ? AND status = 'uploading'",
        )
        .bind(id)
        .run();
    if (meta.changes > 0) {
        return "created";
    }
    // 並行した別の処理が先に進めていたので、その状態に従う
    const settled = await resolveExisting();
    if (settled === "resume") {
        throw new Error(`下書き ${id} を確定できません`);
    }
    return settled;
};

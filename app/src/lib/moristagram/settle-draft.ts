import type { PostCrop } from "./post-crop";
import { nowInSeconds } from "./post-row";

/** 投稿画面で決めた内容 */
export interface PublishedContent {
    caption: string | null;
    station: { id: string; name: string; townSlug: string | null } | null;
    /** 一緒にいた人の UUID */
    companions: string[];
    /** 座標を載せるか。シェーダーは選べず、使っていれば必ず載せる */
    showCoordinates: boolean;
    /** 見せる範囲。確かめ終えたもの (isValidCrop)。null なら画像全体 */
    crop: PostCrop | null;
}

/**
 * 下書きを投稿にする。下書きでなければ何も変えない。
 * batch は 1 つのトランザクションなので、同時に 2 回押されても、一緒にいた人まで含めて先の 1 回だけが残る
 */
export const publishDraft = async (
    db: D1Database,
    id: string,
    content: PublishedContent,
): Promise<void> => {
    await db.batch([
        // 状態を変える前に、まだ下書きのときだけ足す
        db
            .prepare(
                `INSERT INTO moristagram_post_players (post_id, player_uuid)
                 SELECT DISTINCT posts.id, companions.value
                 FROM moristagram_posts AS posts, json_each(?) AS companions
                 WHERE posts.id = ? AND posts.status = 'draft'`,
            )
            .bind(JSON.stringify(content.companions), id),
        db
            .prepare(
                `UPDATE moristagram_posts
                 SET status = 'posted', caption = ?, station_id = ?, station_name = ?,
                     town_slug = ?, show_shader = 1, show_coordinates = ?,
                     crop_x = ?, crop_y = ?, crop_width = ?, crop_height = ?, posted_at = ?
                 WHERE id = ? AND status = 'draft'`,
            )
            .bind(
                content.caption,
                content.station?.id ?? null,
                content.station?.name ?? null,
                content.station?.townSlug ?? null,
                Number(content.showCoordinates),
                // 4 つはそろって null か、そろって値があるかのどちらか
                content.crop?.x ?? null,
                content.crop?.y ?? null,
                content.crop?.width ?? null,
                content.crop?.height ?? null,
                nowInSeconds(),
                id,
            ),
    ]);
};

/** 下書きを破棄する。画像と行は定期処理が消す。下書きでなければ何も変えない */
export const discardDraft = async (
    db: D1Database,
    id: string,
): Promise<void> => {
    await db
        .prepare(
            "UPDATE moristagram_posts SET status = 'discarded' WHERE id = ? AND status = 'draft'",
        )
        .bind(id)
        .run();
};

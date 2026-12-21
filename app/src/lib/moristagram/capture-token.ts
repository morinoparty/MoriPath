import { JwtError, type JwtJwks, verify } from "@tsndr/cloudflare-worker-jwt";
import { z } from "zod";

// サーバーの時計のずれとして許す秒数
const CLOCK_TOLERANCE_SECONDS = 30;

// ハイフン付きの小文字の UUID。統合版のプレイヤーは UUID のバージョンを持たないため、桁だけを見る
const uuidSchema = z
    .string()
    .regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);

// 撮影トークンの jti はランダムな UUID (v4)。そのまま投稿の ID と R2 のキーになる
export const postIdSchema = z
    .string()
    .regex(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );

// 撮影したとき同じサーバーにいた人の上限。moripa-utils もこの数までしか入れない
export const MAX_ONLINE_PLAYERS = 100;

// iss / aud / exp は署名と一緒に verify で確かめるため、ここでは使う値の形だけを見る
const captureTokenSchema = z
    .object({
        sub: uuidSchema,
        jti: postIdSchema,
        iat: z.int().positive(),
        server: z.enum(["main", "res", "lobby"]),
        world: z.string().min(1),
        pos: z.object({ x: z.int(), y: z.int(), z: z.int() }),
        nearby: z.array(uuidSchema),
        // 同じサーバーにいたほかの人 (nearby を含む)。これを付けない前の mod のトークンもある
        online: z.array(uuidSchema).max(MAX_ONLINE_PLAYERS).optional(),
    })
    // online の無い前のトークンは、近くにいた人だけが同じサーバーにいたとみなす
    .transform(({ online, ...claims }) => ({
        ...claims,
        online: online ?? claims.nearby,
    }));

/** 撮影トークンの中身 (moripa-utils が署名した、撮影者・場所・近くと同じサーバーのプレイヤー) */
export type CaptureToken = z.output<typeof captureTokenSchema>;

/** 検証の結果。断るときは、API がそのまま返すエラーコードを持つ */
export type CaptureTokenResult =
    | { ok: true; token: CaptureToken }
    | { ok: false; error: "invalid_token" | "token_expired" };

const INVALID_TOKEN = { ok: false, error: "invalid_token" } as const;

/**
 * Authorization ヘッダーの撮影トークンを検証する。
 * トークンの問題は結果で返し、鍵の一覧が壊れているなど moripath 側の問題は例外にする
 */
export const verifyCaptureToken = async (
    authorization: string | null,
    jwks: JwtJwks,
): Promise<CaptureTokenResult> => {
    const token = /^Bearer (\S+)$/i.exec(authorization ?? "")?.[1];
    if (!token) {
        return INVALID_TOKEN;
    }
    try {
        const verified = await verify(token, jwks, {
            algorithms: ["ES256"],
            typ: "moristagram-upload+jwt",
            iss: "moripa-utils",
            aud: "moristagram-upload",
            requireExp: true,
            clockTolerance: CLOCK_TOLERANCE_SECONDS,
            throwError: true,
        });
        // kid が無いと一覧のすべての鍵が試されるため、必ず付いていることを求める
        if (!verified?.header.kid) {
            return INVALID_TOKEN;
        }
        const claims = captureTokenSchema.safeParse(verified.payload);
        return claims.success
            ? { ok: true, token: claims.data }
            : INVALID_TOKEN;
    } catch (error) {
        if (!(error instanceof JwtError)) {
            throw error;
        }
        if (error.code === "EXPIRED") {
            return { ok: false, error: "token_expired" };
        }
        // mod には理由を返さないため、鍵の設定もれに気づけるようログに残す (トークンは出さない)
        console.warn("撮影トークンを検証できません:", error.code);
        return INVALID_TOKEN;
    }
};

import { env } from "cloudflare:workers";
import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { authMiddleware } from "../../../../lib/auth-middleware";
import { postIdSchema } from "../../../../lib/moristagram/capture-token";
import { getPlayerUuid } from "../../../../lib/moristagram/player-uuid";
import {
    type PostLikeState,
    setPostLike,
} from "../../../../lib/moristagram/post-likes";

/**
 * サインイン中のプレイヤーのいいねを liked の状態にする (設計 7.9)。切り替えではないので、何度送っても結果は同じ。
 * 変えたあとの数と状態を返す。無い・投稿済みでない投稿や、UUID を取れないときは null を返し、何も変えない
 */
export const updatePostLike = createServerFn({ method: "POST" })
    // RPC として直接呼べるため、ここでもサインインを確かめる
    .middleware([authMiddleware])
    .validator(z.object({ id: z.string(), liked: z.boolean() }))
    .handler(async ({ data: { id, liked } }): Promise<PostLikeState | null> => {
        if (!postIdSchema.safeParse(id).success) {
            return null;
        }
        // いいねは Minecraft の UUID (MineAuth の sub) ごとに 1 つ。セッションの user.id は使わない
        const playerUuid = await getPlayerUuid(getRequest().headers);
        if (!playerUuid) {
            return null;
        }
        return setPostLike(env.MORISTAGRAM_DB, {
            postId: id,
            playerUuid,
            liked,
        });
    });

import { env } from "cloudflare:workers";
import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { authMiddleware } from "../../../../lib/auth-middleware";
import { postIdSchema } from "../../../../lib/moristagram/capture-token";
import { deleteOwnPost } from "../../../../lib/moristagram/delete-post";
import { getPlayerUuid } from "../../../../lib/moristagram/player-uuid";
import type { DeletePostResult } from "../-types/post-detail";

/**
 * 撮影者が自分の投稿を消す (設計 7.10)。消すと戻せない。
 * 撮影者かは、投稿の画面と同じく MineAuth のアクセストークンの sub で確かめる。
 * 無い・投稿済みでない・別のプレイヤーのものは、どれも同じ not-found にして区別させない
 */
export const deletePost = createServerFn({ method: "POST" })
    // RPC として直接呼べるため、ここでもサインインを確かめる
    .middleware([authMiddleware])
    .validator(z.object({ id: z.string() }))
    .handler(async ({ data: { id } }): Promise<DeletePostResult> => {
        if (!postIdSchema.safeParse(id).success) {
            return { kind: "not-found" };
        }
        const playerUuid = await getPlayerUuid(getRequest().headers);
        if (!playerUuid) {
            return { kind: "unavailable" };
        }
        const deleted = await deleteOwnPost(
            env.MORISTAGRAM_DB,
            env.MORISTAGRAM_IMAGES,
            { id, playerUuid },
        );
        return { kind: deleted ? "deleted" : "not-found" };
    });

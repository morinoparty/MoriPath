import { env } from "cloudflare:workers";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { authMiddleware } from "../../../../lib/auth-middleware";
import { postIdSchema } from "../../../../lib/moristagram/capture-token";
import {
    findPublishedPost,
    type PublishedPost,
} from "../../../../lib/moristagram/published-post";

/**
 * 投稿済みのもりすたぐらむを 1 件取る。
 * 形の違う ID・無い・下書き・破棄したものは、どれも同じ null にして、見られない理由を区別させない
 */
export const getPublishedPost = createServerFn()
    // RPC として直接呼べるため、ここでもサインインを確かめる
    .middleware([authMiddleware])
    .validator(z.object({ id: z.string() }))
    .handler(async ({ data: { id } }): Promise<PublishedPost | null> =>
        // 投稿の ID は UUID なので、それ以外は D1 に問い合わせない
        postIdSchema.safeParse(id).success
            ? findPublishedPost(env.MORISTAGRAM_DB, id)
            : null,
    );

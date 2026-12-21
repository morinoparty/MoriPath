import { env } from "cloudflare:workers";
import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { authMiddleware } from "../../../../lib/auth-middleware";
import { postIdSchema } from "../../../../lib/moristagram/capture-token";
import { getPlayerUuid } from "../../../../lib/moristagram/player-uuid";
import { readPostLikes } from "../../../../lib/moristagram/post-likes";
import { findPublishedPost } from "../../../../lib/moristagram/published-post";
import { findRelatedPosts } from "../../../../lib/moristagram/related-posts";
import { getMcApiUrl } from "../../../../lib/player-api";
import { lookupPlayerNames } from "../../../../lib/player-names";
import type { PostDetail } from "../-types/post-detail";

/**
 * 投稿済みのもりすたぐらむを 1 件、詳細の画面に出すもの一式と一緒に取る。
 * 形の違う ID・無い・下書き・破棄・削除したものは、どれも同じ null にして、見られない理由を区別させない。
 * 投稿した人と一緒にいた人の名前、いいね、ほかの写真もここでそろえ、最初の HTML から出す
 */
export const getPublishedPost = createServerFn()
    // RPC として直接呼べるため、ここでもサインインを確かめる
    .middleware([authMiddleware])
    .validator(z.object({ id: z.string() }))
    .handler(async ({ data: { id } }): Promise<PostDetail | null> => {
        // 投稿の ID は UUID なので、それ以外は D1 に問い合わせない
        if (!postIdSchema.safeParse(id).success) {
            return null;
        }
        const db = env.MORISTAGRAM_DB;
        const { headers } = getRequest();
        // 待ち時間を短くするため、互いに要らないものは同時に読む
        const [post, playerUuid, related] = await Promise.all([
            findPublishedPost(db, id, {
                lookupNames: (uuids) => lookupPlayerNames(getMcApiUrl(), uuids),
            }),
            // 撮影者か・いいねしたかは、セッションの user.id ではなく MineAuth の sub で決める
            getPlayerUuid(headers),
            findRelatedPosts(db, id),
        ]);
        if (!post) {
            return null;
        }
        return {
            post,
            likes: await readPostLikes(db, id, playerUuid),
            viewer: {
                canLike: playerUuid !== null,
                isPoster: playerUuid !== null && playerUuid === post.player.id,
            },
            related,
        };
    });

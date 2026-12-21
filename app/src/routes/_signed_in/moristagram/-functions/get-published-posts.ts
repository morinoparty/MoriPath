import { env } from "cloudflare:workers";
import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { authMiddleware } from "../../../../lib/auth-middleware";
import { getPlayerUuid } from "../../../../lib/moristagram/player-uuid";
import {
    type FeedPostPage,
    withPostLikes,
} from "../../../../lib/moristagram/post-likes";
import { listPublishedPosts } from "../../../../lib/moristagram/published-post";
import { getMcApiUrl } from "../../../../lib/player-api";
import { lookupPlayerNames } from "../../../../lib/player-names";

// 1 回に読む投稿の数。画像は縮小せずに届くため、1 ページを少なめにする。タグと撮影者の一覧も同じ
export const PAGE_SIZE = 12;

/** 一覧の続きの位置。前のページの最後の投稿 */
export const cursorSchema = z.object({
    postedAt: z.int().nonnegative(),
    id: z.string(),
});

/**
 * サインイン中の全員に見せる、投稿済みのもりすたぐらむを新しい順に 1 ページ分取る。
 * 投稿した人の名前と、投稿ごとのいいね (数と、見ている人がいいねしたか) もここでそろえ、
 * ブラウザで引き直さない
 */
export const getPublishedPosts = createServerFn()
    // RPC として直接呼べるため、ここでもサインインを確かめる
    .middleware([authMiddleware])
    .validator(z.object({ cursor: cursorSchema.nullable() }))
    .handler(async ({ data: { cursor } }): Promise<FeedPostPage> => {
        const db = env.MORISTAGRAM_DB;
        // 待ち時間を短くするため、ページと見ている人の UUID は同時に取る。
        // いいねしたかは、セッションの user.id ではなく MineAuth の sub で決める (詳細と同じ)
        const [page, playerUuid] = await Promise.all([
            listPublishedPosts(db, {
                cursor,
                limit: PAGE_SIZE,
                lookupNames: (uuids) => lookupPlayerNames(getMcApiUrl(), uuids),
            }),
            getPlayerUuid(getRequest().headers),
        ]);
        // ページの投稿のいいねは、1 つの SQL でまとめて読む
        return withPostLikes(db, page, playerUuid);
    });

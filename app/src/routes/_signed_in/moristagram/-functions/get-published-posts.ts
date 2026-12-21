import { env } from "cloudflare:workers";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { authMiddleware } from "../../../../lib/auth-middleware";
import {
    listPublishedPosts,
    type PublishedPostPage,
} from "../../../../lib/moristagram/published-post";

// 1 回に読む投稿の数。画像は縮小せずに届くため、1 ページを少なめにする
const PAGE_SIZE = 12;

/** 一覧の続きの位置。前のページの最後の投稿 */
const cursorSchema = z.object({
    postedAt: z.int().nonnegative(),
    id: z.string(),
});

/** サインイン中の全員に見せる、投稿済みのもりすたぐらむを新しい順に 1 ページ分取る */
export const getPublishedPosts = createServerFn()
    // RPC として直接呼べるため、ここでもサインインを確かめる
    .middleware([authMiddleware])
    .validator(z.object({ cursor: cursorSchema.nullable() }))
    .handler(({ data: { cursor } }): Promise<PublishedPostPage> =>
        listPublishedPosts(env.MORISTAGRAM_DB, {
            cursor,
            limit: PAGE_SIZE,
        }),
    );

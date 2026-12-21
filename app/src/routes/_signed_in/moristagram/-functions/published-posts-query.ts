import { infiniteQueryOptions } from "@tanstack/react-query";
import type { PublishedPostCursor } from "../../../../lib/moristagram/published-post";
import { getPublishedPosts } from "./get-published-posts";
import { readFeedPage } from "./read-feed-page";

/**
 * もりすたぐらむの一覧。最初のページは loader で取り、続きは一覧の終わりが近づいたら 1 ページずつ足す。
 * 投稿の時刻と ID は書き換わらないため、続きの位置は前のページの最後の投稿で決める。
 * その投稿があとで削除されても、時刻と ID で比べるだけなので続きは取れる。
 * 投稿ごとのいいねも同じページで受け取り、読み始めた時刻を添えて詳細と取り置きを分け合う
 */
export const publishedPostsQueryOptions = infiniteQueryOptions({
    queryKey: ["moristagram", "posts"],
    queryFn: ({ pageParam }) =>
        readFeedPage(() => getPublishedPosts({ data: { cursor: pageParam } })),
    initialPageParam: null as PublishedPostCursor | null,
    // 最後のページでは null が返り、それ以上は読まない
    getNextPageParam: (lastPage) => lastPage.nextCursor,
});

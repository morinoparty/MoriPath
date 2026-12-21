import { infiniteQueryOptions } from "@tanstack/react-query";
import type { PublishedPostCursor } from "../../../../lib/moristagram/published-post";
import { getPublishedPosts } from "./get-published-posts";

/**
 * もりすたぐらむの一覧。最初のページは loader で取り、続きは一覧の終わりが近づいたら 1 ページずつ足す。
 * 投稿は消えも書き換わりもしないため、続きの位置は前のページの最後の投稿で決める
 */
export const publishedPostsQueryOptions = infiniteQueryOptions({
    queryKey: ["moristagram", "posts"],
    queryFn: ({ pageParam }) =>
        getPublishedPosts({ data: { cursor: pageParam } }),
    initialPageParam: null as PublishedPostCursor | null,
    // 最後のページでは null が返り、それ以上は読まない
    getNextPageParam: (lastPage) => lastPage.nextCursor,
});

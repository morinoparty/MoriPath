import { infiniteQueryOptions } from "@tanstack/react-query";
import type { PublishedPostCursor } from "../../../../lib/moristagram/published-post";
import { getPlayerPosts, getTagPosts } from "./get-filtered-posts";
import { publishedPostsQueryOptions } from "./published-posts-query";
import { readFeedPage } from "./read-feed-page";

// 一覧と同じキーの下に置く。投稿を消したときに一覧の取り置きを捨てると、タグと撮影者の一覧も一緒に捨てる
const filteredKeyOf = (...parts: string[]) =>
    [...publishedPostsQueryOptions.queryKey, ...parts] as const;

/** そのタグの一覧 (設計 7.12)。続きの位置の決め方は一覧と同じ */
export const tagPostsQueryOptions = (tag: string) =>
    infiniteQueryOptions({
        queryKey: filteredKeyOf("tag", tag),
        // 一覧と同じく、いいねを読み始めた時刻を添える
        queryFn: ({ pageParam }) =>
            readFeedPage(() =>
                getTagPosts({ data: { tag, cursor: pageParam } }),
            ),
        initialPageParam: null as PublishedPostCursor | null,
        // 最後のページでは null が返り、それ以上は読まない
        getNextPageParam: (lastPage) => lastPage.nextCursor,
    });

/** その撮影者の一覧 (設計 7.12)。playerId はハイフン付きの小文字の UUID */
export const playerPostsQueryOptions = (playerId: string) =>
    infiniteQueryOptions({
        queryKey: filteredKeyOf("player", playerId),
        queryFn: ({ pageParam }) =>
            readFeedPage(() =>
                getPlayerPosts({ data: { playerId, cursor: pageParam } }),
            ),
        initialPageParam: null as PublishedPostCursor | null,
        getNextPageParam: (lastPage) => lastPage.nextCursor,
    });

import {
    type MutationFilters,
    mutationOptions,
    type QueryClient,
} from "@tanstack/react-query";
import type { PostLikeState } from "../../../../lib/moristagram/post-likes";

// いいねは、一覧と詳細で同じ状態を見せる (設計 7.9)。どちらの画面も TanStack Query の同じ置き場を見る。
// - サーバーから最後に受け取った状態は、投稿ごとのクエリに取り置く (時刻つき)
// - 押した直後の状態は、送っている途中の要求 (mutation) の値として置く。一覧で押してすぐ詳細を開いても、押した状態が見える
// React に依存しないので、テストでは QueryClient だけで確かめる

/** 投稿ごとの、サーバーから最後に受け取ったいいねの状態の取り置き */
export const postLikeQueryKey = (postId: string) =>
    ["moristagram", "post-likes", postId] as const;

/** 投稿ごとの、いいねの要求 */
const postLikeMutationKey = (postId: string) =>
    ["moristagram", "post-like", postId] as const;

/** その投稿への、送り終えていないいいねの要求 (押した順に並ぶ) */
export const pendingLikeFilters = (postId: string): MutationFilters => ({
    mutationKey: postLikeMutationKey(postId),
    status: "pending",
});

/**
 * 画面に見せるいいねの状態。
 * 送っている途中の要求があれば最後に押した状態を、無ければ取り置きと画面が読み込んだ状態のうち新しいほうを見せる
 */
export const shownLikeState = ({
    pending,
    cached,
    cachedAt,
    loaded,
    loadedAt,
}: {
    /** 送り終えていない要求が持つ、押した直後の状態。押した順 */
    pending: readonly PostLikeState[];
    /** 取り置き。まだ無ければ undefined */
    cached: PostLikeState | undefined;
    /** 取り置きを置いた時刻 (ミリ秒) */
    cachedAt: number;
    /** 画面 (一覧のページや詳細の loader) が読み込んだ状態 */
    loaded: PostLikeState;
    /** 画面がいいねを読み始めた時刻 (ミリ秒) */
    loadedAt: number;
}): PostLikeState =>
    pending.at(-1) ??
    (cached !== undefined && cachedAt >= loadedAt ? cached : loaded);

/**
 * 画面が読み込んだ状態で、取り置きを差し替えるか。
 * 取り置きより後に読み始めたもの (ほかの人のいいねで数が変わったとき) だけで差し替え、
 * 送っている途中なら、サーバーの答えを待つ
 */
export const shouldStoreLoadedLikes = ({
    hasPending,
    cachedAt,
    loadedAt,
}: {
    hasPending: boolean;
    cachedAt: number;
    loadedAt: number;
}): boolean => !hasPending && loadedAt > cachedAt;

/**
 * サーバーの答えを取り置く時刻。最初の HTML のページはサーバーの時計で読み始めた時刻を持つため、
 * ブラウザの時計が遅れていても、押した答えがそれより古いことにならないようにする
 */
export const confirmedAt = (cachedAt: number, now: number): number =>
    Math.max(now, cachedAt + 1);

/**
 * いいねの要求。押した直後に見せる状態を受け取り、liked の状態だけをサーバーに送る。
 * 同じ投稿への要求は、一覧と詳細のどちらで押しても押した順に 1 つずつ送り、答えを取り置きに置く
 */
export const postLikeMutationOptions = ({
    queryClient,
    postId,
    send,
    onError,
}: {
    queryClient: QueryClient;
    postId: string;
    /** liked の状態にして、変えたあとの状態を返す。変えられなかったら null */
    send: (liked: boolean) => Promise<PostLikeState | null>;
    /** 送れなかったとき (知らせを出す) */
    onError?: () => void;
}) =>
    mutationOptions({
        mutationKey: postLikeMutationKey(postId),
        mutationFn: async (next: PostLikeState): Promise<PostLikeState> => {
            const result = await send(next.liked);
            // 投稿が消えた・UUID を取れないなど、変えられなかったときは失敗として戻す
            if (!result) {
                throw new Error("いいねできませんでした");
            }
            return result;
        },
        // 続けて押されても、押した順に送り、最後に押した状態を残す
        scope: { id: `moristagram-like-${postId}` },
        retry: false,
        onSuccess: (result) => {
            const cachedAt =
                queryClient.getQueryState(postLikeQueryKey(postId))
                    ?.dataUpdatedAt ?? 0;
            queryClient.setQueryData(postLikeQueryKey(postId), result, {
                updatedAt: confirmedAt(cachedAt, Date.now()),
            });
        },
        onError,
    });

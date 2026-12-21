import {
    skipToken,
    useMutation,
    useMutationState,
    useQuery,
    useQueryClient,
} from "@tanstack/react-query";
import { useEffect } from "react";
import { showToast } from "../../../../components/toaster";
import type { PostLikeState } from "../../../../lib/moristagram/post-likes";
import {
    pendingLikeFilters,
    postLikeMutationOptions,
    postLikeQueryKey,
    shouldStoreLoadedLikes,
    shownLikeState,
} from "./post-like-cache";
import { toggledLikeState } from "./toggle-like";
import { updatePostLike } from "./update-post-like";

// 取り置きを残す長さ。TanStack Router が loader の結果を取り置く長さ (既定 30 分) にそろえる
const LIKE_CACHE_MS = 30 * 60 * 1000;

/**
 * 一覧と詳細のいいね。押した時点で表示を変え、サーバーの答えを待たない (設計 7.9)。
 * 同じ投稿への要求は押した順に 1 つずつ送り、全部終わったら、サーバーから最後に受け取った状態を見せる。
 * 失敗したときも同じで、押す前の状態に戻る。
 *
 * 状態は TanStack Query の投稿ごとの置き場で一覧と詳細が分け合う (post-like-cache)。
 * 一覧で押してから詳細を開いても、詳細で押してから一覧に戻っても、同じ状態が見える。
 * 画面が読み込んだ状態のほうが取り置きより新しければ (ほかの人のいいねで数が変わったとき)、取り置きを差し替える
 */
export const usePostLike = (
    postId: string,
    /** 画面 (一覧のページや詳細の loader) が読み込んだ状態 */
    loadedLikes: PostLikeState,
    /** 画面がいいねを読み始めた時刻 (ミリ秒) */
    loadedAt: number,
) => {
    const queryClient = useQueryClient();
    const { data: cached, dataUpdatedAt: cachedAt } = useQuery({
        queryKey: postLikeQueryKey(postId),
        // 自分では取りに行かず、画面が読み込んだ状態とサーバー関数の答えだけを置く
        queryFn: skipToken,
        initialData: loadedLikes,
        initialDataUpdatedAt: loadedAt,
        gcTime: LIKE_CACHE_MS,
    });
    // 送り終えていない要求が持つ、押した直後の状態 (ほかの画面で押したものも含む)
    const pending = useMutationState({
        filters: pendingLikeFilters(postId),
        select: (mutation) => mutation.state.variables as PostLikeState,
    });
    const hasPending = pending.length > 0;

    useEffect(() => {
        if (shouldStoreLoadedLikes({ hasPending, cachedAt, loadedAt })) {
            queryClient.setQueryData(postLikeQueryKey(postId), loadedLikes, {
                updatedAt: loadedAt,
            });
        }
    }, [queryClient, postId, loadedLikes, loadedAt, cachedAt, hasPending]);

    const mutation = useMutation(
        postLikeMutationOptions({
            queryClient,
            postId,
            send: (liked) => updatePostLike({ data: { id: postId, liked } }),
            onError: () => {
                showToast({ type: "error", title: "いいねできませんでした" });
            },
        }),
    );

    const shown = shownLikeState({
        pending,
        cached,
        cachedAt,
        loaded: loadedLikes,
        loadedAt,
    });
    return {
        ...shown,
        // 押した直後に見せる状態を、要求の値として送る。どの画面からもこの値が見える
        onToggle: () => mutation.mutate(toggledLikeState(shown)),
    };
};

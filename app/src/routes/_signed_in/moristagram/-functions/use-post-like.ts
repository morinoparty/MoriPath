import {
    skipToken,
    useMutation,
    useQuery,
    useQueryClient,
} from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { showToast } from "../../../../components/toaster";
import type { PostLikeState } from "../../../../lib/moristagram/post-likes";
import { toggledLikeState } from "./toggle-like";
import { updatePostLike } from "./update-post-like";

// 取り置きを残す長さ。TanStack Router が loader の結果を取り置く長さ (既定 30 分) にそろえる
const LIKE_CACHE_MS = 30 * 60 * 1000;

/** 投稿ごとの、サーバーから最後に受け取ったいいねの状態の取り置き */
export const postLikeQueryKey = (postId: string) =>
    ["moristagram", "post-likes", postId] as const;

/**
 * 詳細のいいね。押した時点で表示を変え、サーバーの答えを待たない (設計 7.9)。
 * 同じ投稿への要求は押した順に 1 つずつ送り、全部終わったら、サーバーから最後に受け取った状態を見せる。
 * 失敗したときも同じで、押す前の状態に戻る。
 *
 * サーバーから受け取った状態は、投稿ごとに TanStack Query に取り置く。
 * ほかの写真から別の投稿へ移って戻ると、loader の古い結果が先に出るため、それより新しい取り置きを優先する。
 * loader が読み直した結果のほうが新しければ (ほかの人のいいねで数が変わったとき)、取り置きを差し替える
 */
export const usePostLike = (
    postId: string,
    /** loader が返した状態 */
    loadedLikes: PostLikeState,
    /** loader が読み終えた時刻 (ミリ秒) */
    loadedAt: number,
) => {
    const queryClient = useQueryClient();
    const { data: confirmed, dataUpdatedAt } = useQuery({
        queryKey: postLikeQueryKey(postId),
        // 自分では取りに行かず、loader とサーバー関数の答えだけを置く
        queryFn: skipToken,
        initialData: loadedLikes,
        initialDataUpdatedAt: loadedAt,
        gcTime: LIKE_CACHE_MS,
    });
    // 押した直後の、サーバーの答えを待っているあいだに見せる状態
    const [optimistic, setOptimistic] = useState<PostLikeState | null>(null);
    // 送り終えていない要求の数
    const pending = useRef(0);

    useEffect(() => {
        if (pending.current === 0 && loadedAt > dataUpdatedAt) {
            queryClient.setQueryData(postLikeQueryKey(postId), loadedLikes, {
                updatedAt: loadedAt,
            });
        }
    }, [queryClient, postId, loadedLikes, loadedAt, dataUpdatedAt]);

    const mutation = useMutation({
        mutationFn: async (liked: boolean): Promise<PostLikeState> => {
            const result = await updatePostLike({
                data: { id: postId, liked },
            });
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
            queryClient.setQueryData(postLikeQueryKey(postId), result);
        },
        onError: () => {
            showToast({ type: "error", title: "いいねできませんでした" });
        },
        onSettled: () => {
            pending.current -= 1;
            // 全部終わったら、取り置き (サーバーの答え) を見せる。ほかの人のいいねで数が変わっていれば、ここで合う
            if (pending.current === 0) {
                setOptimistic(null);
            }
        },
    });

    // skipToken では取り置きが無い型になるため、念のため loader の状態で補う
    const shown = optimistic ?? confirmed ?? loadedLikes;
    return {
        ...shown,
        onToggle: () => {
            const next = toggledLikeState(shown);
            setOptimistic(next);
            pending.current += 1;
            mutation.mutate(next.liked);
        },
    };
};

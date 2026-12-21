import { useMutation } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { showToast } from "../../../../components/toaster";
import type { PostLikeState } from "../../../../lib/moristagram/post-likes";
import { toggledLikeState } from "./toggle-like";
import { updatePostLike } from "./update-post-like";

/**
 * 詳細のいいね。押した時点で表示を変え、サーバーの答えを待たない (設計 7.9)。
 * 同じ投稿への要求は押した順に 1 つずつ送り、最後の答えを表示に戻す。
 * 失敗したら、サーバーから最後に受け取った状態に戻す
 */
export const usePostLike = (postId: string, initial: PostLikeState) => {
    // 画面に見せている状態 (押した直後は、まだサーバーが答えていない)
    const [shown, setShown] = useState(initial);
    // サーバーから最後に受け取った状態。失敗したときはここへ戻す
    const confirmed = useRef(initial);
    // 送り終えていない要求の数。全部終わってから表示をサーバーの答えにそろえる
    const pending = useRef(0);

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
            confirmed.current = result;
        },
        onError: () => {
            showToast({ type: "error", title: "いいねできませんでした" });
        },
        onSettled: () => {
            pending.current -= 1;
            // ほかの人のいいねで数が変わっていれば、ここで合わせる
            if (pending.current === 0) {
                setShown(confirmed.current);
            }
        },
    });

    return {
        ...shown,
        onToggle: () => {
            const next = toggledLikeState(shown);
            setShown(next);
            pending.current += 1;
            mutation.mutate(next.liked);
        },
    };
};

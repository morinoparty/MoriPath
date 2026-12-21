import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import type { DeletePostResult } from "../-types/post-detail";
import { deletePost } from "./delete-post";
import { publishedPostsQueryOptions } from "./published-posts-query";

// サーバー関数まで届かなかった・途中で失敗したときの案内
const FAILED_MESSAGE = "削除できませんでした。もう一度ためしてね。";
// MineAuth から UUID を取れず、撮影者か確かめられなかったときの案内
const UNAVAILABLE_MESSAGE =
    "ログインを確かめられませんでした。少し待ってから、もう一度ためしてね。";

/**
 * 撮影者が自分の投稿を消す (設計 7.10)。
 * 消えたら (もう無かった場合も) 一覧の取り置きを捨て、履歴を置き換えて一覧へ移る
 */
export const useDeletePost = (postId: string) => {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const mutation = useMutation({
        mutationFn: (): Promise<DeletePostResult> =>
            deletePost({ data: { id: postId } }),
        // 消すと戻せないため、自動では送り直さない
        retry: false,
        onSuccess: (result) => {
            if (result.kind === "unavailable") {
                return;
            }
            // 前に開いた一覧に消した投稿が残らないよう、捨てて最初のページから取り直させる
            queryClient.removeQueries({
                queryKey: publishedPostsQueryOptions.queryKey,
            });
            // 戻るで消した投稿の詳細に戻らないよう、履歴は置き換える
            void navigate({ to: "/moristagram", replace: true });
        },
    });
    const errorMessage = mutation.isError
        ? FAILED_MESSAGE
        : mutation.data?.kind === "unavailable"
          ? UNAVAILABLE_MESSAGE
          : null;
    return {
        onDelete: () => mutation.mutate(),
        // 送り終えてから画面が切り替わるまでのあいだも、もう一度は押させない
        deleting:
            mutation.isPending ||
            (mutation.isSuccess && mutation.data.kind !== "unavailable"),
        errorMessage,
    };
};

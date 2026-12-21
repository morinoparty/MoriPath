import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { publishedPostsQueryOptions } from "../-functions/published-posts-query";
import { PostForm } from "./-components/post-form";
import { PostView } from "./-components/post-view";
import { getPostDraft } from "./-functions/get-post-draft";
import { usePostForm } from "./-functions/use-post-form";
import type { PostDraft, PostDraftResult } from "./-types/post-draft";

const searchSchema = z.object({
    /** 下書きの ID。mod が開く URL に付いている */
    id: z.string().optional().catch(undefined),
});

export const Route = createFileRoute("/_signed_in/moristagram/post/")({
    validateSearch: searchSchema,
    // タブバーを出さず、戻るボタンの上部バーで移動する下層ページ
    staticData: { subPage: true },
    loaderDeps: ({ search }) => ({ id: search.id }),
    loader: async ({ deps: { id } }): Promise<PostDraftResult> => {
        const result: PostDraftResult = id
            ? await getPostDraft({ data: { id } })
            : { kind: "not-found" };
        // 投稿済みの下書きを開き直したら、その投稿へ移す (自分の投稿のときだけ posted が返る)
        if (id && result.kind === "posted") {
            throw redirect({
                to: "/moristagram/$id",
                params: { id },
                replace: true,
            });
        }
        return result;
    },
    component: PostPage,
});

function PostPage() {
    const result = Route.useLoaderData();
    // 別の下書きへ移ったら、書きかけの入力や破棄の案内を持ち越さないよう作り直す
    const { id } = Route.useSearch();
    return <PostContent key={id} result={result} />;
}

function PostContent({ result }: { result: PostDraftResult }) {
    const navigate = useNavigate();
    const queryClient = useQueryClient();

    if (result.kind === "draft") {
        return (
            <PostView>
                <DraftForm
                    draft={result.draft}
                    onSettled={(action) => {
                        if (action === "publish") {
                            // 前に開いた一覧が残っていると新しい投稿が載らないため、捨てて最初のページから取り直させる
                            queryClient.removeQueries({
                                queryKey: publishedPostsQueryOptions.queryKey,
                            });
                        }
                        // 終わったあとに押すものを残さず、投稿も破棄もそのまま一覧へ移す。
                        // 戻るでフォームに戻らないよう、履歴は置き換える
                        void navigate({ to: "/moristagram", replace: true });
                    }}
                />
            </PostView>
        );
    }
    // 投稿済みは loader がその投稿へ移すため、ここに来るのは下書きが見つからないときだけ
    return <PostView notice="not-found" />;
}

function DraftForm({
    draft,
    onSettled,
}: {
    draft: PostDraft;
    onSettled: (action: "publish" | "discard") => void;
}) {
    const form = usePostForm(draft, onSettled);
    // 一緒にいた人の名前は、loader の時点でサーバーが引いてある
    return <PostForm draft={draft} {...form} />;
}

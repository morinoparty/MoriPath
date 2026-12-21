import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { OwnerNameProvider } from "../../shop/-components/owner-name";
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
    loader: async ({ deps: { id } }): Promise<PostDraftResult> =>
        id ? getPostDraft({ data: { id } }) : { kind: "not-found" },
    component: PostPage,
});

function PostPage() {
    const result = Route.useLoaderData();
    // 別の下書きへ移ったら、書きかけの入力や破棄の案内を持ち越さないよう作り直す
    const { id } = Route.useSearch();
    return <PostContent key={id} result={result} />;
}

function PostContent({ result }: { result: PostDraftResult }) {
    const router = useRouter();
    const [isDiscarded, setIsDiscarded] = useState(false);

    if (result.kind === "draft") {
        return (
            <PostView>
                <DraftForm
                    draft={result.draft}
                    onSettled={(action) => {
                        setIsDiscarded(action === "discard");
                        // 投稿済みか見つからないかは、今の状態を読み直して決める
                        void router.invalidate();
                    }}
                />
            </PostView>
        );
    }
    // 自分で破棄した直後は「見つかりません」ではなく、破棄できたことを伝える
    return (
        <PostView
            notice={
                isDiscarded && result.kind === "not-found"
                    ? "discarded"
                    : result.kind
            }
        />
    );
}

function DraftForm({
    draft,
    onSettled,
}: {
    draft: PostDraft;
    onSettled: (action: "publish" | "discard") => void;
}) {
    const form = usePostForm(draft, onSettled);
    return (
        // 一緒にいた人の名前は、UUID からブラウザで引く
        <OwnerNameProvider>
            <PostForm draft={draft} {...form} />
        </OwnerNameProvider>
    );
}

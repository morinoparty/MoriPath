import { createFileRoute, notFound } from "@tanstack/react-router";
import { OwnerNameProvider } from "../shop/-components/owner-name";
import { PostDetailView } from "./-components/post-detail-view";
import { getPublishedPost } from "./-functions/get-published-post";

export const Route = createFileRoute("/_signed_in/moristagram/$id")({
    // タブバーを出さず、戻るボタンの上部バーで移動する下層ページ
    staticData: { subPage: true },
    loader: async ({ params }) => {
        const post = await getPublishedPost({ data: { id: params.id } });
        // 無い・下書き・破棄したものは、どれも同じ 404 にする
        if (!post) {
            throw notFound();
        }
        return { post };
    },
    component: PostDetailPage,
    notFoundComponent: () => <PostDetailView post={null} />,
});

function PostDetailPage() {
    const { post } = Route.useLoaderData();
    return (
        // 投稿した人と一緒にいた人の名前は、UUID からブラウザで引く
        <OwnerNameProvider>
            <PostDetailView post={post} />
        </OwnerNameProvider>
    );
}

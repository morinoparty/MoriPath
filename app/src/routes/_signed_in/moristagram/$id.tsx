import { createFileRoute, notFound } from "@tanstack/react-router";
import { PostDetailView } from "./-components/post-detail-view";
import { getPublishedPost } from "./-functions/get-published-post";
import { useDeletePost } from "./-functions/use-delete-post";
import { usePostLike } from "./-functions/use-post-like";
import type { PostDetail } from "./-types/post-detail";

export const Route = createFileRoute("/_signed_in/moristagram/$id")({
    // タブバーを出さず、戻るボタンの上部バーで移動する下層ページ
    staticData: { subPage: true },
    loader: async ({ params }) => {
        // 一覧と同じく、いいねを読み始めた時刻を取り置きと比べる。読んでいるあいだに一覧で押したいいねを、古い答えで上書きしない
        const likesReadAt = Date.now();
        const detail = await getPublishedPost({ data: { id: params.id } });
        // 無い・下書き・破棄・削除したものは、どれも同じ 404 にする
        if (!detail) {
            throw notFound();
        }
        return { detail, likesReadAt };
    },
    component: PostDetailPage,
    notFoundComponent: () => <PostDetailView post={null} />,
});

function PostDetailPage() {
    const { detail, likesReadAt } = Route.useLoaderData();
    // ほかの写真から別の投稿へ移ったら、削除の途中の状態を持ち越さないよう作り直す
    return (
        <PostDetailContent
            key={detail.post.id}
            detail={detail}
            loadedAt={likesReadAt}
        />
    );
}

function PostDetailContent({
    detail,
    loadedAt,
}: {
    detail: PostDetail;
    loadedAt: number;
}) {
    const { post, viewer, related } = detail;
    // いいねは一覧と同じ置き場で分け合う。一覧で押した状態がここでも見える
    const like = usePostLike(post.id, detail.likes, loadedAt);
    const owner = useDeletePost(post.id);
    // 投稿した人と一緒にいた人の名前、いいね、ほかの写真は、loader の時点でサーバーがそろえてある
    return (
        <PostDetailView
            post={post}
            like={{
                count: like.count,
                liked: like.liked,
                // UUID を取れないときは、数だけを見せて押させない
                onToggle: viewer.canLike ? like.onToggle : undefined,
            }}
            owner={viewer.isPoster ? owner : undefined}
            related={related}
        />
    );
}

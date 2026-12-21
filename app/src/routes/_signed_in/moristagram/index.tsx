import { useSuspenseInfiniteQuery } from "@tanstack/react-query";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { FeedPostLike } from "./-components/feed-post-like";
import { FeedView } from "./-components/feed-view";
import { publishedPostsQueryOptions } from "./-functions/published-posts-query";

export const Route = createFileRoute("/_signed_in/moristagram/")({
    staticData: { tab: "moristagram" },
    // 最初のページは loader で取りそろえて出す。前に開いたときの一覧が残っていればそれをすぐ出し、
    // 古くなっていれば裏で取り直して新しい投稿を足す
    loader: ({ context }) =>
        context.queryClient.ensureInfiniteQueryData({
            ...publishedPostsQueryOptions,
            revalidateIfStale: true,
        }),
    component: MoristagramPage,
    // 投稿を待つあいだは、一覧の形のスケルトンを先に出す
    pendingComponent: MoristagramPending,
    // 既定の案内の代わりに、再読み込みできる一覧の画面を出す
    errorComponent: MoristagramError,
});

function MoristagramPage() {
    const {
        data,
        hasNextPage,
        isFetchingNextPage,
        isFetchNextPageError,
        fetchNextPage,
    } = useSuspenseInfiniteQuery(publishedPostsQueryOptions);
    const router = useRouter();
    // ヘッダーの顔アイコンには、ホームと同じくサインインの情報を使う
    const { session } = Route.useRouteContext();
    // いいねを押せるか (MineAuth から UUID を取れたか) は、最初のページで決める
    const canLike = data.pages[0]?.canLike ?? false;
    return (
        // 投稿した人の名前といいねは、ページを取るサーバー関数が入れてある
        <FeedView
            session={session}
            posts={data.pages.flatMap((page) => page.posts)}
            renderLike={(post) => (
                <FeedPostLike post={post} canLike={canLike} />
            )}
            hasMore={hasNextPage}
            loadingMore={isFetchingNextPage}
            loadMoreFailed={isFetchNextPageError}
            // 読んでいる途中にもう一度呼ばれても、読み直さずに今の読み込みを待つ
            onLoadMore={() => void fetchNextPage({ cancelRefetch: false })}
            onRetry={() => router.invalidate()}
        />
    );
}

function MoristagramPending() {
    const { session } = Route.useRouteContext();
    return (
        <FeedView session={session} posts={null} loading onRetry={() => {}} />
    );
}

function MoristagramError() {
    const router = useRouter();
    const { session } = Route.useRouteContext();
    // invalidate で loader を取り直し、エラー境界も元に戻す
    return (
        <FeedView
            session={session}
            posts={null}
            onRetry={() => router.invalidate()}
        />
    );
}

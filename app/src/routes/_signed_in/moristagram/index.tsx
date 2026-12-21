import { useSuspenseInfiniteQuery } from "@tanstack/react-query";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { OwnerNameProvider } from "../shop/-components/owner-name";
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
    pendingComponent: () => (
        <FeedView posts={null} loading onRetry={() => {}} />
    ),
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
    return (
        // 投稿した人の名前は、表示したカードの分だけブラウザで引く
        <OwnerNameProvider>
            <FeedView
                posts={data.pages.flatMap((page) => page.posts)}
                hasMore={hasNextPage}
                loadingMore={isFetchingNextPage}
                loadMoreFailed={isFetchNextPageError}
                onLoadMore={() => void fetchNextPage()}
                onRetry={() => router.invalidate()}
            />
        </OwnerNameProvider>
    );
}

function MoristagramError() {
    const router = useRouter();
    // invalidate で loader を取り直し、エラー境界も元に戻す
    return <FeedView posts={null} onRetry={() => router.invalidate()} />;
}

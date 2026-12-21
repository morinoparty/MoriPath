import { useSuspenseInfiniteQuery } from "@tanstack/react-query";
import {
    createFileRoute,
    notFound,
    redirect,
    useRouter,
} from "@tanstack/react-router";
import { FeedPostLike } from "../-components/feed-post-like";
import { FilteredFeedView } from "../-components/filtered-feed-view";
import { resolveTagParam } from "../-functions/filtered-feed-param";
import { tagPostsQueryOptions } from "../-functions/filtered-posts-query";

export const Route = createFileRoute("/_signed_in/moristagram/tags/$tag")({
    // タブバーを出さず、戻るボタンの上部バーで移動する下層ページ
    staticData: { subPage: true },
    // notFound は beforeLoad ではなく loader で投げ、このページの「見つかりません」を出す
    loader: async ({ context, params }) => {
        // 形の正しくない値は「見つかりません」、正規化すると変わる値 (大文字など) は正規化した URL に移す
        const resolved = resolveTagParam(params.tag);
        if (resolved.kind === "notFound") {
            throw notFound();
        }
        if (resolved.kind === "redirect") {
            throw redirect({
                to: "/moristagram/tags/$tag",
                params: { tag: resolved.value },
                replace: true,
            });
        }
        // 一覧と同じく、前に開いたときの取り置きがあればすぐ出し、古ければ裏で取り直す
        await context.queryClient.ensureInfiniteQueryData({
            ...tagPostsQueryOptions(resolved.value),
            revalidateIfStale: true,
        });
    },
    component: TagFeedPage,
    pendingComponent: () => (
        <FilteredFeedView kind="tag" header={null} posts={null} loading />
    ),
    errorComponent: TagFeedError,
    notFoundComponent: () => (
        <FilteredFeedView kind="tag" header={null} posts={null} notFound />
    ),
});

function TagFeedPage() {
    const { tag } = Route.useParams();
    const {
        data,
        hasNextPage,
        isFetchingNextPage,
        isFetchNextPageError,
        fetchNextPage,
    } = useSuspenseInfiniteQuery(tagPostsQueryOptions(tag));
    const router = useRouter();
    // いいねを押せるか (MineAuth から UUID を取れたか) は、最初のページで決める
    const canLike = data.pages[0]?.canLike ?? false;
    return (
        <FilteredFeedView
            kind="tag"
            // 見出しは最初のページに入っている
            header={data.pages[0]?.header ?? null}
            posts={data.pages.flatMap((page) => page.posts)}
            // 一覧と同じく、押すと詳細と状態を分け合ういいね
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

function TagFeedError() {
    const router = useRouter();
    // invalidate で loader を取り直し、エラー境界も元に戻す
    return (
        <FilteredFeedView
            kind="tag"
            header={null}
            posts={null}
            onRetry={() => router.invalidate()}
        />
    );
}

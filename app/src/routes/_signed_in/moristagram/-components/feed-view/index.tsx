import { Button } from "@morinoparty/chlorophyll-react/components";
import { sva } from "../../../../../../styled-system/css";
import { HomeHeader } from "../../../../../components/home-header";
import type { SessionData } from "../../../../../lib/server-functions";
import type { FeedPostItem } from "../../-types/feed";
import { FeedList, type FeedListProps, FeedSkeleton } from "../feed-list";

const feedViewStyle = sva({
    slots: ["root", "body", "title", "message", "messageTitle", "messageText"],
    base: {
        // ホームと同じヘッダーを上に置き、本文といっしょにスクロールで流す (上に留めない)
        root: {
            display: "flex",
            flexDirection: "column",
            // ヘッダーの上下の余白 (8px) と合わせて、ホームと同じ safe area + 16px の高さにそろえる
            paddingTop: "calc(env(safe-area-inset-top) + {spacing.2})",
        },
        // 写真は画面の横幅いっぱいに出すため、本文の左右の余白は投稿の文字の側で取る
        body: {
            display: "flex",
            flexDirection: "column",
            gap: "4",
            paddingTop: "2",
        },
        // 見出しは画面に出さず、読み上げのときだけ使う (ヘッダーのすぐ下から投稿を並べる)
        title: {
            srOnly: true,
        },
        // 空のときと読み込めなかったときの案内。見出しと一言を左に寄せて置く
        message: {
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-start",
            gap: "2",
            paddingX: "4",
        },
        messageTitle: {
            fontSize: "17px",
            fontWeight: "bold",
            lineHeight: "1.5",
            color: "colorPalette.fg",
        },
        messageText: {
            fontSize: "15px",
            lineHeight: "1.7",
            color: "colorPalette.fg.muted",
        },
    },
});

export interface FeedViewProps {
    /** ヘッダーの顔アイコンとメニューに使う */
    session: SessionData;
    /** 新しい順の投稿。読み込めなかったときは null */
    posts: readonly FeedPostItem[] | null;
    /** 投稿ごとのいいね。ルートが押せるいいねを渡す。無ければ数だけを見せる */
    renderLike?: FeedListProps["renderLike"];
    /** 最初のページを待っている途中か。一覧の代わりに場所取りを並べる */
    loading?: boolean;
    /** まだ読んでいない、古い投稿があるか */
    hasMore?: boolean;
    /** 続きを読んでいる途中か */
    loadingMore?: boolean;
    /** 続きを読めなかったか */
    loadMoreFailed?: boolean;
    /** 続きを 1 ページ読む。一覧の終わりが近づくと自動で呼ぶ */
    onLoadMore?: () => void;
    /** 読み込めなかったときの再読み込み */
    onRetry: () => void;
}

/** もりすたぐらむの一覧。みんなの投稿を新しい順に並べ、下へ進むと続きを足す */
export const FeedView = ({
    session,
    posts,
    renderLike,
    loading = false,
    hasMore = false,
    loadingMore = false,
    loadMoreFailed = false,
    onLoadMore,
    onRetry,
}: FeedViewProps) => {
    const classes = feedViewStyle();
    return (
        <div className={classes.root}>
            <HomeHeader.Builted session={session} />
            <div className={classes.body}>
                <h1 className={classes.title}>もりすたぐらむ</h1>
                {loading ? (
                    <FeedSkeleton />
                ) : posts === null ? (
                    <div className={classes.message} role="alert">
                        <p className={classes.messageTitle}>
                            投稿を読み込めませんでした
                        </p>
                        <Button intent="secondary" size="sm" onClick={onRetry}>
                            もう一度読み込む
                        </Button>
                    </div>
                ) : posts.length === 0 ? (
                    <div className={classes.message}>
                        <p className={classes.messageTitle}>
                            まだ投稿はありません
                        </p>
                        <p className={classes.messageText}>
                            サーバーで F2
                            を押して撮影し、チャットの［もりすたぐらむに投稿する］を押すと、ここに並ぶよ！
                        </p>
                    </div>
                ) : (
                    <FeedList
                        posts={posts}
                        renderLike={renderLike}
                        hasMore={hasMore}
                        loadingMore={loadingMore}
                        loadMoreFailed={loadMoreFailed}
                        onLoadMore={onLoadMore}
                    />
                )}
            </div>
        </div>
    );
};

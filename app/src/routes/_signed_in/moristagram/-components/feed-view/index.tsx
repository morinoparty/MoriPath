import { Button, Spinner } from "@morinoparty/chlorophyll-react/components";
import { Camera, RotateCw } from "lucide-react";
import { sva } from "../../../../../../styled-system/css";
import { HomeHeader } from "../../../../../components/home-header";
import {
    InlineSkeleton,
    Skeleton,
    skeletonKeys,
} from "../../../../../components/skeleton";
import type { PublishedPostSummary } from "../../../../../lib/moristagram/published-post";
import type { SessionData } from "../../../../../lib/server-functions";
import { useAutoLoad } from "../../-functions/use-auto-load";
import { PostCard } from "../post-card";

// 読み込み中に並べるスケルトンのカードの数
const LOADING_ITEMS = 2;

const feedViewStyle = sva({
    slots: [
        "root",
        "body",
        "title",
        "list",
        "more",
        "moreText",
        "loadMore",
        "skeletonCard",
        "skeletonImage",
        "skeletonBody",
        "status",
        "state",
        "stateIcon",
        "stateText",
    ],
    base: {
        // ホームと同じヘッダーを上に置き、本文といっしょにスクロールで流す (上に留めない)
        root: {
            display: "flex",
            flexDirection: "column",
            // ヘッダーの上下の余白 (8px) と合わせて、ホームと同じ safe area + 16px の高さにそろえる
            paddingTop: "calc(env(safe-area-inset-top) + {spacing.2})",
        },
        body: {
            display: "flex",
            flexDirection: "column",
            gap: "5",
            paddingX: "6",
            paddingTop: "2",
        },
        // 見出しは画面に出さず、読み上げのときだけ使う (ヘッダーのすぐ下から投稿を並べる)
        title: {
            srOnly: true,
        },
        list: {
            display: "flex",
            flexDirection: "column",
            gap: "4",
            listStyle: "none",
            margin: "0",
            padding: "0",
        },
        // 一覧の終わり。続きを読んでいるあいだの印と、続きを読めなかったときの案内
        more: {
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "2",
            minHeight: "10",
        },
        moreText: {
            textStyle: "sm",
            color: "colorPalette.fg.muted",
        },
        // 自動で読むので普段は見せず、キーボードで来たときだけ出す (読み上げからは常に押せる)
        loadMore: {
            srOnly: true,
            _focusVisible: { srOnly: false },
        },
        // 本物のカードと同じ面と角に、画像と文字の場所を取る
        skeletonCard: {
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            bg: "colorPalette.surface",
            borderRadius: "panel",
        },
        skeletonImage: {
            width: "full",
            height: "auto",
            aspectRatio: "16 / 9",
            borderRadius: "0",
        },
        // 投稿した人の行 (顔 32px と 2 行の文字) と同じ高さを取る
        skeletonBody: {
            display: "flex",
            flexDirection: "column",
            gap: "1",
            padding: "4",
            fontSize: "15px",
            lineHeight: "1.5",
        },
        // スケルトンを出しているあいだの、読み上げ用の文
        status: { srOnly: true },
        // 空のときと読み込めなかったときの表示
        state: {
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "3",
            paddingY: "10",
            paddingX: "6",
            bg: "colorPalette.surface",
            borderRadius: "panel",
            textAlign: "center",
        },
        stateIcon: {
            width: "8",
            height: "8",
            color: "colorPalette.fg.muted",
        },
        stateText: {
            fontSize: "15px",
            fontWeight: "medium",
            color: "colorPalette.fg.muted",
            textWrap: "balance",
        },
    },
});

type FeedViewClasses = ReturnType<typeof feedViewStyle>;

/** 読み込み中のカード。画像と、投稿した人の行の場所を取る */
const SkeletonCards = ({ classes }: { classes: FeedViewClasses }) => (
    <>
        <output className={classes.status}>投稿を読み込んでいます</output>
        <ul className={classes.list} aria-hidden>
            {skeletonKeys(LOADING_ITEMS).map((key) => (
                <li key={key} className={classes.skeletonCard}>
                    <Skeleton
                        variant="rect"
                        className={classes.skeletonImage}
                    />
                    <div className={classes.skeletonBody}>
                        <InlineSkeleton width="8em" />
                        <InlineSkeleton width="10em" />
                    </div>
                </li>
            ))}
        </ul>
    </>
);

interface FeedFooterProps {
    classes: FeedViewClasses;
    hasMore: boolean;
    loadingMore: boolean;
    loadMoreFailed: boolean;
    itemCount: number;
    onLoadMore?: () => void;
}

/**
 * 一覧の終わり。目印が画面に近づくと続きを読む。
 * 読んでいるあいだは小さな回転の印、読めなかったときは一言と「もう一度」を出し、最後まで読んだら何も出さない
 */
const FeedFooter = ({
    classes,
    hasMore,
    loadingMore,
    loadMoreFailed,
    itemCount,
    onLoadMore,
}: FeedFooterProps) => {
    const sentinelRef = useAutoLoad({
        hasMore,
        loadingMore,
        loadMoreFailed,
        itemCount,
        onLoadMore,
    });
    if (!hasMore) {
        return null;
    }
    return (
        <div ref={sentinelRef} className={classes.more}>
            {loadingMore ? (
                // Spinner は role="status" で「読み込み中」と読み上げる
                <Spinner size="sm" />
            ) : loadMoreFailed ? (
                // 自動では読み直さないので、押して読み直してもらう
                <>
                    <p className={classes.moreText} role="alert">
                        続きを読み込めませんでした
                    </p>
                    <Button intent="secondary" size="sm" onClick={onLoadMore}>
                        もう一度
                    </Button>
                </>
            ) : (
                <button
                    type="button"
                    className={classes.loadMore}
                    onClick={onLoadMore}
                >
                    続きを読み込む
                </button>
            )}
        </div>
    );
};

export interface FeedViewProps {
    /** ヘッダーの顔アイコンとメニューに使う */
    session: SessionData;
    /** 新しい順の投稿。読み込めなかったときは null */
    posts: readonly PublishedPostSummary[] | null;
    /** 最初のページを待っている途中か。一覧の代わりにスケルトンのカードを並べる */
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

/** もりすたぐらむの一覧。みんなの投稿を新しい順にカードで並べ、一覧の終わりが近づくと続きを足す */
export const FeedView = ({
    session,
    posts,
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
                    <SkeletonCards classes={classes} />
                ) : posts === null ? (
                    <div className={classes.state} role="alert">
                        <p className={classes.stateText}>
                            読み込めませんでした
                        </p>
                        <Button intent="secondary" onClick={onRetry}>
                            <RotateCw size={16} aria-hidden />
                            もう一度読み込む
                        </Button>
                    </div>
                ) : posts.length === 0 ? (
                    <div className={classes.state}>
                        <Camera className={classes.stateIcon} aria-hidden />
                        <p className={classes.stateText}>
                            まだ投稿はありません
                        </p>
                    </div>
                ) : (
                    <>
                        <ul className={classes.list}>
                            {posts.map((post) => (
                                <li key={post.id}>
                                    <PostCard post={post} />
                                </li>
                            ))}
                        </ul>
                        <FeedFooter
                            classes={classes}
                            hasMore={hasMore}
                            loadingMore={loadingMore}
                            loadMoreFailed={loadMoreFailed}
                            itemCount={posts.length}
                            onLoadMore={onLoadMore}
                        />
                    </>
                )}
            </div>
        </div>
    );
};

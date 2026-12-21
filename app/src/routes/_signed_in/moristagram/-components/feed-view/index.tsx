import { Button } from "@morinoparty/chlorophyll-react/components";
import { Camera, RotateCw } from "lucide-react";
import { sva } from "../../../../../../styled-system/css";
import {
    InlineSkeleton,
    Skeleton,
    skeletonKeys,
} from "../../../../../components/skeleton";
import type { PublishedPostSummary } from "../../../../../lib/moristagram/published-post";
import { PostCard } from "../post-card";

// 読み込み中に並べるスケルトンのカードの数
const LOADING_ITEMS = 2;

const feedViewStyle = sva({
    slots: [
        "root",
        "heading",
        "title",
        "lead",
        "list",
        "more",
        "moreText",
        "skeletonCard",
        "skeletonImage",
        "skeletonBody",
        "status",
        "state",
        "stateIcon",
        "stateText",
    ],
    base: {
        root: {
            display: "flex",
            flexDirection: "column",
            gap: "5",
            paddingX: "6",
            paddingTop: "calc(env(safe-area-inset-top) + {spacing.6})",
        },
        heading: {
            display: "flex",
            flexDirection: "column",
            gap: "1",
        },
        title: {
            fontSize: "24px",
            fontWeight: "bold",
            lineHeight: "1.5",
            color: "colorPalette.fg",
        },
        lead: {
            textStyle: "sm",
            color: "colorPalette.fg.muted",
        },
        list: {
            display: "flex",
            flexDirection: "column",
            gap: "4",
            listStyle: "none",
            margin: "0",
            padding: "0",
        },
        // 「もっと見る」と、続きを読めなかったときの案内
        more: {
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "2",
        },
        moreText: {
            textStyle: "sm",
            color: "colorPalette.fg.muted",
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

export interface FeedViewProps {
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
    onLoadMore?: () => void;
    /** 読み込めなかったときの再読み込み */
    onRetry: () => void;
}

/** もりすたぐらむの一覧。みんなの投稿を新しい順にカードで並べ、続きは「もっと見る」で足す */
export const FeedView = ({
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
            <div className={classes.heading}>
                <h1 className={classes.title}>もりすたぐらむ</h1>
                <p className={classes.lead}>
                    みんながサーバーで撮ったスクリーンショット
                </p>
            </div>
            {loading ? (
                <SkeletonCards classes={classes} />
            ) : posts === null ? (
                <div className={classes.state} role="alert">
                    <p className={classes.stateText}>読み込めませんでした</p>
                    <Button intent="secondary" onClick={onRetry}>
                        <RotateCw size={16} aria-hidden />
                        もう一度読み込む
                    </Button>
                </div>
            ) : posts.length === 0 ? (
                <div className={classes.state}>
                    <Camera className={classes.stateIcon} aria-hidden />
                    <p className={classes.stateText}>まだ投稿はありません</p>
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
                    {hasMore && (
                        <div className={classes.more}>
                            {/* 続きを読めなかったことを、押したボタンの近くで知らせる */}
                            {loadMoreFailed && !loadingMore && (
                                <p className={classes.moreText} role="alert">
                                    続きを読み込めませんでした
                                </p>
                            )}
                            <Button
                                intent="secondary"
                                disabled={loadingMore}
                                aria-busy={loadingMore || undefined}
                                onClick={onLoadMore}
                            >
                                {loadingMore ? "読み込み中…" : "もっと見る"}
                            </Button>
                        </div>
                    )}
                </>
            )}
        </div>
    );
};

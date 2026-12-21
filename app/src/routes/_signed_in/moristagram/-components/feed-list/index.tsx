import { Button, Spinner } from "@morinoparty/chlorophyll-react/components";
import type { ReactNode } from "react";
import { sva } from "../../../../../../styled-system/css";
import {
    InlineSkeleton,
    Skeleton,
    skeletonKeys,
} from "../../../../../components/skeleton";
import { useAutoLoad } from "../../-functions/use-auto-load";
import type { FeedPostItem } from "../../-types/feed";
import { FeedPost } from "../feed-post";
import { LikeButton } from "../like-button";

// 読み込み中に並べる場所取りの数 (375px の画面に見える分)
const LOADING_ITEMS = 2;

// 一覧・タグの一覧・撮影者の一覧で共通の、投稿の並びと終わりの部分
const feedListStyle = sva({
    slots: [
        "list",
        "skeletonPost",
        "skeletonImage",
        "skeletonAuthor",
        "skeletonAvatar",
        "skeletonLines",
        "skeletonLikeRow",
        "status",
        "loading",
        "loadingText",
        "failed",
        "failedText",
        "loadMore",
    ],
    base: {
        // 投稿どうしは線や面で区切らず、間隔 (40px) だけで分ける
        list: {
            display: "flex",
            flexDirection: "column",
            gap: "10",
            listStyle: "none",
            margin: "0",
            padding: "0",
        },
        // 本物の投稿と同じ並び (顔と 2 行の文字・横幅いっぱいの写真・いいねと時刻) で場所を取る
        skeletonPost: {
            display: "flex",
            flexDirection: "column",
            gap: "3",
        },
        skeletonImage: {
            width: "full",
            height: "auto",
            aspectRatio: "16 / 9",
            borderRadius: "0",
        },
        skeletonAuthor: {
            display: "flex",
            alignItems: "center",
            gap: "3",
            paddingX: "6",
        },
        skeletonAvatar: {
            flexShrink: "0",
            width: "8",
            height: "8",
            borderRadius: "lg",
        },
        // 名前 (15px) と場所 (12px) の 2 行と同じ高さを取る
        skeletonLines: {
            display: "flex",
            flexDirection: "column",
            gap: "1",
            fontSize: "15px",
            lineHeight: "1.5",
        },
        // いいねと時刻の行 (32px) と同じ高さを取り、写真との間も本物と同じだけ詰める
        skeletonLikeRow: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            minHeight: "8",
            marginTop: "-2",
            paddingX: "6",
            fontSize: "12px",
            lineHeight: "1.5",
        },
        // 読み込み中であることを読み上げだけで伝える
        status: { srOnly: true },
        // 続きを読んでいるあいだの印。回転と一言を中央に置く
        loading: {
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "2",
            paddingY: "2",
        },
        loadingText: {
            fontSize: "13px",
            fontWeight: "medium",
            lineHeight: "1.5",
            color: "colorPalette.fg.muted",
        },
        // 続きを読めなかったとき。一言を左に、読み直すボタンを右に置く
        failed: {
            display: "flex",
            alignItems: "center",
            gap: "3",
            paddingX: "6",
        },
        failedText: {
            flex: "1",
            minWidth: "0",
            fontSize: "14px",
            fontWeight: "medium",
            lineHeight: "1.5",
            color: "colorPalette.fg",
        },
        // 自動で読むので普段は見せず、キーボードで来たときだけ出す (読み上げからは常に押せる)
        loadMore: {
            srOnly: true,
            _focusVisible: { srOnly: false, marginX: "auto" },
        },
    },
});

type FeedListClasses = ReturnType<typeof feedListStyle>;

/** 読み込み中の場所取り。投稿した人の行・画像・いいねと時刻の行の場所を取る */
export const FeedSkeleton = () => {
    const classes = feedListStyle();
    return (
        <>
            <output className={classes.status}>投稿を読み込んでいます</output>
            <ul className={classes.list} aria-hidden>
                {skeletonKeys(LOADING_ITEMS).map((key) => (
                    <li key={key} className={classes.skeletonPost}>
                        <div className={classes.skeletonAuthor}>
                            <Skeleton
                                variant="rect"
                                className={classes.skeletonAvatar}
                            />
                            <div className={classes.skeletonLines}>
                                <InlineSkeleton width="7em" />
                                <InlineSkeleton width="9em" />
                            </div>
                        </div>
                        <Skeleton
                            variant="rect"
                            className={classes.skeletonImage}
                        />
                        <div className={classes.skeletonLikeRow}>
                            <InlineSkeleton width="3em" />
                            <InlineSkeleton width="7em" />
                        </div>
                    </li>
                ))}
            </ul>
        </>
    );
};

interface FeedFooterProps {
    classes: FeedListClasses;
    hasMore: boolean;
    loadingMore: boolean;
    loadMoreFailed: boolean;
    itemCount: number;
    onLoadMore?: () => void;
}

/**
 * 一覧の終わり。目印が画面に近づくと続きを読む。
 * 読んでいるあいだは回転の印と「読み込み中…」、読めなかったときは一言と「もう一度読み込む」を出し、最後まで読んだら何も出さない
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
        <div ref={sentinelRef}>
            {loadingMore ? (
                <output className={classes.loading}>
                    {/* 読み上げは一言のほうに任せる */}
                    <Spinner size="sm" aria-hidden />
                    <span className={classes.loadingText}>読み込み中…</span>
                </output>
            ) : loadMoreFailed ? (
                // 自動では読み直さないので、押して読み直してもらう
                <div className={classes.failed}>
                    <span className={classes.failedText} role="alert">
                        続きを読み込めませんでした
                    </span>
                    <Button intent="secondary" size="sm" onClick={onLoadMore}>
                        もう一度読み込む
                    </Button>
                </div>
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

export interface FeedListProps {
    /** 新しい順の投稿。1 件以上 */
    posts: readonly FeedPostItem[];
    /**
     * 投稿ごとのいいね。ルートが、押すと一覧と詳細で分け合う状態を変えるいいねを渡す。
     * 無ければ、サーバーから受け取った数だけを見せる押せないいいねにする (読み込み中の画面や Storybook)
     */
    renderLike?: (post: FeedPostItem) => ReactNode;
    /** 撮影者の行を、その人の一覧へのリンクにするか。撮影者の一覧では今のページなのでリンクにしない */
    linkAuthors?: boolean;
    /** まだ読んでいない、古い投稿があるか */
    hasMore: boolean;
    /** 続きを読んでいる途中か */
    loadingMore: boolean;
    /** 続きを読めなかったか */
    loadMoreFailed: boolean;
    /** 続きを 1 ページ読む。一覧の終わりが近づくと自動で呼ぶ */
    onLoadMore?: () => void;
}

/** サーバーから受け取った数だけを見せる、押せないいいね */
const staticLikeOf = (post: FeedPostItem) => (
    <LikeButton count={post.likes.count} liked={post.likes.liked} hideZero />
);

/** 投稿を新しい順に並べ、終わりが近づいたら続きを読む */
export const FeedList = ({
    posts,
    renderLike = staticLikeOf,
    linkAuthors = true,
    hasMore,
    loadingMore,
    loadMoreFailed,
    onLoadMore,
}: FeedListProps) => {
    const classes = feedListStyle();
    return (
        <>
            <ul className={classes.list}>
                {posts.map((post) => (
                    <li key={post.id}>
                        <FeedPost
                            post={post}
                            like={renderLike(post)}
                            linkAuthor={linkAuthors}
                        />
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
    );
};

import {
    Button,
    PlayerAvatar,
} from "@morinoparty/chlorophyll-react/components";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { sva } from "../../../../../../styled-system/css";
import { InlineSkeleton, Skeleton } from "../../../../../components/skeleton";
import { SubPageBar } from "../../../../../components/sub-page-bar";
import { formatNumber } from "../../../../../lib/format-number";
import { playerNameOf } from "../../-functions/player-name";
import type { FeedPostItem } from "../../-types/feed";
import type { FilteredFeedHeader } from "../../-types/filtered-feed";
import { FeedList, type FeedListProps, FeedSkeleton } from "../feed-list";

// 見出しは上部バーに置き、その下に投稿の数を小さく添える。タグも撮影者も同じ控えめな組み方にする
const filteredFeedStyle = sva({
    slots: [
        "root",
        "header",
        "titleText",
        "playerTitle",
        "titleAvatar",
        "count",
        "body",
        "message",
        "messageTitle",
        "messageText",
        "actions",
    ],
    base: {
        // 詳細と同じ下層ページの組み方。写真は横幅いっぱいにし、左右の余白はバーと文字の側で取る
        root: {
            display: "flex",
            flexDirection: "column",
            gap: "4",
            minHeight: "100dvh",
            paddingTop: "4",
            // ホームインジケーターのある端末では、一覧の下をその分だけ空ける
            paddingBottom:
                "max({spacing.8}, calc(env(safe-area-inset-bottom) + {spacing.4}))",
            bg: "colorPalette.bg",
        },
        // 上部バーと、そのすぐ下の投稿の数
        header: {
            display: "flex",
            flexDirection: "column",
            paddingX: "4",
        },
        // 長いタグや名前も 1 行に収める
        titleText: {
            display: "block",
            minWidth: "0",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
        },
        // 撮影者の一覧は、小さな顔と名前を並べて見出しの中央に置く
        playerTitle: {
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "2",
            minWidth: "0",
        },
        // 顔は Chlorophyll の一番小さい大きさ (32px) より小さく、見出しの文字に合わせて 24px にする
        titleAvatar: {
            display: "flex",
            flexShrink: "0",
            "& > *": { width: "6", height: "6" },
        },
        count: {
            textAlign: "center",
            fontSize: "13px",
            lineHeight: "1.5",
            fontVariantNumeric: "tabular-nums",
            color: "colorPalette.fg.muted",
        },
        body: {
            display: "flex",
            flexDirection: "column",
            gap: "4",
            paddingTop: "2",
        },
        // 空のときと読み込めなかったとき・見つからないときの案内。見出しから少し離し、見出しと一言を左に寄せて置く
        message: {
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-start",
            gap: "2",
            paddingTop: "4",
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
            lineHeight: "1.6",
            color: "colorPalette.fg.muted",
        },
        actions: {
            paddingTop: "4",
        },
    },
});

type FilteredFeedClasses = ReturnType<typeof filteredFeedStyle>;

/**
 * 上部バーの見出し。タグは「#タグ」、撮影者は小さな顔と名前。
 * 読み込み中は場所を取り、見つからないときと読み込めなかったときは「もりすたぐらむ」にする
 */
const barTitleOf = (
    classes: FilteredFeedClasses,
    kind: FilteredFeedHeader["kind"],
    header: FilteredFeedHeader | null,
    loading: boolean,
): ReactNode => {
    if (header === null) {
        if (!loading) {
            return "もりすたぐらむ";
        }
        return (
            <span className={classes.playerTitle} aria-hidden>
                {kind === "player" && (
                    <span className={classes.titleAvatar}>
                        <Skeleton variant="rect" />
                    </span>
                )}
                <InlineSkeleton width="7em" />
            </span>
        );
    }
    if (header.kind === "tag") {
        return <span className={classes.titleText}>#{header.tag}</span>;
    }
    return (
        <span className={classes.playerTitle}>
            <span className={classes.titleAvatar}>
                <PlayerAvatar
                    playerId={header.player.id}
                    playerName={header.player.name ?? ""}
                    size="sm"
                    decorative
                />
            </span>
            <span className={classes.titleText}>
                {playerNameOf(header.player)}
            </span>
        </span>
    );
};

/** 見出しの下の投稿の数。読み込み中は場所を取り、投稿が無いときは出さない */
const PostCount = ({
    classes,
    header,
    loading,
}: {
    classes: FilteredFeedClasses;
    header: FilteredFeedHeader | null;
    loading: boolean;
}) => {
    if (header === null) {
        return loading ? (
            <p className={classes.count} aria-hidden>
                <InlineSkeleton width="5em" />
            </p>
        ) : null;
    }
    if (header.count === 0) {
        return null;
    }
    return (
        <p className={classes.count}>{formatNumber(header.count)} 件の投稿</p>
    );
};

export interface FilteredFeedViewProps {
    /** 一覧の種類。空のときの案内を分ける */
    kind: FilteredFeedHeader["kind"];
    /** 見出し。読み込み中と読み込めなかったときは null */
    header: FilteredFeedHeader | null;
    /** 新しい順の投稿。読み込めなかったときは null */
    posts: readonly FeedPostItem[] | null;
    /** 投稿ごとのいいね。ルートが押せるいいねを渡す。無ければ数だけを見せる */
    renderLike?: FeedListProps["renderLike"];
    /** 最初のページを待っている途中か。一覧の代わりに場所取りを並べる */
    loading?: boolean;
    /** タグや UUID の形が正しくないとき。一覧の代わりに「見つかりません」を出す */
    notFound?: boolean;
    /** まだ読んでいない、古い投稿があるか */
    hasMore?: boolean;
    /** 続きを読んでいる途中か */
    loadingMore?: boolean;
    /** 続きを読めなかったか */
    loadMoreFailed?: boolean;
    /** 続きを 1 ページ読む。一覧の終わりが近づくと自動で呼ぶ */
    onLoadMore?: () => void;
    /** 読み込めなかったときの再読み込み */
    onRetry?: () => void;
}

/**
 * タグの一覧と撮影者の一覧 (設計 7.12)。上部バーに見出し、その下に投稿の数を小さく置き、
 * 一覧と同じ形で投稿を新しい順に並べる
 */
export const FilteredFeedView = ({
    kind,
    header,
    posts,
    renderLike,
    loading = false,
    notFound = false,
    hasMore = false,
    loadingMore = false,
    loadMoreFailed = false,
    onLoadMore,
    onRetry,
}: FilteredFeedViewProps) => {
    const classes = filteredFeedStyle();
    return (
        <div className={classes.root}>
            <div className={classes.header}>
                <SubPageBar
                    title={barTitleOf(
                        classes,
                        kind,
                        notFound ? null : header,
                        loading,
                    )}
                    backTo="/moristagram"
                />
                {!notFound && (
                    <PostCount
                        classes={classes}
                        header={header}
                        loading={loading}
                    />
                )}
            </div>
            {notFound ? (
                // 形の正しくないタグと UUID は、どれも同じ案内にする
                <div className={classes.message}>
                    <h2 className={classes.messageTitle}>
                        {kind === "tag"
                            ? "このハッシュタグは見つかりませんでした"
                            : "このプレイヤーは見つかりませんでした"}
                    </h2>
                    <p className={classes.messageText}>
                        URL をたしかめてみてね。
                    </p>
                    <div className={classes.actions}>
                        <Button asChild intent="secondary">
                            <Link to="/moristagram">みんなの投稿を見る</Link>
                        </Button>
                    </div>
                </div>
            ) : (
                <div className={classes.body}>
                    {loading ? (
                        <FeedSkeleton />
                    ) : posts === null ? (
                        <div className={classes.message} role="alert">
                            <p className={classes.messageTitle}>
                                投稿を読み込めませんでした
                            </p>
                            <Button
                                intent="secondary"
                                size="sm"
                                onClick={onRetry}
                            >
                                もう一度読み込む
                            </Button>
                        </div>
                    ) : posts.length === 0 ? (
                        <div className={classes.message}>
                            <p className={classes.messageTitle}>
                                まだ投稿はありません
                            </p>
                            {kind === "tag" && header?.kind === "tag" && (
                                <p className={classes.messageText}>
                                    本文に #{header.tag}{" "}
                                    を入れて投稿すると、ここに並ぶよ！
                                </p>
                            )}
                        </div>
                    ) : (
                        <FeedList
                            posts={posts}
                            renderLike={renderLike}
                            // 撮影者の一覧では、どの投稿の撮影者も今のページなのでリンクにしない
                            linkAuthors={kind !== "player"}
                            hasMore={hasMore}
                            loadingMore={loadingMore}
                            loadMoreFailed={loadMoreFailed}
                            onLoadMore={onLoadMore}
                        />
                    )}
                </div>
            )}
        </div>
    );
};

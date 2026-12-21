import {
    Button,
    PlayerAvatar,
} from "@morinoparty/chlorophyll-react/components";
import { Link } from "@tanstack/react-router";
import { cx, sva } from "../../../../../../styled-system/css";
import { InlineSkeleton, Skeleton } from "../../../../../components/skeleton";
import { SubPageBar } from "../../../../../components/sub-page-bar";
import type { PublishedPostSummary } from "../../../../../lib/moristagram/published-post";
import { playerNameOf } from "../../-functions/player-name";
import type { FilteredFeedHeader } from "../../-types/filtered-feed";
import { FeedList, FeedSkeleton } from "../feed-list";

// 見出しは、デザインが決まるまで既存の部品と文字の大きさだけで控えめに組む (一覧の本体は変えない)
const filteredFeedStyle = sva({
    slots: [
        "root",
        "bar",
        "header",
        "avatarSkeleton",
        "headerText",
        "title",
        "tagTitle",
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
        bar: {
            paddingX: "6",
        },
        // 顔 (撮影者のとき) と、見出し・投稿の数を横に並べる
        header: {
            display: "flex",
            alignItems: "center",
            gap: "3",
            paddingX: "6",
        },
        avatarSkeleton: {
            flexShrink: "0",
            width: "12",
            height: "12",
            borderRadius: "lg",
        },
        headerText: {
            display: "flex",
            flexDirection: "column",
            minWidth: "0",
        },
        // 長い名前やタグも 1 行に収める
        title: {
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            fontSize: "20px",
            fontWeight: "bold",
            lineHeight: "1.5",
            color: "colorPalette.fg",
        },
        // タグは本文のハッシュタグと同じ色にする
        tagTitle: {
            color: "umi.11",
        },
        count: {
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
        // 空のときと読み込めなかったとき・見つからないときの案内。見出しと一言を左に寄せて置く
        message: {
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-start",
            gap: "2",
            paddingX: "6",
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
        actions: {
            paddingTop: "4",
        },
    },
});

type FilteredFeedClasses = ReturnType<typeof filteredFeedStyle>;

/** 見出し。読み込み中 (header が null) は、名前と数の場所を取る */
const FeedHeader = ({
    classes,
    kind,
    header,
}: {
    classes: FilteredFeedClasses;
    kind: FilteredFeedHeader["kind"];
    header: FilteredFeedHeader | null;
}) => {
    if (header === null) {
        return (
            <div className={classes.header} aria-hidden>
                {kind === "player" && (
                    <Skeleton
                        variant="rect"
                        className={classes.avatarSkeleton}
                    />
                )}
                <div className={classes.headerText}>
                    <span className={classes.title}>
                        <InlineSkeleton width="8em" />
                    </span>
                    <span className={classes.count}>
                        <InlineSkeleton width="4em" />
                    </span>
                </div>
            </div>
        );
    }
    const count = (
        <span className={classes.count}>{header.count} 件の投稿</span>
    );
    if (header.kind === "tag") {
        return (
            <div className={classes.header}>
                <div className={classes.headerText}>
                    <h2 className={cx(classes.title, classes.tagTitle)}>
                        #{header.tag}
                    </h2>
                    {count}
                </div>
            </div>
        );
    }
    return (
        <div className={classes.header}>
            <PlayerAvatar
                playerId={header.player.id}
                playerName={header.player.name ?? ""}
                size="md"
                decorative
            />
            <div className={classes.headerText}>
                <h2 className={classes.title}>{playerNameOf(header.player)}</h2>
                {count}
            </div>
        </div>
    );
};

export interface FilteredFeedViewProps {
    /** 一覧の種類。空のときの案内を分ける */
    kind: FilteredFeedHeader["kind"];
    /** 見出し。読み込み中と読み込めなかったときは null */
    header: FilteredFeedHeader | null;
    /** 新しい順の投稿。読み込めなかったときは null */
    posts: readonly PublishedPostSummary[] | null;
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
 * タグの一覧と撮影者の一覧 (設計 7.12)。上部バーと見出しの下に、一覧と同じ形で投稿を新しい順に並べる
 */
export const FilteredFeedView = ({
    kind,
    header,
    posts,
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
            <div className={classes.bar}>
                <SubPageBar title="もりすたぐらむ" backTo="/moristagram" />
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
                <>
                    {/* 読み込めなかったときは、見出しの代わりに案内を出す */}
                    {(loading || posts !== null) && (
                        <FeedHeader
                            classes={classes}
                            kind={kind}
                            header={header}
                        />
                    )}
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
                                hasMore={hasMore}
                                loadingMore={loadingMore}
                                loadMoreFailed={loadMoreFailed}
                                onLoadMore={onLoadMore}
                            />
                        )}
                    </div>
                </>
            )}
        </div>
    );
};

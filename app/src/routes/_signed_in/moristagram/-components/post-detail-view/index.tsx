import {
    Button,
    PlayerAvatar,
} from "@morinoparty/chlorophyll-react/components";
import { Link } from "@tanstack/react-router";
import { useId } from "react";
import { sva } from "../../../../../../styled-system/css";
import { SubPageBar } from "../../../../../components/sub-page-bar";
import type { PublishedPost } from "../../../../../lib/moristagram/published-post";
import { playerNameOf } from "../../-functions/player-name";
import { describePostCoordinates } from "../../-functions/post-coordinates";
import { BlurhashImage } from "../blurhash-image";
import { CaptionText } from "../caption-text";
import { PostAuthor } from "../post-author";

const postDetailStyle = sva({
    slots: [
        "root",
        "post",
        "image",
        "caption",
        "section",
        "heading",
        "fact",
        "factLabel",
        "factValue",
        "factNote",
        "mapLink",
        "players",
        "player",
        "notice",
        "noticeTitle",
        "noticeText",
    ],
    base: {
        root: {
            display: "flex",
            flexDirection: "column",
            gap: "5",
            minHeight: "100dvh",
            paddingX: "6",
            paddingTop: "4",
            paddingBottom:
                "max({spacing.6}, calc(env(safe-area-inset-bottom) + {spacing.2}))",
            bg: "colorPalette.bg",
        },
        post: {
            display: "flex",
            flexDirection: "column",
            gap: "4",
        },
        image: {
            borderRadius: "panel",
        },
        // 改行を残し、長い URL などでも横にはみ出さない
        caption: {
            fontSize: "15px",
            lineHeight: "1.7",
            whiteSpace: "pre-wrap",
            overflowWrap: "anywhere",
            color: "colorPalette.fg",
        },
        section: {
            display: "flex",
            flexDirection: "column",
            gap: "3",
            padding: "4",
            bg: "colorPalette.surface",
            borderRadius: "panel",
        },
        heading: {
            fontSize: "14px",
            fontWeight: "bold",
            color: "colorPalette.fg",
        },
        // 項目名と値を両端に置き、並びきらなければ値を次の行に送る
        fact: {
            display: "flex",
            flexWrap: "wrap",
            alignItems: "baseline",
            justifyContent: "space-between",
            columnGap: "3",
            fontSize: "14px",
        },
        factLabel: {
            fontWeight: "bold",
            color: "colorPalette.fg",
        },
        factValue: {
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-end",
            minWidth: "0",
            textAlign: "end",
            overflowWrap: "anywhere",
            color: "colorPalette.fg",
        },
        factNote: {
            fontSize: "12px",
            fontVariantNumeric: "tabular-nums",
            color: "colorPalette.fg.muted",
        },
        // 撮影した場所を /map で開くリンク。値の下に小さく添える
        mapLink: {
            fontSize: "12px",
            fontWeight: "bold",
            color: "colorPalette.fg",
            textDecoration: "underline",
            textUnderlineOffset: "2px",
        },
        players: {
            display: "flex",
            flexDirection: "column",
            gap: "2",
            listStyle: "none",
            margin: "0",
            padding: "0",
        },
        player: {
            display: "flex",
            alignItems: "center",
            gap: "2",
            minWidth: "0",
            fontSize: "14px",
            overflowWrap: "anywhere",
        },
        notice: {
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
        noticeTitle: {
            fontSize: "16px",
            fontWeight: "bold",
            color: "colorPalette.fg",
        },
        noticeText: {
            fontSize: "14px",
            lineHeight: "1.7",
            color: "colorPalette.fg.muted",
            textWrap: "balance",
        },
    },
});

type PostDetailClasses = ReturnType<typeof postDetailStyle>;

/** 場所・シェーダー・座標のうち、載っているものだけを並べる。どれも無ければ出さない */
const PostFacts = ({
    post,
    classes,
}: {
    post: PublishedPost;
    classes: PostDetailClasses;
}) => {
    const { place, shader } = post;
    // 座標は載せると選ばれたときだけ届く
    const coordinates = post.coordinates
        ? describePostCoordinates(post.server, post.coordinates)
        : null;
    if (!place && !shader && !coordinates) {
        return null;
    }
    return (
        <dl className={classes.section}>
            {place && (
                <div className={classes.fact}>
                    <dt className={classes.factLabel}>場所</dt>
                    <dd className={classes.factValue}>
                        <span>{place.stationName}</span>
                        {place.townLabel && (
                            <span className={classes.factNote}>
                                {place.townLabel}
                            </span>
                        )}
                    </dd>
                </div>
            )}
            {coordinates && (
                <div className={classes.fact}>
                    <dt className={classes.factLabel}>座標</dt>
                    <dd className={classes.factValue}>
                        <span>{coordinates.position}</span>
                        <span className={classes.factNote}>
                            {coordinates.whereLabel}
                        </span>
                        {coordinates.mapSearch && (
                            <Link
                                to="/map"
                                search={coordinates.mapSearch}
                                className={classes.mapLink}
                            >
                                マップで見る
                            </Link>
                        )}
                    </dd>
                </div>
            )}
            {shader && (
                <div className={classes.fact}>
                    <dt className={classes.factLabel}>シェーダー</dt>
                    <dd className={classes.factValue}>
                        <span>{shader.pack}</span>
                        {shader.profile && (
                            <span className={classes.factNote}>
                                {shader.profile}
                            </span>
                        )}
                    </dd>
                </div>
            )}
        </dl>
    );
};

/** 一緒にいた人の顔と名前の一覧 */
const Companions = ({
    companions,
    classes,
}: {
    companions: PublishedPost["companions"];
    classes: PostDetailClasses;
}) => {
    const headingId = useId();
    return (
        <section className={classes.section} aria-labelledby={headingId}>
            <h2 id={headingId} className={classes.heading}>
                一緒にいた人
            </h2>
            <ul className={classes.players}>
                {companions.map((player) => (
                    <li key={player.id} className={classes.player}>
                        <PlayerAvatar
                            playerId={player.id}
                            playerName={player.name ?? ""}
                            size="sm"
                            decorative
                        />
                        <span>{playerNameOf(player)}</span>
                    </li>
                ))}
            </ul>
        </section>
    );
};

export interface PostDetailViewProps {
    /** 投稿。見られない (無い・投稿されていない) ときは null */
    post: PublishedPost | null;
}

/** もりすたぐらむの投稿 1 件。画像の下に、投稿した人・本文・場所・一緒にいた人を並べる */
export const PostDetailView = ({ post }: PostDetailViewProps) => {
    const classes = postDetailStyle();
    return (
        <div className={classes.root}>
            <SubPageBar title="もりすたぐらむ" backTo="/moristagram" />
            {post ? (
                <>
                    <article className={classes.post}>
                        <PostAuthor
                            player={post.player}
                            postedAt={post.postedAt}
                        />
                        <BlurhashImage
                            className={classes.image}
                            src={post.imageUrl}
                            width={post.width}
                            height={post.height}
                            placeholderUrl={post.placeholderUrl}
                            alt="投稿されたスクリーンショット"
                        />
                        {post.caption && (
                            <p className={classes.caption}>
                                <CaptionText text={post.caption} />
                            </p>
                        )}
                    </article>
                    <PostFacts post={post} classes={classes} />
                    {post.companions.length > 0 && (
                        <Companions
                            companions={post.companions}
                            classes={classes}
                        />
                    )}
                </>
            ) : (
                // 無い・下書き・破棄したものは、どれも同じ案内にする
                <div className={classes.notice}>
                    <h2 className={classes.noticeTitle}>見つかりません</h2>
                    <p className={classes.noticeText}>
                        この投稿は見られません。URL を確かめてください
                    </p>
                    <Button asChild intent="secondary">
                        <Link to="/moristagram">一覧へ</Link>
                    </Button>
                </div>
            )}
        </div>
    );
};

import { Link } from "@tanstack/react-router";
import { sva } from "../../../../../../styled-system/css";
import type { PublishedPostSummary } from "../../../../../lib/moristagram/published-post";
import { feedImageAspectOf } from "../../-functions/image-aspect";
import { BlurhashImage } from "../blurhash-image";
import { CaptionText } from "../caption-text";
import { PostAuthor } from "../post-author";
import { PostedAt } from "../posted-at";

const feedPostStyle = sva({
    slots: ["root", "body", "header", "time", "caption"],
    base: {
        // 面や枠で囲まず、横幅いっぱいの写真と文字だけを置く。投稿どうしの区切りは一覧の間隔に任せる
        root: {
            display: "flex",
            flexDirection: "column",
            gap: "3",
            color: "colorPalette.fg",
            textDecoration: "none",
            // 押したことだけを、写真を少し沈めて返す
            _active: { "& img": { opacity: "0.85" } },
        },
        body: {
            display: "flex",
            flexDirection: "column",
            gap: "2",
            paddingX: "6",
        },
        header: {
            display: "flex",
            alignItems: "center",
            gap: "3",
            "& > :first-child": { flex: "1" },
        },
        time: {
            flexShrink: "0",
            fontSize: "12px",
            lineHeight: "1.5",
            fontVariantNumeric: "tabular-nums",
            color: "colorPalette.fg.muted",
        },
        // 本文は 2 行までにして、続きは詳細で読む
        caption: {
            fontSize: "15px",
            lineHeight: "1.6",
            lineClamp: "2",
            overflowWrap: "anywhere",
            color: "gray.12",
        },
    },
});

export interface FeedPostProps {
    post: PublishedPostSummary;
}

/** 一覧の投稿 1 件。横幅いっぱいの写真の下に、投稿した人と場所・時刻・本文を並べ、全体を詳細へのリンクにする */
export const FeedPost = ({ post }: FeedPostProps) => {
    const style = feedPostStyle();
    const { place } = post;
    return (
        <Link
            to="/moristagram/$id"
            params={{ id: post.id }}
            className={style.root}
        >
            <BlurhashImage
                src={post.imageUrl}
                width={post.width}
                height={post.height}
                placeholderUrl={post.placeholderUrl}
                // 投稿した人と本文がリンクの名前になるため、写真は読み上げない
                alt=""
                aspectRatio={feedImageAspectOf(post)}
                crop={post.crop}
            />
            <div className={style.body}>
                <div className={style.header}>
                    <PostAuthor
                        player={post.player}
                        // 一覧では名前の下に場所を添え、時刻は右端に置く
                        note={
                            place &&
                            (place.townLabel
                                ? `${place.stationName} · ${place.townLabel}`
                                : place.stationName)
                        }
                    />
                    <PostedAt className={style.time} postedAt={post.postedAt} />
                </div>
                {post.caption && (
                    <p className={style.caption}>
                        <CaptionText text={post.caption} />
                    </p>
                )}
            </div>
        </Link>
    );
};

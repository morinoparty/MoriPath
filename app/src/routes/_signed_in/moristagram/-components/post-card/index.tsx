import { Link } from "@tanstack/react-router";
import { MapPin } from "lucide-react";
import { sva } from "../../../../../../styled-system/css";
import type { PublishedPostSummary } from "../../../../../lib/moristagram/published-post";
import { BlurhashImage } from "../blurhash-image";
import { CaptionText } from "../caption-text";
import { PostAuthor } from "../post-author";

// 一覧のカードの縦横比 (幅 / 高さ) の範囲。極端に縦長・横長の画像は、この範囲まで中央で切り抜く
const MIN_CARD_ASPECT = 4 / 5;
const MAX_CARD_ASPECT = 2;

const postCardStyle = sva({
    slots: ["root", "body", "caption", "place", "placeIcon"],
    base: {
        // 枠線も影も持たない面のカード。画像を上に敷き、角はカードで丸める
        root: {
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            bg: "colorPalette.surface",
            borderRadius: "panel",
            color: "colorPalette.fg",
            textDecoration: "none",
            transition: "background 0.15s",
            _hover: { bg: "colorPalette.surface.hover" },
            _active: { bg: "colorPalette.surface.active" },
        },
        body: {
            display: "flex",
            flexDirection: "column",
            gap: "2",
            padding: "4",
        },
        // 本文は 2 行までにして、続きは詳細で読む
        caption: {
            fontSize: "15px",
            lineHeight: "1.6",
            lineClamp: "2",
            overflowWrap: "anywhere",
        },
        place: {
            display: "flex",
            alignItems: "center",
            gap: "1",
            minWidth: "0",
            fontSize: "13px",
            color: "colorPalette.fg.muted",
        },
        placeIcon: {
            width: "14px",
            height: "14px",
            flexShrink: "0",
        },
    },
});

export interface PostCardProps {
    post: PublishedPostSummary;
}

/** 一覧の投稿 1 件。画像の下に、投稿した人・本文・場所を並べ、詳細へのリンクにする */
export const PostCard = ({ post }: PostCardProps) => {
    const style = postCardStyle();
    const aspectRatio = Math.min(
        Math.max(post.width / post.height, MIN_CARD_ASPECT),
        MAX_CARD_ASPECT,
    );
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
                // カードの中身 (投稿した人と本文) がリンクの名前になるため、画像は読み上げない
                alt=""
                aspectRatio={aspectRatio}
            />
            <div className={style.body}>
                <PostAuthor player={post.player} postedAt={post.postedAt} />
                {post.caption && (
                    <p className={style.caption}>
                        <CaptionText text={post.caption} />
                    </p>
                )}
                {post.place && (
                    <p className={style.place}>
                        <MapPin className={style.placeIcon} aria-hidden />
                        <span>
                            {post.place.stationName}
                            {post.place.townLabel &&
                                ` (${post.place.townLabel})`}
                        </span>
                    </p>
                )}
            </div>
        </Link>
    );
};

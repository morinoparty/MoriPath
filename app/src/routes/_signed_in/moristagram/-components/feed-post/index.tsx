import { Link } from "@tanstack/react-router";
import { sva } from "../../../../../../styled-system/css";
import type { PublishedPostSummary } from "../../../../../lib/moristagram/published-post";
import { feedImageAspectOf } from "../../-functions/image-aspect";
import { playerNameOf } from "../../-functions/player-name";
import { BlurhashImage } from "../blurhash-image";
import { CaptionText } from "../caption-text";
import { PostAuthor } from "../post-author";
import { PostedAt } from "../posted-at";

const feedPostStyle = sva({
    slots: [
        "root",
        "detailLink",
        "body",
        "header",
        "author",
        "time",
        "caption",
    ],
    base: {
        // 面や枠で囲まず、横幅いっぱいの写真と文字だけを置く。投稿どうしの区切りは一覧の間隔に任せる
        root: {
            position: "relative",
            display: "flex",
            flexDirection: "column",
            gap: "3",
            color: "colorPalette.fg",
            // 押したことだけを、写真を少し沈めて返す (タグや撮影者を押したときも同じ)
            _active: { "& img": { opacity: "0.85" } },
        },
        // 詳細へのリンクは写真に付け、透明な面 (::after) を投稿全体に広げて、文字の部分を押しても詳細に移る。
        // タグと撮影者のリンクはこの面より上に置くので、リンクの中にリンクを入れずに済む
        detailLink: {
            display: "block",
            _after: {
                content: '""',
                position: "absolute",
                inset: "0",
            },
            // フォーカスの枠は、写真ではなく投稿全体に出す
            _focusVisible: {
                outline: "none",
                _after: {
                    outlineWidth: "2px",
                    outlineStyle: "solid",
                    outlineColor: "colorPalette.focus.ring",
                    outlineOffset: "-2px",
                },
            },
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
        },
        // 撮影者のリンクは顔と名前の幅だけにし、右の空いたところを押したら詳細に移る
        author: {
            display: "flex",
            flex: "1",
            minWidth: "0",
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

/**
 * 一覧の投稿 1 件。横幅いっぱいの写真の下に、投稿した人と場所・時刻・本文を並べる。
 * 投稿全体を押すと詳細に、撮影者を押すとその人の一覧に、ハッシュタグを押すとそのタグの一覧に移る
 */
export const FeedPost = ({ post }: FeedPostProps) => {
    const style = feedPostStyle();
    const { place } = post;
    return (
        <article className={style.root}>
            <Link
                to="/moristagram/$id"
                params={{ id: post.id }}
                className={style.detailLink}
                // 写真のリンクには文字が無いため、誰の投稿かと本文を名前にする
                aria-label={
                    post.caption
                        ? `${playerNameOf(post.player)} の投稿「${post.caption}」`
                        : `${playerNameOf(post.player)} の投稿`
                }
            >
                <BlurhashImage
                    src={post.imageUrl}
                    width={post.width}
                    height={post.height}
                    placeholderUrl={post.placeholderUrl}
                    // リンクの名前で伝えるため、写真は読み上げない
                    alt=""
                    aspectRatio={feedImageAspectOf(post)}
                    crop={post.crop}
                />
            </Link>
            <div className={style.body}>
                <div className={style.header}>
                    <div className={style.author}>
                        <PostAuthor
                            player={post.player}
                            // 一覧では名前の下に場所を添え、時刻は右端に置く
                            note={
                                place &&
                                (place.townLabel
                                    ? `${place.stationName} · ${place.townLabel}`
                                    : place.stationName)
                            }
                            linked
                        />
                    </div>
                    <PostedAt className={style.time} postedAt={post.postedAt} />
                </div>
                {post.caption && (
                    <p className={style.caption}>
                        <CaptionText text={post.caption} linkTags />
                    </p>
                )}
            </div>
        </article>
    );
};

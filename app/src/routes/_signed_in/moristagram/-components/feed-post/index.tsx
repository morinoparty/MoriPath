import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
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
        "header",
        "author",
        "media",
        "detailLink",
        "likeRow",
        "like",
        "time",
        "caption",
    ],
    base: {
        // 面や枠で囲まず、名札・横幅いっぱいの写真・いいねと時刻・本文の順に置く。投稿どうしの区切りは一覧の間隔に任せる
        root: {
            position: "relative",
            display: "flex",
            flexDirection: "column",
            gap: "3",
            color: "colorPalette.fg",
            // 詳細に移るときだけ、押したことを写真を少し沈めて返す (いいねを押したときは沈めない)
            _active: { "&:not(:has(button:active)) img": { opacity: "0.85" } },
        },
        header: {
            display: "flex",
            paddingX: "4",
        },
        // 撮影者のリンクは顔と名前の幅だけにし、右の空いたところを押したら詳細に移る
        author: {
            display: "flex",
            minWidth: "0",
        },
        // 写真・いいねの行・本文は、間を詰めてひとかたまりに見せる
        media: {
            display: "flex",
            flexDirection: "column",
            gap: "1",
        },
        // 詳細へのリンクは写真に付け、透明な面 (::after) を投稿全体に広げて、文字の部分を押しても詳細に移る。
        // 撮影者・いいね・タグはこの面より上に置くので、リンクの中にリンクやボタンを入れずに済む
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
        // いいねを左に、時刻を右に置く。ハートの線を本文の左端にそろえるため、ボタンの内側の余白の分だけ左を詰める
        likeRow: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "3",
            minHeight: "8",
            paddingLeft: "3",
            paddingRight: "4",
        },
        // いいねは詳細へのリンクの面より上に置き、押しても詳細に移らないようにする
        like: {
            position: "relative",
            zIndex: "1",
            display: "flex",
        },
        time: {
            flexShrink: "0",
            marginLeft: "auto",
            fontSize: "12px",
            lineHeight: "1.5",
            fontVariantNumeric: "tabular-nums",
            color: "colorPalette.fg.muted",
        },
        // 本文は 2 行までにして、続きは詳細で読む。1 行より長いタグは中で折り返すため、高さも 2 行で抑える
        caption: {
            paddingX: "4",
            fontSize: "15px",
            lineHeight: "1.6",
            lineClamp: "2",
            maxHeight: "3.2em",
            overflowWrap: "anywhere",
            color: "gray.12",
        },
    },
});

export interface FeedPostProps {
    post: PublishedPostSummary;
    /** 写真のすぐ下に置くいいね。一覧のルートが、押せるいいねを渡す */
    like?: ReactNode;
    /**
     * 撮影者の行を、その人の一覧へのリンクにするか。
     * 撮影者の一覧ではどの投稿も今のページへのリンクになるため、リンクにしない
     */
    linkAuthor?: boolean;
}

/**
 * 一覧の投稿 1 件。投稿した人と場所の行、横幅いっぱいの写真、いいねと時刻、本文の順に並べる。
 * 投稿全体を押すと詳細に、撮影者を押すとその人の一覧に、ハッシュタグを押すとそのタグの一覧に移り、
 * ハートを押すとその場でいいねを付ける・外す
 */
export const FeedPost = ({ post, like, linkAuthor = true }: FeedPostProps) => {
    const style = feedPostStyle();
    const { place } = post;
    return (
        <article className={style.root}>
            <div className={style.header}>
                <div className={style.author}>
                    <PostAuthor
                        player={post.player}
                        // 一覧では名前の下に場所を添える。時刻は写真の下に置く
                        note={
                            place &&
                            (place.townLabel
                                ? `${place.stationName} · ${place.townLabel}`
                                : place.stationName)
                        }
                        linked={linkAuthor}
                    />
                </div>
            </div>
            <div className={style.media}>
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
                <div className={style.likeRow}>
                    {like && <div className={style.like}>{like}</div>}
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

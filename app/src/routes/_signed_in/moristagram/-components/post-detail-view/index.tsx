import { Button } from "@morinoparty/chlorophyll-react/components";
import { Link } from "@tanstack/react-router";
import { sva } from "../../../../../../styled-system/css";
import { SubPageBar } from "../../../../../components/sub-page-bar";
import type { PublishedPost } from "../../../../../lib/moristagram/published-post";
import type { RelatedPost } from "../../../../../lib/moristagram/related-posts";
import { feedImageAspectOf } from "../../-functions/image-aspect";
import { BlurhashImage } from "../blurhash-image";
import { CaptionText } from "../caption-text";
import { LikeButton, type LikeButtonProps } from "../like-button";
import { PostAuthor } from "../post-author";
import { PostInfoSheet } from "../post-info-sheet";
import { PostOwnerMenu, type PostOwnerMenuProps } from "../post-owner-menu";
import { PostedAt } from "../posted-at";
import { RelatedPhotos } from "../related-photos";

const postDetailStyle = sva({
    slots: [
        "root",
        "bar",
        "post",
        "body",
        "posterRow",
        "caption",
        "message",
        "messageTitle",
        "messageText",
        "actions",
    ],
    base: {
        // 写真は画面の横幅いっぱいに出すため、左右の余白は上のバーと文字の側で取る
        root: {
            display: "flex",
            flexDirection: "column",
            gap: "4",
            minHeight: "100dvh",
            // ノッチのある端末では、その分だけ上を空ける
            paddingTop: "calc(env(safe-area-inset-top) + {spacing.1})",
            // ホームインジケーターのある端末では、本文の下をその分だけ空ける
            paddingBottom:
                "max({spacing.8}, calc(env(safe-area-inset-bottom) + {spacing.4}))",
            bg: "colorPalette.bg",
        },
        // 上のバーは写真の邪魔にならないよう薄くし、写真との間も詰める
        bar: {
            paddingX: "4",
            marginBottom: "-2",
        },
        post: {
            display: "flex",
            flexDirection: "column",
            gap: "4",
        },
        body: {
            display: "flex",
            flexDirection: "column",
            gap: "3",
            paddingTop: "1",
            paddingX: "4",
        },
        // 投稿した人と時刻を左に、いいねと撮影情報を開くボタンを右に置く
        posterRow: {
            display: "flex",
            alignItems: "center",
            gap: "1",
            "& > :first-child": { flex: "1", display: "flex", minWidth: "0" },
        },
        // 改行を残し、長い URL などでも横にはみ出さない
        caption: {
            fontSize: "16px",
            lineHeight: "1.7",
            whiteSpace: "pre-wrap",
            overflowWrap: "anywhere",
            color: "gray.12",
        },
        // 見つからないときの案内。見出しと一言を左に寄せて置く
        message: {
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-start",
            gap: "2",
            paddingTop: "8",
            paddingX: "4",
        },
        messageTitle: {
            fontSize: "20px",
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

export interface PostDetailViewProps {
    /** 投稿。見られない (無い・投稿されていない・削除した) ときは null */
    post: PublishedPost | null;
    /** いいねの数と、見ている人がいいねしたか。押せないときは onToggle が無い */
    like?: LikeButtonProps;
    /** 撮影者のときだけ渡す、削除のメニュー */
    owner?: PostOwnerMenuProps;
    /** ほかの写真。空なら欄ごと出さない */
    related?: RelatedPost[];
}

/**
 * もりすたぐらむの投稿 1 件。横幅いっぱいの写真の下に、投稿した人と時刻・いいね・本文を並べ、
 * その下に「ほかの写真」を石積みに並べる。
 * 場所や一緒にいた人などの撮影情報は、本文を短く保つため「情報」ボタンのシートに分ける
 */
export const PostDetailView = ({
    post,
    like,
    owner,
    related = [],
}: PostDetailViewProps) => {
    const classes = postDetailStyle();
    return (
        <div className={classes.root}>
            <div className={classes.bar}>
                <SubPageBar
                    title="もりすたぐらむ"
                    backTo="/moristagram"
                    // 「…」は撮影者にだけ出す
                    action={post && owner && <PostOwnerMenu {...owner} />}
                />
            </div>
            {post ? (
                <article className={classes.post}>
                    <BlurhashImage
                        src={post.imageUrl}
                        width={post.width}
                        height={post.height}
                        placeholderUrl={post.placeholderUrl}
                        alt="投稿されたスクリーンショット"
                        aspectRatio={feedImageAspectOf(post)}
                        crop={post.crop}
                    />
                    <div className={classes.body}>
                        <div className={classes.posterRow}>
                            {/* 撮影者のリンクは顔と名前の幅だけにする */}
                            <div>
                                <PostAuthor
                                    player={post.player}
                                    note={<PostedAt postedAt={post.postedAt} />}
                                    linked
                                />
                            </div>
                            {like && <LikeButton {...like} />}
                            <PostInfoSheet post={post} />
                        </div>
                        {post.caption && (
                            <p className={classes.caption}>
                                <CaptionText text={post.caption} linkTags />
                            </p>
                        )}
                    </div>
                    <RelatedPhotos posts={related} />
                </article>
            ) : (
                // 無い・下書き・破棄したものは、どれも同じ案内にする
                <div className={classes.message}>
                    <h2 className={classes.messageTitle}>
                        この投稿は見つかりませんでした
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
            )}
        </div>
    );
};

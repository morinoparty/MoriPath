import { Link } from "@tanstack/react-router";
import { useId } from "react";
import { cx, sva } from "../../../../../../styled-system/css";
import type { RelatedPost } from "../../../../../lib/moristagram/related-posts";
import { feedImageAspectOf } from "../../-functions/image-aspect";
import { layoutMasonry } from "../../-functions/masonry";
import { BlurhashImage } from "../blurhash-image";

const relatedPhotosStyle = sva({
    slots: ["root", "label", "grid", "column", "tile", "lastTile", "image"],
    base: {
        // 本文から少し離し、写真は画面の横幅いっぱいに並べる
        root: {
            display: "flex",
            flexDirection: "column",
            gap: "3",
            paddingTop: "7",
        },
        label: {
            paddingX: "6",
            fontSize: "13px",
            fontWeight: "medium",
            lineHeight: "1.5",
            color: "colorPalette.fg.muted",
        },
        // 列を横に並べ、どの列も同じ高さ (いちばん高い列) まで伸ばす
        grid: {
            display: "flex",
            alignItems: "stretch",
            gap: "2px",
        },
        column: {
            display: "flex",
            flex: "1",
            flexDirection: "column",
            gap: "2px",
            minWidth: "0",
        },
        tile: {
            display: "block",
            flexShrink: "0",
            // 押したことだけを、写真を少し沈めて返す
            _active: { opacity: "0.85" },
            _focusVisible: {
                outlineWidth: "2px",
                outlineStyle: "solid",
                outlineColor: "colorPalette.focus.ring",
                outlineOffset: "-2px",
            },
        },
        // 列ごとの線 (2px) の数の違いで残る数 px は、各列の最後の 1 枚が伸びて埋める。
        // 元の高さ (縦横比) を土台にして伸ばすので、いちばん高い列の高さは写真の高さの合計で決まる
        lastTile: {
            display: "flex",
            flex: "1 0 auto",
            flexDirection: "column",
        },
        // 最後の 1 枚は、伸びた高さいっぱいに写真を広げる (はみ出した分は切り抜く)
        image: {
            flex: "1 0 auto",
        },
    },
});

export interface RelatedPhotosProps {
    /** ほかの写真。サーバーが選んで並べ替えたもの。空なら何も出さない */
    posts: RelatedPost[];
}

/**
 * 詳細の下に出す「ほかの写真」。3 列の石積みに並べ、各列の最後の 1 枚を伸ばすか縮めて下端をそろえる。
 * 続きは読み込まない。押すとその投稿の詳細に移る
 */
export const RelatedPhotos = ({ posts }: RelatedPhotosProps) => {
    const style = relatedPhotosStyle();
    const labelId = useId();
    if (posts.length === 0) {
        return null;
    }
    // 一覧と同じく、切り抜いた範囲の比率 (極端なものは 2:3〜2:1 に収める) で積む
    const columns = layoutMasonry(posts.map((post) => feedImageAspectOf(post)));
    return (
        <section className={style.root} aria-labelledby={labelId}>
            <h2 id={labelId} className={style.label}>
                ほかの写真
            </h2>
            <div className={style.grid}>
                {columns.map((tiles) => (
                    <div key={tiles[0]?.index} className={style.column}>
                        {tiles.map((tile, position) => {
                            const post = posts[tile.index];
                            const isLast = position === tiles.length - 1;
                            return (
                                <Link
                                    key={post.id}
                                    to="/moristagram/$id"
                                    params={{ id: post.id }}
                                    className={cx(
                                        style.tile,
                                        isLast && style.lastTile,
                                    )}
                                    aria-label={`ほかの写真 ${tile.index + 1} 枚目`}
                                >
                                    <BlurhashImage
                                        className={
                                            isLast ? style.image : undefined
                                        }
                                        src={post.imageUrl}
                                        width={post.width}
                                        height={post.height}
                                        placeholderUrl={post.placeholderUrl}
                                        // 押した先の投稿は、リンクの名前で伝える
                                        alt=""
                                        // 列の幅を 1 とした高さから、枠の縦横比を決める
                                        aspectRatio={1 / tile.height}
                                        crop={post.crop}
                                    />
                                </Link>
                            );
                        })}
                    </div>
                ))}
            </div>
        </section>
    );
};

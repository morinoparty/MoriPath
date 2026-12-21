import type { PostLikeState } from "../../../../lib/moristagram/post-likes";
import type { PublishedPost } from "../../../../lib/moristagram/published-post";
import type { RelatedPost } from "../../../../lib/moristagram/related-posts";

/** 詳細の画面を見ている人について、サーバーが決めた値 (設計 7.8) */
export interface PostViewer {
    /**
     * いいねを押せるか。MineAuth から Minecraft の UUID を取れたときだけ。
     * 取れないときは、数だけを見せる読むだけの詳細にする
     */
    canLike: boolean;
    /** 撮影者か。撮影者にだけ削除のメニューを出す */
    isPoster: boolean;
}

/** 詳細の画面に出すもの一式。loader でサーバーから受け取る */
export interface PostDetail {
    /** 投稿。返してよい値 (設計 7.6) だけ */
    post: PublishedPost;
    /** いいねの数と、見ている人がいいねしたか */
    likes: PostLikeState;
    viewer: PostViewer;
    /** ほかの写真。ほかに投稿が無ければ空 */
    related: RelatedPost[];
}

/**
 * 削除の結果。deleted は消えたこと、not-found は無い・投稿済みでない・別のプレイヤーのもの (区別しない)。
 * unavailable は MineAuth から UUID を取れず、撮影者か確かめられなかったこと
 */
export type DeletePostResult =
    | { kind: "deleted" }
    | { kind: "not-found" }
    | { kind: "unavailable" };

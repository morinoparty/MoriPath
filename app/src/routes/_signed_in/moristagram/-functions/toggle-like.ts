import type { PostLikeState } from "../../../../lib/moristagram/post-likes";

/** いいねを押したときに、サーバーの答えを待たずに見せる状態。付けるなら 1 増やし、外すなら 1 減らす */
export const toggledLikeState = ({
    count,
    liked,
}: PostLikeState): PostLikeState => ({
    liked: !liked,
    // 何かの食い違いで 0 を下回らないようにする
    count: Math.max(0, count + (liked ? -1 : 1)),
});

import { usePostLike } from "../../-functions/use-post-like";
import type { FeedPostItem } from "../../-types/feed";
import { LikeButton } from "../like-button";

export interface FeedPostLikeProps {
    post: FeedPostItem;
    /** いいねを押せるか。MineAuth から UUID を取れないときは、数だけを見せて押させない */
    canLike: boolean;
}

/**
 * 一覧の投稿のいいね。押すとその場で付ける・外すを切り替え、詳細と同じ置き場で状態を分け合う (設計 7.9)。
 * 数が 0 のときはハートだけを出す
 */
export const FeedPostLike = ({ post, canLike }: FeedPostLikeProps) => {
    // 一覧のページが読み込んだ状態と、そのページを読み始めた時刻を渡す
    const like = usePostLike(post.id, post.likes, post.likesReadAt);
    return (
        <LikeButton
            count={like.count}
            liked={like.liked}
            onToggle={canLike ? like.onToggle : undefined}
            hideZero
        />
    );
};

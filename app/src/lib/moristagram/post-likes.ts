import { nowInSeconds } from "./post-row";
import type { PublishedPostPage, PublishedPostSummary } from "./published-post";

// いいね (設計 7.9)。数はサインイン中の全員に見せるが、誰がいいねしたかは返さない。
// 見ている人がいいねしたかは、その人にだけ返す

/** 投稿のいいねの、見ている人から見た状態 */
export interface PostLikeState {
    /** いいねの数 */
    count: number;
    /** 見ている人がいいねしたか */
    liked: boolean;
}

/** 一覧の投稿 1 件。公開してよい値に、いいねの数と見ている人がいいねしたかを添える (設計 7.9) */
export interface FeedPostSummary extends PublishedPostSummary {
    likes: PostLikeState;
}

/** 一覧 (全員・タグ・撮影者) の 1 ページ。投稿ごとのいいねと、見ている人がいいねを押せるかを添える */
export interface FeedPostPage extends Omit<PublishedPostPage, "posts"> {
    posts: FeedPostSummary[];
    /** いいねを押せるか。MineAuth から Minecraft の UUID を取れたときだけ (詳細と同じ) */
    canLike: boolean;
}

/** いいねが 1 つも無い投稿の状態 */
const NO_LIKES: PostLikeState = { count: 0, liked: false };

/** 投稿のいいねの数と、playerUuid の人がいいねしたかを読む (投稿の状態は見ない) */
const likeStateStatements = (
    db: D1Database,
    postId: string,
    playerUuid: string | null,
) => [
    db
        .prepare(
            "SELECT COUNT(*) AS count FROM moristagram_post_likes WHERE post_id = ?",
        )
        .bind(postId),
    db
        .prepare(
            "SELECT COUNT(*) AS liked FROM moristagram_post_likes WHERE post_id = ? AND player_uuid = ?",
        )
        // UUID を取れない人は、誰とも一致しない空の文字列で数える
        .bind(postId, playerUuid ?? ""),
];

/** batch で読んだ数と、いいねしたかを 1 つにまとめる */
const toLikeState = (
    count: D1Result<unknown>,
    liked: D1Result<unknown>,
): PostLikeState => ({
    count: (count.results as { count: number }[])[0]?.count ?? 0,
    liked: ((liked.results as { liked: number }[])[0]?.liked ?? 0) > 0,
});

/** 投稿済みの投稿のいいねを読む。UUID を取れない人は、いいねしていないものとして数だけを返す */
export const readPostLikes = async (
    db: D1Database,
    postId: string,
    playerUuid: string | null,
): Promise<PostLikeState> => {
    const [count, liked] = await db.batch(
        likeStateStatements(db, postId, playerUuid),
    );
    return toLikeState(count, liked);
};

/**
 * playerUuid の人のいいねを、liked の状態にする。切り替えではなく状態を決めるので、何度送っても結果は同じ。
 * 投稿済みでなければ (無い・下書き・削除した) 何も変えずに null を返し、見つからない場合と区別しない。
 * 変えたあとの数と状態を、同じトランザクションの中で読んで返す
 */
export const setPostLike = async (
    db: D1Database,
    {
        postId,
        playerUuid,
        liked,
    }: { postId: string; playerUuid: string; liked: boolean },
): Promise<PostLikeState | null> => {
    const change = liked
        ? // 投稿済みのときだけ足す。既にいいねしていれば何もしない
          db
              .prepare(
                  `INSERT OR IGNORE INTO moristagram_post_likes (post_id, player_uuid, created_at)
                   SELECT id, ?, ? FROM moristagram_posts WHERE id = ? AND status = 'posted'`,
              )
              .bind(playerUuid, nowInSeconds(), postId)
        : // 投稿済みでなければ行は無い (投稿を消すと一緒に消える) ので、状態を見ずに消してよい
          db
              .prepare(
                  "DELETE FROM moristagram_post_likes WHERE post_id = ? AND player_uuid = ?",
              )
              .bind(postId, playerUuid);
    const [posted, , count, likedResult] = await db.batch([
        // 投稿済みかは、変える前に同じトランザクションで確かめる
        db
            .prepare(
                "SELECT 1 AS posted FROM moristagram_posts WHERE id = ? AND status = 'posted'",
            )
            .bind(postId),
        change,
        ...likeStateStatements(db, postId, playerUuid),
    ]);
    if (posted.results.length === 0) {
        return null;
    }
    return toLikeState(count, likedResult);
};

/**
 * 一覧の 1 ページ分の投稿のいいねを、1 つの SQL でまとめて読む (投稿ごとに問い合わせない)。
 * 主キー (post_id, player_uuid) の索引だけで、投稿ごとの数と playerUuid の人がいいねしたかを数える。
 * いいねの行が無い投稿は数 0 にする。UUID を取れない人は、いいねしていないものとして数だけを返す。
 * D1 は 1 つの文に結べる値が 100 個までなので、1 ページ (12 件) ずつ読む
 */
export const readPostLikesOf = async (
    db: D1Database,
    postIds: readonly string[],
    playerUuid: string | null,
): Promise<Map<string, PostLikeState>> => {
    const likes = new Map<string, PostLikeState>(
        postIds.map((id) => [id, NO_LIKES]),
    );
    if (postIds.length === 0) {
        return likes;
    }
    const { results } = await db
        .prepare(
            `SELECT post_id, COUNT(*) AS count, MAX(player_uuid = ?) AS liked
             FROM moristagram_post_likes
             WHERE post_id IN (${postIds.map(() => "?").join(", ")})
             GROUP BY post_id`,
        )
        // UUID を取れない人は、誰とも一致しない空の文字列で比べる
        .bind(playerUuid ?? "", ...postIds)
        .all<{ post_id: string; count: number; liked: number }>();
    for (const row of results) {
        likes.set(row.post_id, { count: row.count, liked: row.liked > 0 });
    }
    return likes;
};

/** 一覧の 1 ページに、投稿ごとのいいねと、見ている人がいいねを押せるかを添える */
export const withPostLikes = async (
    db: D1Database,
    page: PublishedPostPage,
    playerUuid: string | null,
): Promise<FeedPostPage> => {
    const likes = await readPostLikesOf(
        db,
        page.posts.map((post) => post.id),
        playerUuid,
    );
    return {
        ...page,
        posts: page.posts.map((post) => ({
            ...post,
            likes: likes.get(post.id) ?? NO_LIKES,
        })),
        canLike: playerUuid !== null,
    };
};

import type { FeedPostSummary } from "../../../../lib/moristagram/post-likes";

/**
 * 一覧 (全員・タグ・撮影者) に並べる投稿 1 件。
 * サーバーから受け取った値に、いいねを読み始めた時刻を添える。
 * 詳細や別のページで押したいいねの取り置きと、どちらが新しいかを比べるために使う
 */
export interface FeedPostItem extends FeedPostSummary {
    /** いいねを読み始めた時刻 (ミリ秒)。ブラウザで読んだページはブラウザの時計、最初の HTML のページはサーバーの時計 */
    likesReadAt: number;
}

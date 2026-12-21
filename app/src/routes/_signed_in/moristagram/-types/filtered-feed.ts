import type { FeedPostPage } from "../../../../lib/moristagram/post-likes";
import type { PostPlayer } from "../../../../lib/moristagram/published-post";

/** タグと撮影者の一覧の見出し (設計 7.12) */
export type FilteredFeedHeader =
    | {
          kind: "tag";
          /** 正規化したタグ。先頭の # は含まない */
          tag: string;
          /** そのタグの投稿の数 */
          count: number;
      }
    | {
          kind: "player";
          /** 撮影者。名前はサーバーで引き、引けなければ null */
          player: PostPlayer;
          /** その人の投稿の数 */
          count: number;
      };

/** タグと撮影者の一覧の 1 ページ。投稿ごとのいいねは一覧と同じく添える */
export interface FilteredPostPage extends FeedPostPage {
    /** 最初のページだけに入れる見出し。続きのページでは数え直さず null */
    header: FilteredFeedHeader | null;
}

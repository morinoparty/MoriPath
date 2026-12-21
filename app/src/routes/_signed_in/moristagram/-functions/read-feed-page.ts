import type { FeedPostPage } from "../../../../lib/moristagram/post-likes";
import type { FeedPostItem } from "../-types/feed";

/**
 * 一覧の 1 ページを読み、いいねを読み始めた時刻を投稿ごとに添える。
 * 読み終えた時刻ではなく読み始めた時刻にして、読んでいるあいだに押したいいねを、古い答えで上書きしないようにする。
 * ページごとに添えるので、続きのページを読んでも、前のページのいいねが新しいことにはならない
 */
export const readFeedPage = async <Page extends FeedPostPage>(
    read: () => Promise<Page>,
): Promise<Omit<Page, "posts"> & { posts: FeedPostItem[] }> => {
    const likesReadAt = Date.now();
    const page = await read();
    return {
        ...page,
        posts: page.posts.map((post) => ({ ...post, likesReadAt })),
    };
};

import type { Meta, StoryObj } from "@storybook/react";
import { FeedView } from "@/routes/_signed_in/moristagram/-components/feed-view";
import {
    samplePublishedPosts,
    transparentImage,
} from "../../sample-moristagram";
import { sampleSession } from "../../sample-players";
import { noop, withMoristagramProviders } from "./moristagram-decorator";

const meta: Meta<typeof FeedView> = {
    title: "Moristagram/FeedView",
    component: FeedView,
    tags: ["autodocs"],
    parameters: { layout: "fullscreen" },
    decorators: [withMoristagramProviders],
    args: {
        session: sampleSession,
        posts: samplePublishedPosts,
        hasMore: true,
        onLoadMore: noop,
        onRetry: noop,
    },
};

export default meta;

type Story = StoryObj<typeof FeedView>;

// 続きのある一覧。縦長の画像は 2:3 まで切り抜く。終わりに近づくと続きを読む (ここでは何もしない)
export const Default: Story = {};

// 最後のページまで読んだとき。終わりには何も出さない
export const End: Story = { args: { hasMore: false } };

// 画像が届く前。blurhash のぼかしを出す
export const ImagesLoading: Story = {
    args: {
        posts: samplePublishedPosts.map((post) => ({
            ...post,
            imageUrl: transparentImage,
        })),
    },
};

// 続きを読んでいるところ。一覧の終わりに小さな回転の印を出す
export const LoadingMore: Story = { args: { loadingMore: true } };

// 続きを読めなかったとき。自動では読み直さず、一言と「もう一度」を出す
export const LoadMoreFailed: Story = { args: { loadMoreFailed: true } };

// 最初のページを待っているあいだ
export const Loading: Story = { args: { posts: null, loading: true } };

// まだ誰も投稿していないとき
export const Empty: Story = { args: { posts: [], hasMore: false } };

// 読み込めなかったとき
export const Unavailable: Story = { args: { posts: null } };

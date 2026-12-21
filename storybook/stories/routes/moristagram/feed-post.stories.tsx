import type { Meta, StoryObj } from "@storybook/react";
import { FeedPost } from "@/routes/_signed_in/moristagram/-components/feed-post";
import {
    samplePublishedPosts,
    transparentImage,
} from "../../sample-moristagram";
import { withMoristagramProviders } from "./moristagram-decorator";

const meta: Meta<typeof FeedPost> = {
    title: "Moristagram/FeedPost",
    component: FeedPost,
    tags: ["autodocs"],
    decorators: [withMoristagramProviders],
    args: { post: samplePublishedPosts[0] },
};

export default meta;

type Story = StoryObj<typeof FeedPost>;

// 本文と駅のある横長の投稿
export const Default: Story = {};

// 本文も駅も無い縦長の投稿。2:3 より縦長なら 2:3 まで切り抜く
export const Portrait: Story = { args: { post: samplePublishedPosts[1] } };

// 駅名が長く、街の駅でない投稿
export const LongStationName: Story = {
    args: { post: samplePublishedPosts[2] },
};

// 本文が長いときは 2 行で切り、続きは詳細で読む
export const LongCaption: Story = {
    args: {
        post: {
            ...samplePublishedPosts[0],
            caption:
                "今日はみんなで新しい駅の開通を見に行きました。電車が来るまで駅前のベンチで待って、着いたらそのまま終点まで乗りました #開通 #もりのパーティ",
        },
    },
};

// 画像が届く前。サーバーで作った blurhash の下絵が見える
export const ImageLoading: Story = {
    args: { post: { ...samplePublishedPosts[0], imageUrl: transparentImage } },
};

// mc-api で名前を引けなかった人の投稿
export const UnknownName: Story = {
    args: {
        post: {
            ...samplePublishedPosts[0],
            player: { ...samplePublishedPosts[0].player, name: null },
        },
    },
};

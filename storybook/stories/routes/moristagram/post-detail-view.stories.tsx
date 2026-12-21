import type { Meta, StoryObj } from "@storybook/react";
import { PostDetailView } from "@/routes/_signed_in/moristagram/-components/post-detail-view";
import {
    samplePublishedPost,
    transparentImage,
} from "../../sample-moristagram";
import { withMoristagramProviders } from "./moristagram-decorator";

const meta: Meta<typeof PostDetailView> = {
    title: "Moristagram/PostDetailView",
    component: PostDetailView,
    tags: ["autodocs"],
    parameters: { layout: "fullscreen" },
    decorators: [withMoristagramProviders],
    args: { post: samplePublishedPost },
};

export default meta;

type Story = StoryObj<typeof PostDetailView>;

// 場所・座標・シェーダー・一緒にいた人をすべて載せた投稿。撮影情報は「情報」ボタンのシートで見る
export const Full: Story = {};

// 縦長の写真。2:3 より縦長なら 2:3 で中央を切り抜く
export const Portrait: Story = {
    args: {
        post: {
            ...samplePublishedPost,
            width: 1080,
            height: 1920,
            imageUrl: transparentImage,
        },
    },
};

// 本文も場所も無く、シェーダーを使わず、座標も載せず、1 人で撮った投稿
export const Minimal: Story = {
    args: {
        post: {
            ...samplePublishedPost,
            caption: null,
            place: null,
            shader: null,
            coordinates: null,
            companions: [],
        },
    },
};

// 本文が長く、改行を含むとき
export const LongCaption: Story = {
    args: {
        post: {
            ...samplePublishedPost,
            caption:
                "今日はみんなで新しい駅の開通を見に行きました。\n\n電車が来るまで駅前のベンチで待って、着いたらそのまま終点まで乗りました。https://example.com/a/very/long/url/that/should/wrap/inside/the/card",
            shader: { pack: "BSL_v8.2.09", profile: null },
        },
    },
};

// 画像が届く前。blurhash のぼかしを出す
export const ImageLoading: Story = {
    args: { post: { ...samplePublishedPost, imageUrl: transparentImage } },
};

// 無い・投稿されていない投稿を開いたとき
export const NotFound: Story = { args: { post: null } };

import type { Meta, StoryObj } from "@storybook/react";
import { PostDetailView } from "@/routes/_signed_in/moristagram/-components/post-detail-view";
import {
    samplePublishedPost,
    samplePublishedPosts,
    sampleRelatedPosts,
    transparentImage,
} from "../../sample-moristagram";
import { noop, withMoristagramProviders } from "./moristagram-decorator";

const meta: Meta<typeof PostDetailView> = {
    title: "Moristagram/PostDetailView",
    component: PostDetailView,
    tags: ["autodocs"],
    parameters: { layout: "fullscreen" },
    decorators: [withMoristagramProviders],
    args: {
        post: samplePublishedPost,
        like: { count: 12, liked: false, onToggle: noop },
        related: sampleRelatedPosts,
    },
};

export default meta;

type Story = StoryObj<typeof PostDetailView>;

// 場所・座標・シェーダー・一緒にいた人をすべて載せた投稿。撮影情報は「情報」ボタンのシートで見る。
// 下にほかの写真を 3 列の石積みで並べ、列の下端をそろえる
export const Full: Story = {};

// いいねしたあと。ハートを赤で塗り、数を濃くする
export const Liked: Story = {
    args: { like: { count: 13, liked: true, onToggle: noop } },
};

// 撮影者が見たとき。上部バーの右に「…」のメニューを出す
export const Own: Story = {
    args: {
        owner: { onDelete: noop, deleting: false, errorMessage: null },
    },
};

// MineAuth から UUID を取れず、いいねの数だけを見せるとき
export const ReadOnly: Story = {
    args: { like: { count: 12, liked: false } },
};

// 4:5 に切り抜いた投稿。範囲の比率で枠を取り、範囲の中だけを見せる
export const Cropped: Story = {
    args: {
        post: {
            ...samplePublishedPost,
            crop: { x: 528, y: 0, width: 864, height: 1080 },
        },
    },
};

// ほかの写真が少ないとき。列を減らし、それでも下端をそろえる
export const FewRelated: Story = {
    args: { related: sampleRelatedPosts.slice(0, 2) },
};

// ほかに投稿が無いとき。ほかの写真の欄ごと出さない
export const NoRelated: Story = {
    args: { related: [] },
};

// ほかの写真に切り抜いた投稿が混ざるとき
export const RelatedWithCrop: Story = {
    args: {
        related: [
            {
                ...sampleRelatedPosts[1],
                crop: samplePublishedPosts[2].crop,
            },
            ...sampleRelatedPosts.slice(2, 9),
        ],
    },
};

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

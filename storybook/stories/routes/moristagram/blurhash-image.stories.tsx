import type { Meta, StoryObj } from "@storybook/react";
import { BlurhashImage } from "@/routes/_signed_in/moristagram/-components/blurhash-image";
import {
    samplePublishedPosts,
    transparentImage,
} from "../../sample-moristagram";
import { withMoristagramProviders } from "./moristagram-decorator";

const meta: Meta<typeof BlurhashImage> = {
    title: "Moristagram/BlurhashImage",
    component: BlurhashImage,
    tags: ["autodocs"],
    decorators: [withMoristagramProviders],
    args: {
        src: samplePublishedPosts[0].imageUrl,
        width: 1920,
        height: 1080,
        placeholderUrl: samplePublishedPosts[2].placeholderUrl,
        alt: "スクリーンショット",
    },
};

export default meta;

type Story = StoryObj<typeof BlurhashImage>;

// 画像が届いたあと
export const Loaded: Story = {};

// 画像が届く前。blurhash のぼかしを出す
export const Placeholder: Story = { args: { src: transparentImage } };

// 縦長の画像を、横長の枠で中央から切り抜く
export const Cropped: Story = {
    args: {
        src: samplePublishedPosts[1].imageUrl,
        width: 1080,
        height: 1920,
        placeholderUrl: samplePublishedPosts[1].placeholderUrl,
        aspectRatio: 16 / 9,
    },
};

// blurhash を読めない (下絵が無い) ときは、面の色だけを敷く
export const InvalidBlurhash: Story = {
    args: { src: transparentImage, placeholderUrl: null },
};

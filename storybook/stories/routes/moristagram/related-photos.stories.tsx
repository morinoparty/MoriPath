import type { Meta, StoryObj } from "@storybook/react";
import { RelatedPhotos } from "@/routes/_signed_in/moristagram/-components/related-photos";
import { sampleRelatedPosts } from "../../sample-moristagram";
import { withMoristagramProviders } from "./moristagram-decorator";

const meta: Meta<typeof RelatedPhotos> = {
    title: "Moristagram/RelatedPhotos",
    component: RelatedPhotos,
    tags: ["autodocs"],
    parameters: { layout: "fullscreen" },
    decorators: [withMoristagramProviders],
    args: { posts: sampleRelatedPosts },
};

export default meta;

type Story = StoryObj<typeof RelatedPhotos>;

// 15 枚を 2 列の石積みに並べ、各列の最後の 1 枚を伸ばすか縮めて下端をそろえる
export const Full: Story = {};

// 横長の写真だけのとき
export const AllLandscape: Story = {
    args: {
        posts: sampleRelatedPosts.filter((post) => post.width > post.height),
    },
};

// 1 枚・2 枚のとき。列を減らす
export const One: Story = { args: { posts: sampleRelatedPosts.slice(0, 1) } };
export const Two: Story = { args: { posts: sampleRelatedPosts.slice(0, 2) } };

// 画像が届く前。下絵が無ければ面の色だけを出す
export const Loading: Story = {
    args: {
        posts: sampleRelatedPosts.map((post) => ({
            ...post,
            imageUrl: "data:image/gif;base64,R0lGODlhAQABAAAAACw=",
        })),
    },
};

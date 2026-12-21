import type { Meta, StoryObj } from "@storybook/react";
import { PostCard } from "@/routes/_signed_in/moristagram/-components/post-card";
import { samplePublishedPosts } from "../../sample-moristagram";
import { withMoristagramProviders } from "./moristagram-decorator";

const meta: Meta<typeof PostCard> = {
    title: "Moristagram/PostCard",
    component: PostCard,
    tags: ["autodocs"],
    decorators: [withMoristagramProviders],
    args: { post: samplePublishedPosts[0] },
};

export default meta;

type Story = StoryObj<typeof PostCard>;

// 本文と場所のある横長の投稿
export const Default: Story = {};

// 本文も場所も無い縦長の投稿。4:5 まで切り抜く
export const Portrait: Story = { args: { post: samplePublishedPosts[1] } };

// 駅名が長く、街の駅でない投稿
export const LongStationName: Story = {
    args: { post: samplePublishedPosts[2] },
};

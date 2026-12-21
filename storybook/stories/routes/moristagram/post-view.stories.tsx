import type { Meta, StoryObj } from "@storybook/react";
import { PostView } from "@/routes/_signed_in/moristagram/post/-components/post-view";
import { samplePlayers } from "../../sample-players";
import { withMoristagramProviders } from "./moristagram-decorator";

const meta: Meta<typeof PostView> = {
    title: "Moristagram/PostView",
    component: PostView,
    tags: ["autodocs"],
    parameters: { layout: "fullscreen" },
    decorators: [withMoristagramProviders],
};

export default meta;

type Story = StoryObj<typeof PostView>;

// mod が画像を送っている途中。届けばフォームに切り替わる
export const Uploading: Story = { args: { state: "uploading" } };

// 自分で破棄したか、期限が切れて投稿されなかったとき
export const Discarded: Story = { args: { state: "discarded" } };

// 下書きが無いか、別のプレイヤーのもののとき。いまログインしている人を添える
export const NotFound: Story = {
    args: { state: "not-found", account: samplePlayers.nikomaru },
};

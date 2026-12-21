import type { Meta, StoryObj } from "@storybook/react";
import { PostView } from "@/routes/_signed_in/moristagram/post/-components/post-view";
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

// 下書きが無いか、別のプレイヤーのもののとき
export const NotFound: Story = { args: { notice: "not-found" } };

import type { Meta, StoryObj } from "@storybook/react";
import { PostAuthor } from "@/routes/_signed_in/moristagram/-components/post-author";
import { samplePlayers } from "../../sample-players";
import { withMoristagramProviders } from "./moristagram-decorator";

const meta: Meta<typeof PostAuthor> = {
    title: "Moristagram/PostAuthor",
    component: PostAuthor,
    tags: ["autodocs"],
    decorators: [withMoristagramProviders],
    args: { player: samplePlayers.nikomaru, postedAt: 1_797_840_000 },
};

export default meta;

type Story = StoryObj<typeof PostAuthor>;

// 名前の分かっている人
export const Default: Story = {};

// 長い名前
export const LongName: Story = {
    args: { player: samplePlayers.tututututu201 },
};

// mc-api に名前が無い人
export const UnknownName: Story = {
    args: { player: { id: samplePlayers.kina1120.id, name: null } },
};

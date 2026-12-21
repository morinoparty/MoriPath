import type { Meta, StoryObj } from "@storybook/react";
import { PostAuthor } from "@/routes/_signed_in/moristagram/-components/post-author";
import { samplePlayers } from "../../sample-players";
import { withMoristagramProviders } from "./moristagram-decorator";

const meta: Meta<typeof PostAuthor> = {
    title: "Moristagram/PostAuthor",
    component: PostAuthor,
    tags: ["autodocs"],
    decorators: [withMoristagramProviders],
    args: { player: samplePlayers.nikomaru, note: "もりもと港駅 · もりもと" },
};

export default meta;

type Story = StoryObj<typeof PostAuthor>;

// 名前の下に場所を添える (一覧)
export const Default: Story = {};

// 補足が無いときは名前だけ
export const NameOnly: Story = { args: { note: undefined } };

// 長い名前と長い駅の名前。どちらも 1 行で切る
export const LongName: Story = {
    args: {
        player: samplePlayers.tututututu201,
        note: "とても長い名前の、海の見える丘の上の駅 · もりもと",
    },
};

// mc-api に名前が無い人
export const UnknownName: Story = {
    args: { player: { id: samplePlayers.kina1120.id, name: null } },
};

// 一覧と詳細。撮影者の一覧へのリンクにする
export const Linked: Story = { args: { linked: true } };

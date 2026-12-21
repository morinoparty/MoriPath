import type { Meta, StoryObj } from "@storybook/react";
import { PostOwnerMenu } from "@/routes/_signed_in/moristagram/-components/post-owner-menu";
import { noop, withMoristagramProviders } from "./moristagram-decorator";

const meta: Meta<typeof PostOwnerMenu> = {
    title: "Moristagram/PostOwnerMenu",
    component: PostOwnerMenu,
    tags: ["autodocs"],
    decorators: [withMoristagramProviders],
    args: { onDelete: noop, deleting: false, errorMessage: null },
};

export default meta;

type Story = StoryObj<typeof PostOwnerMenu>;

// 閉じているとき。撮影者の詳細の上部バーの右に置く「…」
export const Closed: Story = {};

// 「…」を押したとき。「削除する」を赤で出す
export const MenuOpen: Story = { args: { defaultMenuOpen: true } };

// 「削除する」を選んだとき。消すと戻せないので、確かめる
export const Confirm: Story = { args: { defaultConfirmOpen: true } };

// 削除を送っているところ。閉じさせず、ボタンも押させない
export const Deleting: Story = {
    args: { defaultConfirmOpen: true, deleting: true },
};

// 削除できなかったとき
export const Failed: Story = {
    args: {
        defaultConfirmOpen: true,
        errorMessage: "削除できませんでした。もう一度ためしてね。",
    },
};

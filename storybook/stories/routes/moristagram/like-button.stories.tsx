import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";
import {
    LikeButton,
    type LikeButtonProps,
} from "@/routes/_signed_in/moristagram/-components/like-button";
import { noop, withMoristagramProviders } from "./moristagram-decorator";

const meta: Meta<typeof LikeButton> = {
    title: "Moristagram/LikeButton",
    component: LikeButton,
    tags: ["autodocs"],
    decorators: [withMoristagramProviders],
    args: { count: 12, liked: false, onToggle: noop },
};

export default meta;

type Story = StoryObj<typeof LikeButton>;

// まだいいねしていないとき。ハートは線だけで、数は薄い
export const NotLiked: Story = {};

// いいねしたあと。ハートを赤で塗り、数を濃くする
export const Liked: Story = { args: { count: 13, liked: true } };

// 誰もいいねしていないとき
export const Zero: Story = { args: { count: 0 } };

// 数が多いとき。桁区切りで出す
export const Many: Story = { args: { count: 12_345, liked: true } };

// MineAuth から UUID を取れず、数だけを見せて押せないとき
export const ReadOnly: Story = { args: { onToggle: undefined } };

/** 押すと付ける・外すを切り替える (サーバーには送らない) */
const InteractiveLikeButton = ({
    count: initialCount,
    liked: initialLiked,
}: LikeButtonProps) => {
    const [state, setState] = useState({
        count: initialCount,
        liked: initialLiked,
    });
    return (
        <LikeButton
            {...state}
            onToggle={() =>
                setState(({ count, liked }) => ({
                    count: count + (liked ? -1 : 1),
                    liked: !liked,
                }))
            }
        />
    );
};

export const Interactive: Story = {
    render: (args) => <InteractiveLikeButton {...args} />,
};

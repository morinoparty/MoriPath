import type { Meta, StoryObj } from "@storybook/react";
import { expect, fn, userEvent, within } from "storybook/test";
import { PlayLogView } from "@/routes/_signed_in/play-log/-components/play-log-view";
import { css } from "../../../styled-system/css";
import { emptyPlaytime, samplePlaytime } from "./sample-playtime";

const meta: Meta<typeof PlayLogView> = {
    title: "PlayLog/PlayLogView",
    component: PlayLogView,
    tags: ["autodocs"],
    parameters: {
        layout: "fullscreen",
    },
    decorators: [
        // アプリの Layout に合わせ、スマートフォンの幅で表示する
        (Story) => (
            <div
                className={css({
                    maxWidth: "md",
                    margin: "0 auto",
                    minHeight: "100vh",
                    bg: "colorPalette.bg",
                    color: "colorPalette.fg",
                    textStyle: "body",
                })}
            >
                <Story />
            </div>
        ),
    ],
    args: {
        playtime: samplePlaytime,
        onRetry: () => {},
    },
};

export default meta;

type Story = StoryObj<typeof PlayLogView>;

// 1 週間 × 2 時間ごとのグラフと、1 年 × 1 日ごとのグラフ
export const Default: Story = {};

// 一度も遊んでいないときは、薄いグラフだけが並ぶ
export const Empty: Story = {
    args: { playtime: emptyPlaytime },
};

// 取得に失敗したときは、再読み込みを促す
export const Failed: Story = {
    args: { playtime: null, onRetry: fn() },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await userEvent.click(
            canvas.getByRole("button", { name: "再読み込み" }),
        );
        await expect(args.onRetry).toHaveBeenCalledOnce();
    },
};

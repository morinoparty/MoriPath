import type { Meta, StoryObj } from "@storybook/react";
import { TabBar } from "@/components/tab-bar";
import { QuestView } from "@/routes/_signed_in/quest/-components/quest-view";
import { css } from "../../../styled-system/css";
import { sampleSession } from "../../sample-players";
import {
    sampleActiveBoard,
    sampleAllCompletedBoard,
    sampleMixedBoard,
    sampleUnorderedBoard,
} from "./quest-decorator";

const meta: Meta<typeof QuestView> = {
    title: "Quest/QuestView",
    component: QuestView,
    tags: ["autodocs"],
    parameters: {
        layout: "fullscreen",
        // TabBar は position: fixed なので、ドキュメントでも iframe に分けて表示する
        docs: { story: { inline: false, iframeHeight: 874 } },
    },
    decorators: [
        (Story) => (
            // _signed_in レイアウトと同じく、浮いている TabBar の分だけ下を空け、濃い地の色を敷く
            <div
                className={css({
                    maxWidth: "md",
                    margin: "0 auto",
                    minHeight: "100vh",
                    paddingBottom: "calc(120px + env(safe-area-inset-bottom))",
                    bg: "colorPalette.bg.secondary",
                    color: "colorPalette.fg",
                    textStyle: "body",
                })}
            >
                <Story />
                <TabBar active="quest" />
            </div>
        ),
    ],
    args: {
        session: sampleSession,
        board: sampleActiveBoard,
    },
};

export default meta;

type Story = StoryObj<typeof QuestView>;

// 受けたばかりで、すべて進めている途中
export const Active: Story = {};

// 報告待ち・受け取り済みが混ざった日。受付嬢が報酬を差し出して報告を促す
export const Mixed: Story = {
    args: { board: sampleMixedBoard },
};

// すべての報酬を受け取った日は、受付嬢が喜んでねぎらう
export const AllCompleted: Story = {
    args: { board: sampleAllCompletedBoard },
};

// まだ受けていない日は、ゲーム内の受付で受けるよう案内する
export const Unordered: Story = {
    args: { board: sampleUnorderedBoard },
};

// 取得できなかったとき
export const Unavailable: Story = {
    args: { board: null },
};

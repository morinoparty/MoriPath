import type { Meta, StoryObj } from "@storybook/react";
import { ReceptionistGuide } from "@/routes/_signed_in/quest/-components/receptionist-guide";
import {
    sampleActiveBoard,
    sampleAllCompletedBoard,
    sampleMixedBoard,
    sampleUnorderedBoard,
    withQuestPageFrame,
} from "./quest-decorator";

const meta: Meta<typeof ReceptionistGuide> = {
    title: "Quest/ReceptionistGuide",
    component: ReceptionistGuide,
    tags: ["autodocs"],
    decorators: [withQuestPageFrame],
    args: {
        board: sampleUnorderedBoard,
    },
};

export default meta;

type Story = StoryObj<typeof ReceptionistGuide>;

// まだ受けていない日。手を振って、資源サーバーの受付へ呼び込む
export const Unordered: Story = {};

// 進めているあいだは、首をかしげて見守る
export const Active: Story = {
    args: { board: sampleActiveBoard },
};

// 報告待ちのクエストがあるときは、報酬を差し出して報告を促す
export const Reportable: Story = {
    args: { board: sampleMixedBoard },
};

// すべての報酬を受け取った日は、両腕を上げて喜ぶ
export const AllCompleted: Story = {
    args: { board: sampleAllCompletedBoard },
};

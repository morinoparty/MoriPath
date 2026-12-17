import type { Meta, StoryObj } from "@storybook/react";
import { YearGrass } from "@/routes/_signed_in/play-log/-components/year-grass";
import { withGrassCard } from "./grass-decorator";
import { emptyPlaytime, samplePlaytime } from "./sample-playtime";

const meta: Meta<typeof YearGrass> = {
    title: "PlayLog/YearGrass",
    component: YearGrass,
    tags: ["autodocs"],
    decorators: [withGrassCard],
    args: { year: samplePlaytime.year },
};

export default meta;

type Story = StoryObj<typeof YearGrass>;

// 列が週 (日曜はじまり)、1 マスが 1 日。開いた時点で右端 (今日の週) が見える
export const Default: Story = {};

// 遊んでいない年は、いちばん薄いマスだけが並ぶ
export const Empty: Story = {
    args: { year: emptyPlaytime.year },
};

import type { Meta, StoryObj } from "@storybook/react";
import { WeekGrass } from "@/routes/_signed_in/play-log/-components/week-grass";
import { withGrassCard } from "./grass-decorator";
import { emptyPlaytime, samplePlaytime } from "./sample-playtime";

const meta: Meta<typeof WeekGrass> = {
    title: "PlayLog/WeekGrass",
    component: WeekGrass,
    tags: ["autodocs"],
    decorators: [withGrassCard],
    args: { week: samplePlaytime.week },
};

export default meta;

type Story = StoryObj<typeof WeekGrass>;

// 行が日 (下端が今日)、列が JST の 2 時間ごとのブロック (0 時が左)
export const Default: Story = {};

// 遊んでいない週は、いちばん薄いマスだけが並ぶ
export const Empty: Story = {
    args: { week: emptyPlaytime.week },
};

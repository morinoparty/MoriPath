import { MinecraftProvider } from "@morinoparty/chlorophyll-react/components";
import type { Meta, StoryObj } from "@storybook/react";
import { TabBar } from "@/components/tab-bar";
import { HomeView } from "@/routes/_signed_in/-components/home-view";
import { css } from "../../styled-system/css";
import { sampleDiaryEntries } from "../sample-diary";
import {
    craftheadAvatarUrl,
    sampleOnlinePlayers,
    samplePlayers,
    sampleSession,
} from "../sample-players";

const meta: Meta<typeof HomeView> = {
    title: "Index/HomeView",
    component: HomeView,
    tags: ["autodocs"],
    parameters: {
        layout: "fullscreen",
    },
    decorators: [
        (Story) => (
            <MinecraftProvider config={{ avatarUrl: craftheadAvatarUrl }}>
                {/* 実際の画面と同じく、TabBar に隠れない下余白を取ってから TabBar を重ねる */}
                <div
                    className={css({
                        bg: "colorPalette.bg",
                        maxWidth: "md",
                        minHeight: "100vh",
                        margin: "0 auto",
                        paddingBottom: "120px",
                    })}
                >
                    <Story />
                    <TabBar active="home" />
                </div>
            </MinecraftProvider>
        ),
    ],
};

export default meta;

type Story = StoryObj<typeof HomeView>;

export const Default: Story = {
    args: {
        session: sampleSession,
        player: samplePlayers.nikomaru,
        balance: 12480,
        claimBlocks: 1240,
        voteStreak: 7,
        diaryEntries: sampleDiaryEntries,
        onlinePlayers: sampleOnlinePlayers,
    },
};

// サーバーに誰もいないとき
export const NobodyOnline: Story = {
    args: {
        session: sampleSession,
        player: samplePlayers.nikomaru,
        balance: 12480,
        claimBlocks: 1240,
        voteStreak: 7,
        diaryEntries: sampleDiaryEntries,
        onlinePlayers: [],
    },
};

// 投票状況などが取れず、ダイアリーもまだ無いとき
export const Unavailable: Story = {
    args: {
        session: sampleSession,
        player: samplePlayers.nikomaru,
        balance: null,
        claimBlocks: null,
        voteStreak: null,
        diaryEntries: null,
        onlinePlayers: null,
    },
};

// タブで移ってきて loader を待つあいだ。見出しとスキンは先に出し、ほかは場所取りにする
export const Loading: Story = {
    args: {
        session: sampleSession,
        player: samplePlayers.nikomaru,
        loading: true,
    },
};

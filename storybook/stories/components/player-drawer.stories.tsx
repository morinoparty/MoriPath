import {
    Button,
    MinecraftProvider,
} from "@morinoparty/chlorophyll-react/components";
import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";
import {
    type PlayerBoopState,
    PlayerDrawerView,
    type PlayerDrawerViewProps,
} from "@/components/player-drawer-view";
import type { Stamp } from "@/routes/_signed_in/my-page/-types/stamp";
import { css } from "../../styled-system/css";
import { craftheadAvatarUrl, samplePlayers } from "../sample-players";
import { sampleStamps } from "../sample-stamps";

// 日数とフレーズが日によって変わらないよう、基準時刻をそろえる
const fixedReferenceTime = Date.UTC(2026, 11, 18, 3, 0, 0);

const chocolattActivity = {
    online: true,
    lastSeenAt: "2026-12-18T02:30:00Z",
};

/** 押したスタンプで「送った」状態まで進める。実際の送信はしない */
const InteractiveDrawer = (
    props: Omit<PlayerDrawerViewProps, "boop" | "onBoop">,
) => {
    const [boop, setBoop] = useState<PlayerBoopState>({ status: "idle" });
    const handleBoop = (stamp: Stamp) => {
        setBoop({ status: "sending", stamp });
        setTimeout(() => setBoop({ status: "sent", stamp }), 600);
    };
    return <PlayerDrawerView {...props} boop={boop} onBoop={handleBoop} />;
};

const meta: Meta<typeof InteractiveDrawer> = {
    title: "Components/PlayerDrawer",
    component: InteractiveDrawer,
    tags: ["autodocs"],
    parameters: {
        layout: "fullscreen",
    },
    decorators: [
        (Story) => (
            <MinecraftProvider config={{ avatarUrl: craftheadAvatarUrl }}>
                {/* シートが画面下から開く様子を見るため、ホームと同じ地の色で画面いっぱいに敷く */}
                <div
                    className={css({
                        bg: "colorPalette.bg",
                        minHeight: "100vh",
                        padding: "6",
                    })}
                >
                    <Story />
                </div>
            </MinecraftProvider>
        ),
    ],
    args: {
        player: samplePlayers.chocolatt,
        children: <Button>Chocolatt を開く</Button>,
        defaultOpen: true,
        isSelf: false,
        serverLabel: "メインサーバー",
        // 地図のサーバーにいるので「マップで見る」を出す
        onMap: true,
        activity: chocolattActivity,
        shopCount: 3,
        stamps: sampleStamps.owned,
        referenceTime: fixedReferenceTime,
    },
};

export default meta;

type Story = StoryObj<typeof InteractiveDrawer>;

// オンラインの人を開いたところ。スタンプを押すとつっついた状態になる
export const Online: Story = {};

// オフラインの人。いるサーバーは出さず、最後に来た日を出す
export const Offline: Story = {
    args: {
        player: samplePlayers.kina1120,
        serverLabel: null,
        onMap: false,
        activity: {
            online: false,
            lastSeenAt: "2026-12-15T20:00:00Z",
        },
    },
};

// 記録とスタンプを読み込んでいるあいだ
export const Loading: Story = {
    args: {
        activity: undefined,
        shopCount: undefined,
        stamps: undefined,
    },
};

// 地図に無いサーバーにいる人。「マップで見る」は出さない
export const OtherServer: Story = {
    args: {
        serverLabel: "資源サーバー",
        onMap: false,
    },
};

// 自分を開いたとき。送る・つっつくは出さず、地図のサーバーにいれば「マップで見る」だけを出す
export const Self: Story = {
    args: {
        player: samplePlayers.nikomaru,
        isSelf: true,
        serverLabel: "メインサーバー",
    },
};

// 閉じた状態。ボタンを押すと開く
export const Closed: Story = {
    args: {
        defaultOpen: false,
    },
};

import type { Meta, StoryObj } from "@storybook/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { PostInfoSheet } from "@/routes/_signed_in/moristagram/-components/post-info-sheet";
import { samplePublishedPost } from "../../sample-moristagram";
import { withMoristagramProviders } from "./moristagram-decorator";

const meta: Meta<typeof PostInfoSheet> = {
    title: "Moristagram/PostInfoSheet",
    component: PostInfoSheet,
    tags: ["autodocs"],
    parameters: { layout: "fullscreen" },
    decorators: [withMoristagramProviders],
    args: { post: samplePublishedPost, defaultOpen: true },
};

export default meta;

type Story = StoryObj<typeof PostInfoSheet>;

// 撮った日時・場所・一緒にいた人・シェーダー・座標をすべて載せた投稿
export const Full: Story = {};

// 場所も一緒にいた人も無く、シェーダーを使わず、座標も載せなかった投稿。撮った日時とサーバーだけが出る
export const Minimal: Story = {
    args: {
        post: {
            ...samplePublishedPost,
            place: null,
            shader: null,
            coordinates: null,
            companions: [],
        },
    },
};

// 資源サーバーで撮ったとき。/map にはその地図が無いため、マップへのリンクは出さない
export const ResourceServer: Story = {
    args: { post: { ...samplePublishedPost, server: "res" } },
};

// 知らないワールドで撮ったとき。サーバーの名前だけを出し、リンクにしない
export const UnknownWorld: Story = {
    args: {
        post: {
            ...samplePublishedPost,
            coordinates: { world: "event_world", x: 10, y: 70, z: 20 },
        },
    },
};

// 閉じているとき。投稿した人の行に置く「情報」ボタンだけが見える
export const Closed: Story = { args: { defaultOpen: false } };

// 駅の位置を AdvanceRailway で引けたとき。駅名が /map の駅ピンへのリンクになる
export const StationLink: Story = {
    decorators: [
        (Story) => {
            const client = new QueryClient();
            client.setQueryData(
                ["moristagram", "station-map-search", samplePublishedPost.id],
                {
                    world: "minecraft_overworld",
                    pin: "station:120,-340",
                    label: samplePublishedPost.place?.stationName,
                },
            );
            return (
                <QueryClientProvider client={client}>
                    <Story />
                </QueryClientProvider>
            );
        },
    ],
};

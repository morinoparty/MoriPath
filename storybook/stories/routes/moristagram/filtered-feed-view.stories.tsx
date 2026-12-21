import type { Meta, StoryObj } from "@storybook/react";
import { FilteredFeedView } from "@/routes/_signed_in/moristagram/-components/filtered-feed-view";
import { samplePublishedPosts } from "../../sample-moristagram";
import { samplePlayers } from "../../sample-players";
import { noop, withMoristagramProviders } from "./moristagram-decorator";

const meta: Meta<typeof FilteredFeedView> = {
    title: "Moristagram/FilteredFeedView",
    component: FilteredFeedView,
    tags: ["autodocs"],
    parameters: { layout: "fullscreen" },
    decorators: [withMoristagramProviders],
    args: {
        kind: "tag",
        header: { kind: "tag", tag: "夕焼け", count: 24 },
        posts: samplePublishedPosts,
        hasMore: true,
        onLoadMore: noop,
        onRetry: noop,
    },
};

export default meta;

type Story = StoryObj<typeof FilteredFeedView>;

// ハッシュタグの一覧。見出しにタグと投稿の数を出し、下に一覧と同じ形で並べる
export const Tag: Story = {};

// 撮影者の一覧。見出しに顔・名前・投稿の数を出す
export const Player: Story = {
    args: {
        kind: "player",
        header: { kind: "player", player: samplePlayers.nikomaru, count: 3 },
        posts: samplePublishedPosts.map((post) => ({
            ...post,
            player: samplePlayers.nikomaru,
        })),
        hasMore: false,
    },
};

// 名前を引けなかった撮影者。「名前不明」と出す
export const PlayerWithoutName: Story = {
    args: {
        kind: "player",
        header: {
            kind: "player",
            player: { id: samplePlayers.hikighaL.id, name: null },
            count: 0,
        },
        posts: [],
        hasMore: false,
    },
};

// タグの付いた投稿がまだ無いとき
export const TagEmpty: Story = {
    args: {
        header: { kind: "tag", tag: "はじめてのタグ", count: 0 },
        posts: [],
        hasMore: false,
    },
};

// 長いタグは 1 行に収める
export const LongTag: Story = {
    args: {
        header: {
            kind: "tag",
            tag: "とても長いハッシュタグをつけてみたらどうなるのかを確かめるためのタグ",
            count: 1,
        },
        posts: samplePublishedPosts.slice(0, 1),
        hasMore: false,
    },
};

// 最初のページを待っているあいだ (撮影者の一覧は顔の場所も取る)
export const Loading: Story = {
    args: { header: null, posts: null, loading: true },
};

export const PlayerLoading: Story = {
    args: { kind: "player", header: null, posts: null, loading: true },
};

// 読み込めなかったとき
export const Unavailable: Story = { args: { header: null, posts: null } };

// タグにできない値や UUID の形でない URL
export const NotFound: Story = {
    args: { header: null, posts: null, notFound: true },
};

export const PlayerNotFound: Story = {
    args: { kind: "player", header: null, posts: null, notFound: true },
};

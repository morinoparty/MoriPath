import type { Meta, StoryObj } from "@storybook/react";
import { FilteredFeedView } from "@/routes/_signed_in/moristagram/-components/filtered-feed-view";
import { sampleFeedPosts } from "../../sample-moristagram";
import { samplePlayers } from "../../sample-players";
import {
    noop,
    renderStoryLike,
    withMoristagramProviders,
} from "./moristagram-decorator";

const meta: Meta<typeof FilteredFeedView> = {
    title: "Moristagram/FilteredFeedView",
    component: FilteredFeedView,
    tags: ["autodocs"],
    parameters: { layout: "fullscreen" },
    decorators: [withMoristagramProviders],
    args: {
        kind: "tag",
        header: { kind: "tag", tag: "夕焼け", count: 24 },
        posts: sampleFeedPosts,
        renderLike: renderStoryLike,
        hasMore: true,
        onLoadMore: noop,
        onRetry: noop,
    },
};

export default meta;

type Story = StoryObj<typeof FilteredFeedView>;

// ハッシュタグの一覧。上部バーにタグ、その下に投稿の数を小さく出し、一覧と同じ形で並べる
export const Tag: Story = {};

// 撮影者の一覧。上部バーに小さな顔と名前、その下に投稿の数を小さく出す。
// 投稿は一覧と同じ形のまま (名札も残す) で、名札は今のページなのでリンクにしない
export const Player: Story = {
    args: {
        kind: "player",
        header: { kind: "player", player: samplePlayers.nikomaru, count: 3 },
        posts: sampleFeedPosts.map((post) => ({
            ...post,
            player: samplePlayers.nikomaru,
        })),
        hasMore: false,
    },
};

// 投稿の無い撮影者。名前を引けなかったときは「名前不明」と出す。数は出さない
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

// 投稿の無い撮影者 (名前あり)
export const PlayerEmpty: Story = {
    args: {
        kind: "player",
        header: { kind: "player", player: samplePlayers.hikighaL, count: 0 },
        posts: [],
        hasMore: false,
    },
};

// タグの付いた投稿がまだ無いとき。数は出さず、タグの入れ方を案内する
export const TagEmpty: Story = {
    args: {
        header: { kind: "tag", tag: "しろくま", count: 0 },
        posts: [],
        hasMore: false,
    },
};

// 長いタグは、上部バーの中で 1 行に収める
export const LongTag: Story = {
    args: {
        header: {
            kind: "tag",
            tag: "とても長いハッシュタグをつけてみたらどうなるのかを確かめるためのタグ",
            count: 1,
        },
        posts: sampleFeedPosts.slice(0, 1),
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

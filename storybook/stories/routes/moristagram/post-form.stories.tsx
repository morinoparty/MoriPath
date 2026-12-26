import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";
import {
    PostForm,
    type PostFormProps,
} from "@/routes/_signed_in/moristagram/post/-components/post-form";
import { PostView } from "@/routes/_signed_in/moristagram/post/-components/post-view";
import type { PostDraft } from "@/routes/_signed_in/moristagram/post/-types/post-draft";
import { samplePlayers } from "../../sample-players";
import { noop, withMoristagramProviders } from "./moristagram-decorator";

// main で撮った下書き。画像は横長の空の絵で代える
const sampleDraft: PostDraft = {
    id: "0b8f6f0e-6f3c-4b57-9d51-1f5b4c1c9a10",
    player: samplePlayers.nikomaru,
    avatarUrl: "",
    imageUrl: `data:image/svg+xml,${encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 9"><path fill="skyblue" d="M0 0h16v9H0z"/><path fill="seagreen" d="M0 6h16v3H0z"/></svg>`,
    )}`,
    width: 1920,
    height: 1080,
    placeholderUrl: null,
    // 近くにいた人を先に、同じサーバーにいたほかの人をあとに並べる
    candidates: [
        { ...samplePlayers.chocolatt, nearby: true },
        { ...samplePlayers.kina1120, nearby: true },
        { ...samplePlayers.hikighaL, nearby: false },
    ],
    stations: [
        {
            id: "station-1",
            name: "もりもと駅",
            townLabel: "もりもと",
            distance: 48.2,
        },
        {
            id: "station-2",
            name: "神森駅",
            townLabel: "神森",
            distance: 812,
        },
        {
            id: "station-3",
            name: "とても長い名前の、海の見える丘の上の駅",
            townLabel: null,
            distance: 12_340,
        },
    ],
};

/** 入力を自分で持ち、操作すると見た目が変わるようにする */
const InteractivePostForm = (props: PostFormProps) => {
    const [values, setValues] = useState(props.values);
    return (
        <PostForm
            {...props}
            values={values}
            onChange={(changed) =>
                setValues((current) => ({ ...current, ...changed }))
            }
        />
    );
};

const initialValues: PostFormProps["values"] = {
    caption: "",
    stationId: null,
    companions: sampleDraft.candidates
        .filter((player) => player.nearby)
        .map((player) => player.id),
    showCoordinates: true,
    crop: null,
};

const meta: Meta<typeof PostForm> = {
    title: "Moristagram/PostForm",
    component: PostForm,
    tags: ["autodocs"],
    parameters: { layout: "fullscreen" },
    decorators: [withMoristagramProviders],
    // 画面の中での見え方を確かめられるよう、投稿画面の枠に入れる
    render: (args) => (
        <PostView>
            <InteractivePostForm {...args} />
        </PostView>
    ),
    args: {
        draft: sampleDraft,
        values: initialValues,
        onChange: noop,
        pendingAction: null,
        canPublish: true,
        errorMessage: null,
        onPublish: noop,
        onDiscard: noop,
    },
};

export default meta;

type Story = StoryObj<typeof PostForm>;

// 開いた直後。近くにいた全員とシェーダーが選ばれている
export const Initial: Story = {};

// 入力した後
export const Filled: Story = {
    args: {
        values: {
            ...initialValues,
            caption: "夕日がきれいだった！",
            stationId: "station-1",
            companions: [samplePlayers.chocolatt.id],
            // 座標を外したとき
            showCoordinates: false,
        },
    },
};

// 近くに誰もおらず、駅の無いサーバーで撮ったとき
export const Minimal: Story = {
    args: {
        draft: { ...sampleDraft, candidates: [], stations: [] },
        values: { ...initialValues, companions: [] },
    },
};

// 同じサーバーに大勢いたとき。候補は 1 行のまま横にスクロールし、近くにいた人だけ選んである
export const ManyOnline: Story = {
    args: {
        draft: {
            ...sampleDraft,
            candidates: [
                ...sampleDraft.candidates,
                ...Array.from({ length: 20 }, (_, i) => ({
                    id: `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`,
                    name: `player_${String(i + 1).padStart(2, "0")}`,
                    nearby: false,
                })),
            ],
        },
    },
};

// 駅の情報を取れなかったとき。場所なしで投稿できる
export const StationsUnavailable: Story = {
    args: { draft: { ...sampleDraft, stations: null } },
};

// 本文にハッシュタグを書いたとき。入力欄の中でタグだけ色が変わる
export const WithHashtags: Story = {
    args: {
        values: {
            ...initialValues,
            caption: "夕日がきれいだった！ #夕焼け\n#もりのパーティ abc#def",
        },
    },
};

// 本文が長すぎるとき
export const CaptionTooLong: Story = {
    args: {
        values: { ...initialValues, caption: "あ".repeat(81) },
        canPublish: false,
    },
};

// 4:5 に切り抜いたあと。写真を押すと切り抜き画面を開き、範囲を直せる
export const Cropped: Story = {
    args: {
        values: {
            ...initialValues,
            crop: { x: 528, y: 0, width: 864, height: 1080 },
        },
    },
};

// 元の画像が小さく (短い辺が 720px 未満)、切り抜けないとき。右下の印も出さない
export const CannotCrop: Story = {
    args: { draft: { ...sampleDraft, width: 1200, height: 675 } },
};

// 投稿しているところ
export const Publishing: Story = { args: { pendingAction: "publish" } };

// 投稿できなかったとき。入力は残る
export const PublishError: Story = {
    args: {
        values: { ...initialValues, stationId: "station-2" },
        errorMessage:
            "えらんだ駅が見つからず、投稿できませんでした。もう一度ためすか、場所を「選ばない」にして投稿してね。",
    },
};

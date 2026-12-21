import type { Meta, StoryObj } from "@storybook/react";
import { CaptionText } from "@/routes/_signed_in/moristagram/-components/caption-text";
import { withMoristagramProviders } from "./moristagram-decorator";

const meta: Meta<typeof CaptionText> = {
    title: "Moristagram/CaptionText",
    component: CaptionText,
    tags: ["autodocs"],
    decorators: [withMoristagramProviders],
    // 一覧や詳細と同じく、段落の中に置いて折り返しと改行を見る
    render: (args) => (
        <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
            <CaptionText {...args} />
        </p>
    ),
};

export default meta;

type Story = StoryObj<typeof CaptionText>;

// 文の途中と終わりのハッシュタグ
export const Default: Story = {
    args: { text: "夕焼けの駅でみんなと待ち合わせ #もりのパーティ #夕焼け" },
};

// 改行のあとの行頭のタグと、全角の ＃
export const Multiline: Story = {
    args: { text: "花火を上げた！\n#夏祭り　＃神森\n#🎆" },
};

// タグにしないもの (# だけ・語の途中の #)
export const NotTags: Story = {
    args: { text: "C# と abc#def と # だけ" },
};

// タグの無い本文
export const PlainText: Story = {
    args: { text: "海沿いに小さな灯台ができた" },
};

// 一覧と詳細の本文。ハッシュタグをタグの一覧へのリンクにする (投稿画面の入力欄では色だけ)
export const LinkedTags: Story = {
    args: {
        text: "夕焼けの駅でみんなと待ち合わせ #もりのパーティ ＃Sunset",
        linkTags: true,
    },
};

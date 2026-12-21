import type { Meta, StoryObj } from "@storybook/react";
import { FeedPost } from "@/routes/_signed_in/moristagram/-components/feed-post";
import { LikeButton } from "@/routes/_signed_in/moristagram/-components/like-button";
import {
    samplePublishedPosts,
    transparentImage,
} from "../../sample-moristagram";
import {
    StoryFeedLike,
    withMoristagramProviders,
} from "./moristagram-decorator";

const meta: Meta<typeof FeedPost> = {
    title: "Moristagram/FeedPost",
    component: FeedPost,
    tags: ["autodocs"],
    decorators: [withMoristagramProviders],
    args: {
        post: samplePublishedPosts[0],
        like: <StoryFeedLike count={12} liked />,
    },
};

export default meta;

type Story = StoryObj<typeof FeedPost>;

// 名札・写真・いいねと時刻・本文の順。いいねした投稿は、ハートを赤で塗り数を濃くする。押すと切り替わる
export const Liked: Story = {};

// まだいいねしていない投稿。ハートは線だけで、数は薄い
export const NotLiked: Story = {
    args: { like: <StoryFeedLike count={3} liked={false} /> },
};

// 誰もいいねしていない投稿。数は出さず、ハートだけにする
export const Zero: Story = {
    args: { like: <StoryFeedLike count={0} liked={false} /> },
};

// MineAuth から UUID を取れず、数だけを見せて押せないとき
export const ReadOnly: Story = {
    args: { like: <LikeButton count={5} liked={false} hideZero /> },
};

// 本文も駅も無い縦長の投稿。4:5 より縦長なら 4:5 まで切り抜く
export const Portrait: Story = {
    args: {
        post: samplePublishedPosts[1],
        like: <StoryFeedLike count={0} liked={false} />,
    },
};

// 駅名が長く、街の駅でない投稿
export const LongStationName: Story = {
    args: { post: samplePublishedPosts[2] },
};

// 本文が長いときは 2 行で切り、続きは詳細で読む
export const LongCaption: Story = {
    args: {
        post: {
            ...samplePublishedPosts[0],
            caption:
                "今日はみんなで新しい駅の開通を見に行きました。電車が来るまで駅前のベンチで待って、着いたらそのまま終点まで乗りました #開通 #もりのパーティ",
        },
    },
};

// 行の終わりに来たハッシュタグは、「#」と言葉を離さずに次の行へ送る
export const TagAtLineEnd: Story = {
    args: {
        post: {
            ...samplePublishedPosts[0],
            caption:
                "夕方のもりもと港。釣りをしていたら、空がいちばんきれいな色にな #夕焼け #もりもと",
        },
    },
};

// 1 行より長いハッシュタグは、はみ出さずに中で折り返す (本文は 2 行まで)
export const LongTag: Story = {
    args: {
        post: {
            ...samplePublishedPosts[0],
            caption:
                "夕方 #とても長いハッシュタグをつけてみたらどうなるのかを確かめるためのタグとても長いハッシュタグ",
        },
    },
};

// 撮影者の一覧の投稿。撮影者の行は今のページになるため、リンクにしない
export const AuthorNotLinked: Story = { args: { linkAuthor: false } };

// 画像が届く前。サーバーで作った blurhash の下絵が見える
export const ImageLoading: Story = {
    args: { post: { ...samplePublishedPosts[0], imageUrl: transparentImage } },
};

// mc-api で名前を引けなかった人の投稿
export const UnknownName: Story = {
    args: {
        post: {
            ...samplePublishedPosts[0],
            player: { ...samplePublishedPosts[0].player, name: null },
        },
    },
};

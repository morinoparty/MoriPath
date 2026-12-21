import { MinecraftProvider } from "@morinoparty/chlorophyll-react/components";
import type { Decorator } from "@storybook/react";
import { useState } from "react";
import type { PostLikeState } from "@/lib/moristagram/post-likes";
import { LikeButton } from "@/routes/_signed_in/moristagram/-components/like-button";
import { toggledLikeState } from "@/routes/_signed_in/moristagram/-functions/toggle-like";
import type { FeedPostItem } from "@/routes/_signed_in/moristagram/-types/feed";
import { css } from "../../../styled-system/css";
import { craftheadAvatarUrl } from "../../sample-players";

/** もりすたぐらむの画面のストーリー共通の枠。アバターは crafthead.net から引く */
export const withMoristagramProviders: Decorator = (Story) => (
    <MinecraftProvider config={{ avatarUrl: craftheadAvatarUrl }}>
        <div
            className={css({
                maxWidth: "md",
                margin: "0 auto",
                bg: "colorPalette.bg",
                color: "colorPalette.fg",
                textStyle: "body",
            })}
        >
            <Story />
        </div>
    </MinecraftProvider>
);

/** 何もしない操作。ストーリーでは状態を args で切り替える */
export const noop = () => {};

/**
 * 一覧のいいねの代わり。押すと付ける・外すを切り替える (サーバーには送らない)。
 * 本物は TanStack Query の置き場を分け合うため、ストーリーどうしで状態が混ざらないよう、ここでは使わない
 */
export const StoryFeedLike = (initial: PostLikeState) => {
    const [state, setState] = useState(initial);
    return (
        <LikeButton
            {...state}
            onToggle={() => setState(toggledLikeState)}
            hideZero
        />
    );
};

/** 一覧のストーリーで、投稿ごとに押せるいいねを置く */
export const renderStoryLike = (post: FeedPostItem) => (
    <StoryFeedLike {...post.likes} />
);

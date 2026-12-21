import { Heart } from "lucide-react";
import { sva } from "../../../../../../styled-system/css";
import { formatNumber } from "../../../../../lib/format-number";

const likeButtonStyle = sva({
    slots: ["root", "icon", "count"],
    base: {
        // ハートと数だけの控えめなボタン。面や枠は持たず、押せる範囲だけを少し広げる
        root: {
            display: "inline-flex",
            flexShrink: "0",
            alignItems: "center",
            gap: "1",
            minHeight: "8",
            paddingX: "1",
            paddingY: "1.5",
            border: "none",
            borderRadius: "item",
            bg: "transparent",
            color: "colorPalette.fg.muted",
            cursor: "pointer",
            transition: "background 0.15s",
            _hover: { bg: "colorPalette.surface.hover" },
            _focusVisible: {
                outlineWidth: "2px",
                outlineStyle: "solid",
                outlineColor: "colorPalette.focus.ring",
                outlineOffset: "1px",
            },
            // 数は見せたまま、押せないことだけを伝える
            _disabled: { cursor: "default", _hover: { bg: "transparent" } },
        },
        icon: {
            width: "5",
            height: "5",
            flexShrink: "0",
        },
        count: {
            fontSize: "13px",
            fontWeight: "medium",
            lineHeight: "1.5",
            fontVariantNumeric: "tabular-nums",
        },
    },
    variants: {
        liked: {
            // いいねした投稿は、ハートを赤のパレットで塗り、数を濃くする
            true: {
                root: { color: "colorPalette.fg" },
                icon: { color: "red.fg.accent", fill: "currentColor" },
            },
        },
    },
});

export interface LikeButtonProps {
    /** いいねの数 */
    count: number;
    /** 見ている人がいいねしたか */
    liked: boolean;
    /** 押したとき。無ければ数だけを見せて押せない (MineAuth から UUID を取れないとき) */
    onToggle?: () => void;
    /** 数が 0 のときは数を出さず、ハートだけにする (一覧)。読み上げには 0 件と伝える */
    hideZero?: boolean;
}

/** いいね。詳細では投稿した人の行に、一覧では写真のすぐ下に置く。押すたびに付ける・外すを切り替える */
export const LikeButton = ({
    count,
    liked,
    onToggle,
    hideZero = false,
}: LikeButtonProps) => {
    const style = likeButtonStyle({ liked });
    return (
        <button
            type="button"
            className={style.root}
            // 付けた・外したを、押されたままのトグルボタンとして伝える
            aria-pressed={liked}
            aria-label={`いいね ${formatNumber(count)}件`}
            disabled={!onToggle}
            onClick={onToggle}
        >
            <Heart className={style.icon} aria-hidden />
            {!(hideZero && count === 0) && (
                <span className={style.count} aria-hidden>
                    {formatNumber(count)}
                </span>
            )}
        </button>
    );
};

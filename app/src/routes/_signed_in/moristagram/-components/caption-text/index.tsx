import { css } from "../../../../../../styled-system/css";
import { splitCaption } from "../../../../../lib/moristagram/caption-tags";

// ハッシュタグは緑の本文と見分けられるよう、青にする。
// - 本文 (mori の fg) との色差は CIE ΔE2000 で 33.9。以前の umi.11 は 16.3 で、見分けにくかった
// - ページの地での APCA は Lc 76.0、白い入力欄では Lc 84.3。本文 (Lc 73.8) より弱くならないようにした
// 今の colorPalette ではなく決まった色なので、blue の参照トークンを直接混ぜる。
// 投稿画面では入力欄の文字と重ねるため、文字の幅が変わる太さは変えない
const tagStyle = css({
    color: "color-mix(in oklch, {colors.blue.fg}, {colors.blue.12} 25%)",
});

/**
 * 投稿の本文。ハッシュタグだけ色を変える (いまはタグのページが無いのでリンクにしない)。
 * 囲む要素は持たないため、本文の段落や入力欄の下敷きの中にそのまま置く
 */
export const CaptionText = ({ text }: { text: string }) =>
    splitCaption(text).map((token, index) =>
        token.type === "tag" ? (
            // oxlint-disable-next-line react/no-array-index-key -- 片には ID が無く、並びは本文で決まる
            <span key={index} className={tagStyle}>
                {token.value}
            </span>
        ) : (
            token.value
        ),
    );

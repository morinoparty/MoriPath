import { css } from "../../../../../../styled-system/css";
import { splitCaption } from "../../../../../lib/moristagram/caption-tags";

// 本文は一覧・詳細・投稿画面の入力欄で黒 (gray.12、ページの地で APCA Lc 95.2) にし、
// ハッシュタグは今のパレットの fg (緑) にする。使うパレットは mori と umi だけで、
// 本文との色差は CIE ΔE2000 で mori 31.7、umi 28.6 (APCA は Lc 73.8 と 74.0)。
// 投稿画面では入力欄の文字と重ねるため、文字の幅が変わる太さは変えない
const tagStyle = css({ color: "colorPalette.fg" });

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

import { css } from "../../../../../../styled-system/css";
import { splitCaption } from "../../../../../lib/moristagram/caption-tags";

// ハッシュタグは緑の本文と見分けられるよう、うみの青緑にする (ページの地で 4.6:1、白い入力欄で 5.2:1)。
// 今の colorPalette ではなく決まった色なので、umi の参照トークンを直接使う。
// 投稿画面では入力欄の文字と重ねるため、文字の幅が変わる太さは変えない
const tagStyle = css({ color: "umi.11" });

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

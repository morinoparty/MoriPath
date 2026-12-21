import { Link } from "@tanstack/react-router";
import { css, cx } from "../../../../../../styled-system/css";
import {
    normalizeTag,
    splitCaption,
} from "../../../../../lib/moristagram/caption-tags";

// 本文は一覧・詳細・投稿画面の入力欄で黒 (gray.12、ページの地で APCA Lc 95.2) にし、
// ハッシュタグは今のパレットの fg (緑) にする。使うパレットは mori と umi だけで、
// 本文との色差は CIE ΔE2000 で mori 31.7、umi 28.6 (APCA は Lc 73.8 と 74.0)。
// 投稿画面では入力欄の文字と重ねるため、文字の幅が変わる太さは変えない
const tagStyle = css({ color: "colorPalette.fg" });

// 一覧と詳細では、ハッシュタグを 1 つのかたまりにして「#」と言葉のあいだで折り返さない。
// white-space: nowrap では 1 行より長いタグが横にはみ出す (nowrap の中では overflow-wrap が効かない) ため、
// inline-block にして行の途中で割らずに次の行へ送り、1 行より長いときだけ中で折り返す。
// 投稿画面の入力欄の下敷きは、入力欄の文字と同じ位置で折り返す必要があるため、ここには入れない
const tagKeepTogetherStyle = css({
    display: "inline-block",
    maxWidth: "full",
    overflowWrap: "anywhere",
});

// リンクにしたハッシュタグ。色だけで見分け、下線は押せる場所を探すときにだけ出す。
// 一覧では投稿全体を覆う詳細へのリンクより上に置き、タグを押したらタグの一覧に移るようにする
const tagLinkStyle = css({
    position: "relative",
    zIndex: "1",
    textDecoration: "none",
    borderRadius: "sm",
    _hover: { textDecoration: "underline" },
    _focusVisible: {
        outlineWidth: "2px",
        outlineStyle: "solid",
        outlineColor: "colorPalette.focus.ring",
    },
});

export interface CaptionTextProps {
    /** 投稿の本文 */
    text: string;
    /**
     * ハッシュタグをタグの一覧へのリンクにするか。一覧と詳細ではリンクにし、
     * 入力中の投稿画面では入力欄の下敷きに重ねるため、色を変えるだけにする
     */
    linkTags?: boolean;
}

/**
 * 投稿の本文。ハッシュタグだけ色を変え、linkTags ならタグの一覧へのリンクにして、「#」と言葉のあいだで折り返さない。
 * 囲む要素は持たないため、本文の段落や入力欄の下敷きの中にそのまま置く
 */
export const CaptionText = ({ text, linkTags = false }: CaptionTextProps) =>
    splitCaption(text).map((token, index) => {
        if (token.type === "text") {
            return token.value;
        }
        // 保存したタグと同じ正規化で行き先を決める。タグにできないもの (まれ) は色だけ変える
        const tag = linkTags ? normalizeTag(token.value) : null;
        return tag === null ? (
            <span
                // oxlint-disable-next-line react/no-array-index-key -- 片には ID が無く、並びは本文で決まる
                key={index}
                className={cx(tagStyle, linkTags && tagKeepTogetherStyle)}
            >
                {token.value}
            </span>
        ) : (
            <Link
                // oxlint-disable-next-line react/no-array-index-key -- 片には ID が無く、並びは本文で決まる
                key={index}
                to="/moristagram/tags/$tag"
                params={{ tag }}
                className={cx(tagStyle, tagKeepTogetherStyle, tagLinkStyle)}
            >
                {token.value}
            </Link>
        );
    });

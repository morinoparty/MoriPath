/** 本文を、そのまま出す文字とハッシュタグに分けた 1 片 */
export type CaptionToken =
    | { type: "text"; value: string }
    /** 先頭の # (または ＃) を含めたハッシュタグ */
    | { type: "tag"; value: string };

/**
 * ハッシュタグ。本文や行の先頭か空白 (全角の空白・改行を含む) の直後の # / ＃ から、次の空白の手前まで。
 * # だけ (# が続くだけのものを含む) はタグにしない。
 * 古い iOS の Safari は後読みを使えないため、前の空白は 1 つ目のグループで受けて文字のほうへ戻す
 */
const TAG_PATTERN = /(^|\s)([#＃]\S*[^\s#＃]\S*)/gu;

/**
 * 本文をハッシュタグとそれ以外に分ける。並べてつなぐと元の本文に戻る。
 * いまは表示で色を変えるためだけに使い、タグのページは無い
 */
export const splitCaption = (text: string): CaptionToken[] => {
    const tokens: CaptionToken[] = [];
    const pushText = (value: string) => {
        if (value === "") {
            return;
        }
        // 文字が続くときは 1 片にまとめる
        const last = tokens.at(-1);
        if (last?.type === "text") {
            last.value += value;
        } else {
            tokens.push({ type: "text", value });
        }
    };
    let cursor = 0;
    for (const match of text.matchAll(TAG_PATTERN)) {
        const [whole, before, tag] = match;
        pushText(text.slice(cursor, match.index) + before);
        tokens.push({ type: "tag", value: tag });
        cursor = match.index + whole.length;
    }
    pushText(text.slice(cursor));
    return tokens;
};

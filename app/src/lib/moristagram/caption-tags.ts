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
 * 表示で色を変える・リンクにするのにも、保存するハッシュタグを取り出すのにも同じものを使い、
 * 強調した範囲・リンクした先・保存したものがずれないようにする (設計 7.12)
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

/** 正規化したハッシュタグの長さの上限 (コードポイントの数)。本文と同じ 80 文字にする */
export const MAX_TAG_LENGTH = 80;

/**
 * 1 つの投稿に保存するハッシュタグの数の上限。本文は 80 文字までなので、
 * 「#a」と空白で区切っても 27 個までしか入らず、実際には届かない。念のための歯止め
 */
export const MAX_TAGS_PER_POST = 30;

/**
 * ハッシュタグを、保存と URL に使う形にそろえる (設計 7.12)。タグにできなければ null。
 * NFKC で全角の英数字と ＃ を半角に、半角のカタカナを全角にし、大文字を小文字にする (日本語はそのまま)。
 * 小文字にしたあとにもう一度 NFKC をかけ、同じ値を何度通しても変わらないようにする。
 * 先頭の # はいくつあってもすべて除くので、「#夕焼け」でも「夕焼け」でも同じ値になる。
 * 空になるもの・空白を含むもの・「.」「..」・長すぎるものはタグにしない
 */
export const normalizeTag = (raw: string): string | null => {
    const tag = raw
        .normalize("NFKC")
        .toLowerCase()
        .normalize("NFKC")
        .replace(/^#+/u, "");
    // NFKC で空白の混ざる文字 (¨ など) もあるため、空白を含むものはタグにしない。
    // 「.」と「..」は URL のパスで今と上の階層の意味になり、タグの一覧に届かないためタグにしない
    if (
        tag === "" ||
        tag === "." ||
        tag === ".." ||
        /\s/u.test(tag) ||
        [...tag].length > MAX_TAG_LENGTH
    ) {
        return null;
    }
    return tag;
};

/**
 * 本文から、保存するハッシュタグを出てきた順に取り出す。
 * 正規化して同じになるものは 1 つにまとめ、タグにできないものは飛ばす
 */
export const extractCaptionTags = (caption: string | null): string[] => {
    if (caption === null) {
        return [];
    }
    const tags = new Set<string>();
    for (const token of splitCaption(caption)) {
        if (token.type !== "tag") {
            continue;
        }
        const tag = normalizeTag(token.value);
        if (tag !== null) {
            tags.add(tag);
        }
        if (tags.size >= MAX_TAGS_PER_POST) {
            break;
        }
    }
    return [...tags];
};

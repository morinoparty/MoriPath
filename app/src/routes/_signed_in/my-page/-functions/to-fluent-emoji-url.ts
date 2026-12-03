/** 生成済みの Fluent Emoji の対応表 (stamp-fluent-emoji.gen.json) の形 */
export interface FluentEmojiTable {
    /** 画像を取る microsoft/fluentui-emoji のコミット */
    commit: string;
    /** 突き合わせ用の形 (異体字セレクタを除いた hexcode を - でつなぐ) → assets/ からの画像パス */
    paths: Record<string, string>;
}

// 異体字セレクタ (絵文字表示の指定)。有無の違いだけなら同じ絵文字として扱う
const VARIATION_SELECTOR = "fe0f";

/** 字形 → 対応表のキー (例: "❤️" → "2764", "👍🏽" → "1f44d-1f3fd") */
export const toFluentEmojiKey = (emoji: string): string =>
    [...emoji]
        .map((char) => char.codePointAt(0)?.toString(16) ?? "")
        .filter((code) => code !== "" && code !== VARIATION_SELECTOR)
        .join("-");

/**
 * 絵文字の Fluent Emoji (3D) の画像 URL。対応表に無ければ undefined (画面では字形のまま出す)。
 * コミットを固定した jsDelivr の URL なので、中身が変わらず長くキャッシュできる
 */
export const toFluentEmojiUrl = (
    emoji: string,
    table: FluentEmojiTable,
): string | undefined => {
    const assetPath = table.paths[toFluentEmojiKey(emoji)];
    if (!assetPath) {
        return undefined;
    }
    // ディレクトリ名に空白や "ñ" を含むため、パスの区切りごとにエンコードする
    const encodedPath = assetPath.split("/").map(encodeURIComponent).join("/");
    return `https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@${table.commit}/assets/${encodedPath}`;
};

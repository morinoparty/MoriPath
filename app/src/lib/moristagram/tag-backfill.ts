// moristagram_post_tags を足す前に投稿されたものに、ハッシュタグの行を補う (設計 7.12)。
// scripts/backfill-moristagram-tags.ts が Node でそのまま読むため、このファイルは何も import しない

/** 補う元の、投稿済みで本文のある投稿の ID と本文を読む */
export const TAG_BACKFILL_SELECT_SQL =
    "SELECT id, caption FROM moristagram_posts WHERE status = 'posted' AND caption IS NOT NULL";

/**
 * ハッシュタグの行を足す。値は [投稿の ID, 正規化したタグ] の組の JSON 配列 1 つで渡す。
 * その時点で posted の投稿にだけ足し、posted_at は投稿の行から写す。
 * 読んだあとに消された投稿は飛ばし、すでにある行はそのままにするので、何度実行しても結果は変わらない
 */
export const TAG_BACKFILL_INSERT_SQL = `INSERT OR IGNORE INTO moristagram_post_tags (post_id, tag, posted_at)
SELECT posts.id, json_extract(pairs.value, '$[1]'), posts.posted_at
FROM json_each(?) AS pairs
JOIN moristagram_posts AS posts ON posts.id = json_extract(pairs.value, '$[0]')
WHERE posts.status = 'posted'`;

/** 補う投稿 1 件 (TAG_BACKFILL_SELECT_SQL の 1 行) */
export interface TagBackfillRow {
    id: string;
    caption: string;
}

/**
 * cf d1 query の出力から、TAG_BACKFILL_SELECT_SQL の行を取り出す。
 * 出力の形 (行の配列か、results を持つ結果の配列か) によらず、id と caption を持つ物を集める
 */
export const tagBackfillRowsOf = (output: unknown): TagBackfillRow[] => {
    const rows: TagBackfillRow[] = [];
    const visit = (value: unknown): void => {
        if (Array.isArray(value)) {
            for (const item of value) {
                visit(item);
            }
            return;
        }
        if (typeof value !== "object" || value === null) {
            return;
        }
        const record = value as Record<string, unknown>;
        if (
            typeof record.id === "string" &&
            typeof record.caption === "string"
        ) {
            rows.push({ id: record.id, caption: record.caption });
            return;
        }
        for (const child of Object.values(record)) {
            visit(child);
        }
    };
    visit(output);
    return rows;
};

/** 投稿ごとのハッシュタグを、TAG_BACKFILL_INSERT_SQL に渡す [投稿の ID, タグ] の組にする */
export const tagBackfillPairsOf = (
    rows: readonly TagBackfillRow[],
    extractTags: (caption: string) => string[],
): [string, string][] =>
    rows.flatMap((row) =>
        extractTags(row.caption).map((tag): [string, string] => [row.id, tag]),
    );

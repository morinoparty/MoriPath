// moristagram_post_tags を足す前に投稿されたものに、ハッシュタグの行を補う (設計 7.12)。
// scripts/backfill-moristagram-tags.ts が Node でそのまま読むため、このファイルは何も import しない

/** 補う元の、投稿済みで本文のある投稿の ID と本文を読む */
export const TAG_BACKFILL_SELECT_SQL =
    "SELECT id, caption FROM moristagram_posts WHERE status = 'posted' AND caption IS NOT NULL";

/**
 * ハッシュタグの行を足す。値は [投稿の ID, 正規化したタグ] の組の JSON 配列 1 つで渡す。
 * その時点で posted の投稿にだけ足し、posted_at は投稿の行から写す。
 * 読んだあとに消された投稿は飛ばし、すでにある行はそのままにするので、何度実行しても結果は変わらない。
 * CROSS JOIN で組を外側に固定し、投稿の行を主キーで引く (JOIN だと SQLite が投稿の表を外側に選び、
 * 投稿ごとに組の配列を読み直すため、件数の 2 乗の時間がかかる)
 */
export const TAG_BACKFILL_INSERT_SQL = `INSERT OR IGNORE INTO moristagram_post_tags (post_id, tag, posted_at)
SELECT posts.id, json_extract(pairs.value, '$[1]'), posts.posted_at
FROM json_each(?) AS pairs
CROSS JOIN moristagram_posts AS posts ON posts.id = json_extract(pairs.value, '$[0]')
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

/**
 * 1 回の cf d1 query --body に渡す要求の大きさの上限 (UTF-8 のバイト数)。
 * 要求はコマンドの引数 1 つで渡すため、Linux の引数 1 つの上限 (128 KiB) より十分小さくする
 */
export const TAG_BACKFILL_MAX_BODY_BYTES = 64 * 1024;

const bodyOf = (pairs: readonly [string, string][]): string =>
    JSON.stringify({
        sql: TAG_BACKFILL_INSERT_SQL,
        params: [JSON.stringify(pairs)],
    });

/**
 * [投稿の ID, タグ] の組を、cf d1 query --body に渡す要求 (JSON 文字列) に分ける。
 * 各要求は maxBytes 以下にする (組 1 つで超える場合だけは、その組だけの要求にする)。
 * 組が無ければ要求も無い
 */
export const tagBackfillBodiesOf = (
    pairs: readonly [string, string][],
    maxBytes: number = TAG_BACKFILL_MAX_BODY_BYTES,
): string[] => {
    const encoder = new TextEncoder();
    const bytesOf = (text: string) => encoder.encode(text).length;
    // 空の要求の大きさに、組ごとの大きさ (params の文字列の中で escape された組と区切りの ",") を足して数える
    const emptyBytes = bytesOf(bodyOf([]));
    const pairBytesOf = (pair: [string, string]) =>
        bytesOf(JSON.stringify(JSON.stringify(pair))) - 2;
    const bodies: string[] = [];
    let chunk: [string, string][] = [];
    let chunkBytes = emptyBytes;
    for (const pair of pairs) {
        const pairBytes = pairBytesOf(pair) + (chunk.length > 0 ? 1 : 0);
        if (chunk.length > 0 && chunkBytes + pairBytes > maxBytes) {
            bodies.push(bodyOf(chunk));
            chunk = [pair];
            chunkBytes = emptyBytes + pairBytesOf(pair);
        } else {
            chunk.push(pair);
            chunkBytes += pairBytes;
        }
    }
    if (chunk.length > 0) {
        bodies.push(bodyOf(chunk));
    }
    return bodies;
};

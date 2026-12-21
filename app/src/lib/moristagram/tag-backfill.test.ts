import { beforeEach, describe, expect, test } from "vite-plus/test";
import { extractCaptionTags } from "./caption-tags";
import {
    createTestBucket,
    createTestDatabase,
    publishTestPost,
    testPostIdOf,
} from "./d1.test-utils";
import {
    TAG_BACKFILL_INSERT_SQL,
    TAG_BACKFILL_SELECT_SQL,
    tagBackfillBodiesOf,
    tagBackfillPairsOf,
    tagBackfillRowsOf,
} from "./tag-backfill";

const POSTER = "f8b761ec-4a54-48eb-a040-c5604042bcc9";

let database: ReturnType<typeof createTestDatabase>;

/** 全投稿のハッシュタグの行 */
const allTagRows = () =>
    database.sqlite
        .prepare(
            "SELECT post_id, tag, posted_at FROM moristagram_post_tags ORDER BY post_id, tag",
        )
        .all();

/** スクリプトと同じ手順で補う。読んだあとに afterSelect で行を変えられる。要求は maxBytes ごとに分ける */
const backfill = (afterSelect?: () => void, maxBytes?: number) => {
    const output = [
        {
            results: database.sqlite.prepare(TAG_BACKFILL_SELECT_SQL).all(),
            success: true,
        },
    ];
    afterSelect?.();
    const pairs = tagBackfillPairsOf(
        tagBackfillRowsOf(output),
        extractCaptionTags,
    );
    for (const body of tagBackfillBodiesOf(pairs, maxBytes)) {
        const { sql, params } = JSON.parse(body) as {
            sql: string;
            params: string[];
        };
        database.sqlite.prepare(sql).run(...params);
    }
};

beforeEach(async () => {
    database = createTestDatabase();
    const bucket = createTestBucket();
    const posts = [
        { index: 1, postedAt: 100, caption: "#夕焼け #Sky" },
        { index: 2, postedAt: 200, caption: "it's #it's ＃ＳＫＹ" },
        { index: 3, postedAt: 300, caption: "タグなし" },
        { index: 4, postedAt: 400, caption: null },
    ];
    for (const { index, postedAt, caption } of posts) {
        await publishTestPost(database, bucket.r2, {
            id: testPostIdOf(index),
            playerUuid: POSTER,
            postedAt,
            caption,
        });
    }
});

describe("以前の投稿のハッシュタグの補完", () => {
    test("投稿したときと同じ行を作り、何度実行しても変わらない", async () => {
        const expected = allTagRows();
        expect(expected).toEqual([
            { post_id: testPostIdOf(1), tag: "sky", posted_at: 100 },
            { post_id: testPostIdOf(1), tag: "夕焼け", posted_at: 100 },
            { post_id: testPostIdOf(2), tag: "it's", posted_at: 200 },
            { post_id: testPostIdOf(2), tag: "sky", posted_at: 200 },
        ]);
        // タグの表を足す前の投稿 (行が無い) を作る
        database.sqlite.exec("DELETE FROM moristagram_post_tags");
        backfill();
        expect(allTagRows()).toEqual(expected);
        backfill();
        expect(allTagRows()).toEqual(expected);
    });

    test("読んだあとに消された投稿と、投稿済みでない行には足さない", () => {
        database.sqlite.exec("DELETE FROM moristagram_post_tags");
        backfill(() => {
            database.sqlite
                .prepare("DELETE FROM moristagram_posts WHERE id = ?")
                .run(testPostIdOf(1));
            database.sqlite
                .prepare(
                    "UPDATE moristagram_posts SET status = 'discarded' WHERE id = ?",
                )
                .run(testPostIdOf(2));
        });
        expect(allTagRows()).toEqual([]);
    });

    test("cf d1 query の出力の形によらず、id と本文の行を取り出す", () => {
        const row = { id: "a", caption: "#x" };
        expect(tagBackfillRowsOf([row])).toEqual([row]);
        expect(tagBackfillRowsOf([{ results: [row], success: true }])).toEqual([
            row,
        ]);
        expect(
            tagBackfillRowsOf({ result: [{ results: [row] }], success: true }),
        ).toEqual([row]);
        // 本文の無い行や形の違う値は飛ばす
        expect(
            tagBackfillRowsOf([{ id: "b", caption: null }, 1, null]),
        ).toEqual([]);
    });

    test("要求を小さく分けても、同じ行を作る", () => {
        const expected = allTagRows();
        database.sqlite.exec("DELETE FROM moristagram_post_tags");
        // 組 1 つずつの要求になる大きさ
        backfill(undefined, 1);
        expect(allTagRows()).toEqual(expected);
    });

    test("組を順に、上限の大きさ以下の要求に分ける", () => {
        const pairs = Array.from(
            { length: 2000 },
            (_, index): [string, string] => [
                testPostIdOf(index),
                index % 2 === 0 ? `夕焼け"\\${index}` : `it's${index}`,
            ],
        );
        const maxBytes = 4096;
        const bodies = tagBackfillBodiesOf(pairs, maxBytes);
        expect(bodies.length).toBeGreaterThan(1);
        const encoder = new TextEncoder();
        const restored = bodies.flatMap((body) => {
            expect(encoder.encode(body).length).toBeLessThanOrEqual(maxBytes);
            const { sql, params } = JSON.parse(body) as {
                sql: string;
                params: string[];
            };
            expect(sql).toBe(TAG_BACKFILL_INSERT_SQL);
            return JSON.parse(params[0]) as [string, string][];
        });
        expect(restored).toEqual(pairs);
        expect(tagBackfillBodiesOf([])).toEqual([]);
    });

    test("組の配列を外側に置き、投稿の行は主キーで引く", () => {
        const plan = (
            database.sqlite
                .prepare(`EXPLAIN QUERY PLAN ${TAG_BACKFILL_INSERT_SQL}`)
                .all("[]") as { detail: string }[]
        )
            .map(({ detail }) => detail)
            .join("\n");
        expect(plan).toMatch(/^SCAN pairs VIRTUAL TABLE/m);
        expect(plan).toMatch(
            /SEARCH posts USING INDEX sqlite_autoindex_moristagram_posts_1 \(id=\?\)/,
        );
    });
});

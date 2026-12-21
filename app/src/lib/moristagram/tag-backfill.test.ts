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

/** スクリプトと同じ手順で補う。読んだあとに consumeRows で行を変えられる */
const backfill = (afterSelect?: () => void) => {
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
    database.sqlite.prepare(TAG_BACKFILL_INSERT_SQL).run(JSON.stringify(pairs));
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
});

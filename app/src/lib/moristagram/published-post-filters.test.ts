import { beforeEach, describe, expect, test } from "vite-plus/test";
import {
    createTestBucket,
    createTestDatabase,
    publishTestPost,
    type TestPost,
    testPostIdOf,
} from "./d1.test-utils";
import {
    countPublishedPosts,
    listPublishedPosts,
    type PublishedPostCursor,
    type PublishedPostFilter,
} from "./published-post";
import { discardDraft, publishDraft } from "./settle-draft";
import { storeDraft } from "./store-draft";

// タグと撮影者の一覧 (設計 7.12)。D1 と同じ SQLite に本番と同じ migrations を当てて確かめる

const ALICE = "f8b761ec-4a54-48eb-a040-c5604042bcc9";
const BOB = "389b1a68-f647-4dd0-a421-61b6c22fdebe";
// 近くにいたが、一緒にいた人には選ばれなかった人。本人以外に知られてはいけない
const HIDDEN_NEARBY = "0ebbb0bf-f0d1-41a6-ac80-ca9b2f6df883";

let database: ReturnType<typeof createTestDatabase>;
let bucket: ReturnType<typeof createTestBucket>;

beforeEach(() => {
    database = createTestDatabase();
    bucket = createTestBucket();
});

const publish = (post: TestPost) => publishTestPost(database, bucket.r2, post);

/** 投稿の、保存したハッシュタグの行 */
const tagRowsOf = (id: string) =>
    database.sqlite
        .prepare(
            "SELECT tag, posted_at FROM moristagram_post_tags WHERE post_id = ? ORDER BY tag",
        )
        .all(id);

/** 絞り込んだ一覧を最後のページまでめくり、ページごとの ID を返す */
const readAllPages = async (filter: PublishedPostFilter, limit: number) => {
    const pages: string[][] = [];
    let cursor: PublishedPostCursor | null = null;
    do {
        const page = await listPublishedPosts(database.d1, {
            filter,
            cursor,
            limit,
        });
        pages.push(page.posts.map((post) => post.id));
        cursor = page.nextCursor;
    } while (cursor !== null);
    return pages;
};

/** 最後に送った SQL の、SQLite の実行計画 */
const lastPlan = () => {
    const { sql, values } = database.executed.at(-1) ?? {
        sql: "",
        values: [],
    };
    const plan = database.sqlite
        .prepare(`EXPLAIN QUERY PLAN ${sql}`)
        .all(...values) as { detail: string }[];
    return plan.map(({ detail }) => detail).join("\n");
};

describe("投稿したときのハッシュタグの行", () => {
    test("本文のタグを正規化して 1 つずつ、投稿と同じ時刻で保存する", async () => {
        const id = testPostIdOf(1);
        await storeDraft(database.d1, bucket.r2, {
            token: {
                sub: ALICE,
                jti: id,
                iat: 1_790_000_000,
                server: "main",
                world: "world",
                pos: { x: 0, y: 64, z: 0 },
                nearby: [],
                online: [],
            },
            meta: {
                version: 1,
                width: 1920,
                height: 1080,
                blurhash: "LhFs[cWUjUo#_NaxbLj?%OkEf5ad",
                shader: { state: "off", pack: null, profile: null },
                client: { mod: "0.1.0", minecraft: "26.3" },
            },
            image: new Uint8Array([1, 2, 3]),
        });
        const content = {
            caption: "#Morino 夕焼け＃ＭＯＲＩＮＯ ＃ＭＯＲＩＮＯ C#x\n#駅",
            station: null,
            companions: [],
            showCoordinates: false,
            crop: null,
        };
        await publishDraft(database.d1, id, content);
        const { posted_at: postedAt } = database.sqlite
            .prepare("SELECT posted_at FROM moristagram_posts WHERE id = ?")
            .get(id) as { posted_at: number };
        // 「夕焼け＃ＭＯＲＩＮＯ」は語の途中の ＃ なのでタグにしない
        expect(tagRowsOf(id)).toEqual([
            { tag: "morino", posted_at: postedAt },
            { tag: "駅", posted_at: postedAt },
        ]);

        // 2 回目の投稿は何も変えず、タグも先の 1 回のまま
        await publishDraft(database.d1, id, { ...content, caption: "#ほか" });
        expect(tagRowsOf(id).map((row) => row.tag)).toEqual(["morino", "駅"]);
    });

    test("本文の無い投稿と、投稿されなかった下書きにはタグの行が無い", async () => {
        await publish({ id: testPostIdOf(1), playerUuid: ALICE, postedAt: 1 });
        expect(tagRowsOf(testPostIdOf(1))).toEqual([]);

        // 破棄した下書きは、あとから投稿しようとしてもタグを足さない
        await publish({
            id: testPostIdOf(2),
            playerUuid: ALICE,
            postedAt: 2,
            caption: "#夕焼け",
        });
        database.sqlite.exec(
            `UPDATE moristagram_posts SET status = 'draft' WHERE id = '${testPostIdOf(2)}';
             DELETE FROM moristagram_post_tags WHERE post_id = '${testPostIdOf(2)}'`,
        );
        await discardDraft(database.d1, testPostIdOf(2));
        await publishDraft(database.d1, testPostIdOf(2), {
            caption: "#夕焼け",
            station: null,
            companions: [],
            showCoordinates: false,
            crop: null,
        });
        expect(tagRowsOf(testPostIdOf(2))).toEqual([]);
    });
});

describe("タグの一覧", () => {
    beforeEach(async () => {
        // 3 件が同じ秒に投稿されている。4 は別のタグ、5 はタグの表記ゆれ
        await publish({
            id: testPostIdOf(1),
            playerUuid: ALICE,
            postedAt: 1_800_000_100,
            caption: "#夕焼け",
        });
        await publish({
            id: testPostIdOf(2),
            playerUuid: BOB,
            postedAt: 1_800_000_200,
            caption: "海 #夕焼け #海",
        });
        await publish({
            id: testPostIdOf(3),
            playerUuid: ALICE,
            postedAt: 1_800_000_200,
            caption: "＃夕焼け",
        });
        await publish({
            id: testPostIdOf(4),
            playerUuid: ALICE,
            postedAt: 1_800_000_200,
            caption: "#海",
        });
        await publish({
            id: testPostIdOf(5),
            playerUuid: BOB,
            postedAt: 1_800_000_300,
            caption: "#夕焼け 夕焼けのタグ",
        });
    });

    test("そのタグの投稿だけを新しい順に並べ、同じ秒でもページの境目で抜けや重なりを出さない", async () => {
        const filter = { kind: "tag", tag: "夕焼け" } as const;
        expect(await readAllPages(filter, 2)).toEqual([
            [testPostIdOf(5), testPostIdOf(3)],
            [testPostIdOf(2), testPostIdOf(1)],
        ]);
        expect(await readAllPages(filter, 3)).toEqual([
            [testPostIdOf(5), testPostIdOf(3), testPostIdOf(2)],
            [testPostIdOf(1)],
        ]);
        expect(await readAllPages({ kind: "tag", tag: "海" }, 10)).toEqual([
            [testPostIdOf(4), testPostIdOf(2)],
        ]);
        expect(await readAllPages({ kind: "tag", tag: "山" }, 10)).toEqual([
            [],
        ]);
    });

    test("消した投稿はタグの一覧からも消え、数も減る", async () => {
        const filter = { kind: "tag", tag: "夕焼け" } as const;
        expect(await countPublishedPosts(database.d1, filter)).toBe(4);
        database.sqlite
            .prepare("DELETE FROM moristagram_posts WHERE id = ?")
            .run(testPostIdOf(3));
        expect(await countPublishedPosts(database.d1, filter)).toBe(3);
        expect(await readAllPages(filter, 10)).toEqual([
            [testPostIdOf(5), testPostIdOf(2), testPostIdOf(1)],
        ]);
    });

    test.each([
        ["最初のページ", null],
        ["続きのページ", { postedAt: 1_800_000_200, id: testPostIdOf(3) }],
    ])("%sは、タグの索引の順に読み、並べ替えない", async (_, cursor) => {
        await listPublishedPosts(database.d1, {
            filter: { kind: "tag", tag: "夕焼け" },
            cursor,
            limit: 2,
        });
        const plan = lastPlan();
        expect(plan).toContain("moristagram_post_tags_tag_posted_at");
        // 投稿の行は主キーで引く
        expect(plan).toMatch(
            /SEARCH posts USING INDEX sqlite_autoindex_moristagram_posts_1/,
        );
        expect(plan).not.toContain("TEMP B-TREE");
    });

    test("数は、タグの索引だけで数える", async () => {
        await countPublishedPosts(database.d1, { kind: "tag", tag: "夕焼け" });
        expect(lastPlan()).toContain(
            "USING COVERING INDEX moristagram_post_tags_tag_posted_at",
        );
    });
});

describe("撮影者の一覧", () => {
    beforeEach(async () => {
        await publish({
            id: testPostIdOf(1),
            playerUuid: ALICE,
            postedAt: 100,
        });
        await publish({ id: testPostIdOf(2), playerUuid: BOB, postedAt: 200 });
        await publish({
            id: testPostIdOf(3),
            playerUuid: ALICE,
            postedAt: 200,
        });
        await publish({
            id: testPostIdOf(4),
            playerUuid: ALICE,
            postedAt: 200,
        });
        await publish({
            id: testPostIdOf(5),
            playerUuid: ALICE,
            postedAt: 300,
        });
        // 下書きのままのもの・破棄したものは並べない
        await publish({
            id: testPostIdOf(6),
            playerUuid: ALICE,
            postedAt: 400,
        });
        database.sqlite
            .prepare(
                "UPDATE moristagram_posts SET status = 'draft' WHERE id = ?",
            )
            .run(testPostIdOf(6));
    });

    test("その人の投稿済みのものだけを新しい順に並べる", async () => {
        const filter = { kind: "player", playerUuid: ALICE } as const;
        expect(await readAllPages(filter, 2)).toEqual([
            [testPostIdOf(5), testPostIdOf(4)],
            [testPostIdOf(3), testPostIdOf(1)],
        ]);
        expect(
            await readAllPages({ kind: "player", playerUuid: BOB }, 2),
        ).toEqual([[testPostIdOf(2)]]);
        expect(
            await readAllPages(
                { kind: "player", playerUuid: HIDDEN_NEARBY },
                2,
            ),
        ).toEqual([[]]);
        expect(await countPublishedPosts(database.d1, filter)).toBe(4);
        expect(
            await countPublishedPosts(database.d1, {
                kind: "player",
                playerUuid: BOB,
            }),
        ).toBe(1);
    });

    test.each([
        ["最初のページ", null],
        ["続きのページ", { postedAt: 200, id: testPostIdOf(4) }],
    ])("%sは撮影者の索引で読み、数も索引だけで数える", async (_, cursor) => {
        await listPublishedPosts(database.d1, {
            filter: { kind: "player", playerUuid: ALICE },
            cursor,
            limit: 2,
        });
        // 全員の投稿の索引 (status, posted_at, id) ではなく、その人の投稿だけを読む
        expect(lastPlan()).toMatch(
            /USING INDEX moristagram_posts_player_posted_at \(player_uuid=\? AND status=\?/,
        );
        await countPublishedPosts(database.d1, {
            kind: "player",
            playerUuid: ALICE,
        });
        expect(lastPlan()).toContain(
            "USING COVERING INDEX moristagram_posts_player_posted_at",
        );
    });
});

describe("本人以外に返す値", () => {
    test("タグと撮影者の一覧の投稿は、全員の一覧と同じ項目だけを持ち、名前はページの人だけを引く", async () => {
        await publish({
            id: testPostIdOf(1),
            playerUuid: ALICE,
            postedAt: 100,
            caption: "#夕焼け",
            nearby: [HIDDEN_NEARBY],
            world: "secret_world_name",
            x: 7_654_321,
            z: -8_765_432,
            station: {
                id: "secret-station-id",
                name: "もりもと駅",
                townSlug: "morimoto",
            },
        });
        const looked: string[][] = [];
        const lookupNames = async (uuids: string[]) => {
            looked.push(uuids);
            return new Map([[ALICE, "alice"]]);
        };
        const everyone = await listPublishedPosts(database.d1, {
            cursor: null,
            limit: 10,
            lookupNames,
        });
        for (const filter of [
            { kind: "tag", tag: "夕焼け" },
            { kind: "player", playerUuid: ALICE },
        ] as const) {
            const page = await listPublishedPosts(database.d1, {
                filter,
                cursor: null,
                limit: 10,
                lookupNames,
            });
            expect(page).toEqual(everyone);
            const json = JSON.stringify(page);
            for (const secret of [
                HIDDEN_NEARBY,
                "secret_world_name",
                "7654321",
                "-8765432",
                "secret-station-id",
            ]) {
                expect(json).not.toContain(secret);
            }
        }
        expect(looked).toEqual([[ALICE], [ALICE], [ALICE]]);
    });
});

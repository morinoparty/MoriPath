import { beforeEach, describe, expect, test } from "vite-plus/test";
import {
    createTestBucket,
    createTestDatabase,
    publishTestPost,
    type TestPost,
    testPostIdOf,
} from "./d1.test-utils";
import {
    findRelatedPosts,
    pickRelatedRows,
    RELATED_POST_LIMIT,
    seededRandom,
    shuffled,
} from "./related-posts";
import { storeDraft } from "./store-draft";

// 並べ替えずに、選んだ順のまま返す random (Fisher–Yates で毎回自分と入れ替える)
const keepOrder = () => 0.999_999;

describe("候補の組から選ぶ", () => {
    test("前の組から順に、今の投稿を除き、重なりを 1 回にして limit 件まで取る", () => {
        const rows = (...ids: string[]) => ids.map((id) => ({ id }));
        const picked = pickRelatedRows(
            [
                rows("a", "current", "b"),
                rows("b", "c"),
                rows(),
                rows("a", "d", "e"),
            ],
            { excludeId: "current", limit: 4 },
        );
        expect(picked.map(({ id }) => id)).toEqual(["a", "b", "c", "d"]);
    });

    test("候補が足りなければ、あるだけを返す", () => {
        expect(
            pickRelatedRows([[{ id: "current" }], [{ id: "a" }]], {
                excludeId: "current",
                limit: 15,
            }),
        ).toEqual([{ id: "a" }]);
    });
});

describe("並べ替え", () => {
    test("同じ乱数なら同じ並びになり、要素は増えも減りもしない", () => {
        const items = Array.from({ length: 15 }, (_, index) => index);
        // 決まった種から作る乱数 (線形合同法)
        const seeded = (seed: number) => {
            let state = seed;
            return () => {
                state = (state * 1_103_515_245 + 12_345) % 2 ** 31;
                return state / 2 ** 31;
            };
        };
        const first = shuffled(items, seeded(42));
        expect(shuffled(items, seeded(42))).toEqual(first);
        expect(first).not.toEqual(items);
        expect([...first].sort((a, b) => a - b)).toEqual(items);
        // 元の配列は変えない
        expect(items[0]).toBe(0);
    });

    test("文字列から決まる乱数は、同じ文字列なら同じ列になり、0 以上 1 未満に収まる", () => {
        const first = seededRandom("post-a");
        const again = seededRandom("post-a");
        const other = seededRandom("post-b");
        const values = Array.from({ length: 100 }, () => first());
        expect(Array.from({ length: 100 }, () => again())).toEqual(values);
        expect(Array.from({ length: 100 }, () => other())).not.toEqual(values);
        for (const value of values) {
            expect(value).toBeGreaterThanOrEqual(0);
            expect(value).toBeLessThan(1);
        }
    });
});

// 撮影場所の値は、どれも本人以外に返してはいけない
const WORLD = "secret_world_name";
const STATION = {
    id: "secret-station-1",
    name: "もりもと駅",
    townSlug: "morimoto",
};
const OTHER_STATION = {
    id: "secret-station-2",
    name: "もりもと港駅",
    townSlug: "morimoto",
};
const HIDDEN_NEARBY = "0c0ffee0-1111-4222-8333-444455556666";
// 座標は、ほかの数と重ならないよう大きくずらしておく
const X = 7_654_000;
const Z = -8_765_000;

const POSTER = "f8b761ec-4a54-48eb-a040-c5604042bcc9";
const playerOf = (index: number) =>
    `00000000-0000-4000-9000-${String(index).padStart(12, "0")}`;

// 今の投稿 C を中心に、どの段で選ばれるかが分かるように置いた投稿
const C = testPostIdOf(1);
const SAME_POSTER = testPostIdOf(2);
const SAME_STATION = testPostIdOf(3);
const SAME_TOWN = testPostIdOf(4);
const NEAR_141 = testPostIdOf(5);
const NEAR_250 = testPostIdOf(6);
const FAR_300 = testPostIdOf(7);
const NEAR_BUT_HIDDEN = testPostIdOf(8);
const OTHER_WORLD = testPostIdOf(9);
const OTHER_SERVER = testPostIdOf(10);
// 座標を載せていない投稿 (同じ場所で撮っている) と、載せている投稿 (同じ場所)
const HIDDEN_CURRENT = testPostIdOf(11);
const SHOWN_CURRENT = testPostIdOf(12);

const posts: TestPost[] = [
    {
        id: C,
        playerUuid: POSTER,
        postedAt: 200,
        world: WORLD,
        x: X,
        z: Z,
        station: STATION,
        showCoordinates: true,
        nearby: [HIDDEN_NEARBY],
    },
    { id: SAME_POSTER, playerUuid: POSTER, postedAt: 100 },
    {
        id: SAME_STATION,
        playerUuid: playerOf(1),
        postedAt: 90,
        // 同じ駅は同じ街でもあるが、1 回だけ数える
        station: STATION,
    },
    {
        id: SAME_TOWN,
        playerUuid: playerOf(2),
        postedAt: 80,
        station: OTHER_STATION,
    },
    {
        id: NEAR_141,
        playerUuid: playerOf(3),
        postedAt: 75,
        world: WORLD,
        x: X + 100,
        z: Z + 100,
        showCoordinates: true,
    },
    {
        id: NEAR_250,
        playerUuid: playerOf(4),
        postedAt: 76,
        world: WORLD,
        x: X + 250,
        z: Z,
        showCoordinates: true,
    },
    {
        id: FAR_300,
        playerUuid: playerOf(5),
        postedAt: 70,
        world: WORLD,
        x: X,
        z: Z - 300,
        showCoordinates: true,
    },
    {
        id: NEAR_BUT_HIDDEN,
        playerUuid: playerOf(6),
        postedAt: 60,
        world: WORLD,
        x: X + 10,
        z: Z + 10,
        showCoordinates: false,
    },
    {
        id: OTHER_WORLD,
        playerUuid: playerOf(7),
        postedAt: 50,
        world: `${WORLD}_nether`,
        x: X,
        z: Z,
        showCoordinates: true,
    },
    {
        id: OTHER_SERVER,
        playerUuid: playerOf(8),
        postedAt: 40,
        server: "res",
        world: WORLD,
        x: X,
        z: Z,
        showCoordinates: true,
    },
    {
        id: HIDDEN_CURRENT,
        playerUuid: playerOf(9),
        postedAt: 30,
        world: WORLD,
        x: X + 1,
        z: Z + 1,
        showCoordinates: false,
    },
    {
        id: SHOWN_CURRENT,
        playerUuid: playerOf(10),
        postedAt: 29,
        world: WORLD,
        x: X + 1,
        z: Z + 1,
        showCoordinates: true,
    },
];

let database: ReturnType<typeof createTestDatabase>;
let bucket: ReturnType<typeof createTestBucket>;

beforeEach(async () => {
    database = createTestDatabase();
    bucket = createTestBucket();
    for (const post of posts) {
        await publishTestPost(database, bucket.r2, post);
    }
});

const relatedIds = async (id: string, limit: number) =>
    (await findRelatedPosts(database.d1, id, { limit, random: keepOrder })).map(
        (post) => post.id,
    );

describe("ほかの写真の選び方", () => {
    test("同じ撮影者・同じ駅・同じ街・近い順・新しい順に足し、重なりは 1 回にする", async () => {
        expect(await relatedIds(C, 7)).toEqual([
            SAME_POSTER,
            SAME_STATION,
            SAME_TOWN,
            // 近くの投稿は近い順。座標を載せた、同じサーバーとワールドの 256 ブロック以内だけ
            SHOWN_CURRENT,
            NEAR_141,
            NEAR_250,
            // 足りない分は全員の新しい順 (近くで選んだものは除く)
            FAR_300,
        ]);
    });

    test("近くの投稿には、座標を載せていない・ほかのワールド・ほかのサーバー・256 ブロックより遠い投稿を入れない", async () => {
        // 近くの段を使い切るまで読み、全員の新しい順に入る前で止める
        const ids = await relatedIds(C, 6);
        for (const id of [
            NEAR_BUT_HIDDEN,
            OTHER_WORLD,
            OTHER_SERVER,
            FAR_300,
        ]) {
            expect(ids).not.toContain(id);
        }
    });

    test("今の投稿が座標を載せていなければ、近くの段を飛ばし、撮影場所を並びから推し量らせない", async () => {
        // 同じ場所で撮った 2 つの投稿で、座標を載せたほうだけが近くの投稿を先に並べる
        expect(await relatedIds(SHOWN_CURRENT, 3)).toEqual([
            C,
            NEAR_141,
            NEAR_250,
        ]);
        expect(await relatedIds(HIDDEN_CURRENT, 3)).toEqual([
            C,
            SAME_POSTER,
            SAME_STATION,
        ]);
    });

    test("足りなければ全員の新しい投稿で 15 枚まで埋め、今の投稿と下書きは入れない", async () => {
        const draft = testPostIdOf(99);
        await storeDraft(database.d1, bucket.r2, {
            token: {
                sub: POSTER,
                jti: draft,
                iat: 1_790_000_000,
                server: "main",
                world: WORLD,
                pos: { x: X, y: 64, z: Z },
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
            image: new Uint8Array([9]),
        });
        for (let index = 20; index < 40; index += 1) {
            await publishTestPost(database, bucket.r2, {
                id: testPostIdOf(index),
                playerUuid: playerOf(index),
                postedAt: index,
            });
        }
        const related = await findRelatedPosts(database.d1, C);
        const ids = related.map((post) => post.id);
        expect(ids).toHaveLength(RELATED_POST_LIMIT);
        expect(new Set(ids).size).toBe(RELATED_POST_LIMIT);
        expect(ids).not.toContain(C);
        expect(ids).not.toContain(draft);
    });

    test("並びは今の投稿で決まり、何度読んでも同じになる (選ぶ投稿は変えない)", async () => {
        const first = (await findRelatedPosts(database.d1, C)).map(
            (post) => post.id,
        );
        const again = (await findRelatedPosts(database.d1, C)).map(
            (post) => post.id,
        );
        expect(again).toEqual(first);
        expect([...first].sort()).toEqual(
            [...(await relatedIds(C, RELATED_POST_LIMIT))].sort(),
        );
    });

    test("ほかに投稿が無ければ空にする。投稿済みでない投稿も空にする", async () => {
        const lonely = createTestDatabase();
        await publishTestPost(lonely, bucket.r2, {
            id: C,
            playerUuid: POSTER,
            postedAt: 1,
        });
        expect(await findRelatedPosts(lonely.d1, C)).toEqual([]);
        expect(await findRelatedPosts(database.d1, testPostIdOf(98))).toEqual(
            [],
        );
    });
});

describe("ほかの写真で返す値", () => {
    test("画像を並べるのに要る値だけを返し、駅 ID・ワールド・座標・近くにいた人は返さない", async () => {
        database.sqlite
            .prepare(
                "UPDATE moristagram_posts SET crop_x = 0, crop_y = 0, crop_width = 864, crop_height = 1080 WHERE id = ?",
            )
            .run(SAME_POSTER);
        const related = await findRelatedPosts(database.d1, C, {
            random: keepOrder,
        });
        for (const post of related) {
            expect(Object.keys(post).sort()).toEqual(
                [
                    "id",
                    "imageUrl",
                    "width",
                    "height",
                    "placeholderUrl",
                    "crop",
                ].sort(),
            );
        }
        expect(related[0]).toEqual({
            id: SAME_POSTER,
            imageUrl: `/api/moristagram/images/${SAME_POSTER}`,
            width: 1920,
            height: 1080,
            placeholderUrl: expect.stringMatching(/^data:image\/bmp;base64,/),
            crop: { x: 0, y: 0, width: 864, height: 1080 },
        });
        const response = JSON.stringify(related);
        for (const secret of [
            WORLD,
            STATION.id,
            OTHER_STATION.id,
            STATION.townSlug,
            HIDDEN_NEARBY,
            POSTER,
            String(X),
            String(Z),
        ]) {
            expect(response).not.toContain(secret);
        }
    });
});

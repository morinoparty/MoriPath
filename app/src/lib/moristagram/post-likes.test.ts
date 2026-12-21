import { beforeEach, describe, expect, test } from "vite-plus/test";
import {
    createTestBucket,
    createTestDatabase,
    publishTestPost,
    testPostIdOf,
} from "./d1.test-utils";
import {
    readPostLikes,
    readPostLikesOf,
    setPostLike,
    withPostLikes,
} from "./post-likes";
import { listPublishedPosts } from "./published-post";
import { discardDraft } from "./settle-draft";
import { storeDraft } from "./store-draft";

const POSTER = "f8b761ec-4a54-48eb-a040-c5604042bcc9";
const ALICE = "389b1a68-f647-4dd0-a421-61b6c22fdebe";
const BOB = "0ebbb0bf-f0d1-41a6-ac80-ca9b2f6df883";
const POST = testPostIdOf(1);

let database: ReturnType<typeof createTestDatabase>;
let bucket: ReturnType<typeof createTestBucket>;

beforeEach(async () => {
    database = createTestDatabase();
    bucket = createTestBucket();
    await publishTestPost(database, bucket.r2, {
        id: POST,
        playerUuid: POSTER,
        postedAt: 1_800_000_000,
    });
});

/** いいねの行の数 (誰のものかは問わない) */
const likeRows = () =>
    (
        database.sqlite
            .prepare("SELECT COUNT(*) AS count FROM moristagram_post_likes")
            .get() as { count: number }
    ).count;

describe("いいねを付ける・外す", () => {
    test("付けると数が増え、外すと戻る。押した人にだけ、いいねしたかを返す", async () => {
        expect(
            await setPostLike(database.d1, {
                postId: POST,
                playerUuid: ALICE,
                liked: true,
            }),
        ).toEqual({ count: 1, liked: true });
        expect(
            await setPostLike(database.d1, {
                postId: POST,
                playerUuid: BOB,
                liked: true,
            }),
        ).toEqual({ count: 2, liked: true });
        // ほかの人から見ると、数だけが見える
        expect(await readPostLikes(database.d1, POST, POSTER)).toEqual({
            count: 2,
            liked: false,
        });
        expect(
            await setPostLike(database.d1, {
                postId: POST,
                playerUuid: ALICE,
                liked: false,
            }),
        ).toEqual({ count: 1, liked: false });
        expect(await readPostLikes(database.d1, POST, BOB)).toEqual({
            count: 1,
            liked: true,
        });
    });

    test("同じ状態を何度送っても、1 人のいいねは 1 つのまま変わらない", async () => {
        for (let attempt = 0; attempt < 3; attempt += 1) {
            expect(
                await setPostLike(database.d1, {
                    postId: POST,
                    playerUuid: ALICE,
                    liked: true,
                }),
            ).toEqual({ count: 1, liked: true });
        }
        expect(likeRows()).toBe(1);
        for (let attempt = 0; attempt < 3; attempt += 1) {
            expect(
                await setPostLike(database.d1, {
                    postId: POST,
                    playerUuid: ALICE,
                    liked: false,
                }),
            ).toEqual({ count: 0, liked: false });
        }
        expect(likeRows()).toBe(0);
    });

    test("撮影者も自分の投稿にいいねできる", async () => {
        expect(
            await setPostLike(database.d1, {
                postId: POST,
                playerUuid: POSTER,
                liked: true,
            }),
        ).toEqual({ count: 1, liked: true });
    });

    test("無い・下書き・破棄した投稿には付けられず、どれも同じ null を返す", async () => {
        const draft = testPostIdOf(2);
        const discarded = testPostIdOf(3);
        for (const id of [draft, discarded]) {
            await storeDraft(database.d1, bucket.r2, {
                token: {
                    sub: POSTER,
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
                image: new Uint8Array([1]),
            });
        }
        await discardDraft(database.d1, discarded);
        for (const id of [draft, discarded, testPostIdOf(4)]) {
            for (const liked of [true, false]) {
                expect(
                    await setPostLike(database.d1, {
                        postId: id,
                        playerUuid: ALICE,
                        liked,
                    }),
                ).toBeNull();
            }
        }
        expect(likeRows()).toBe(0);
    });

    test("UUID を取れない人は、いいねしていないものとして数だけを読む", async () => {
        await setPostLike(database.d1, {
            postId: POST,
            playerUuid: ALICE,
            liked: true,
        });
        expect(await readPostLikes(database.d1, POST, null)).toEqual({
            count: 1,
            liked: false,
        });
    });
});

describe("一覧の 1 ページ分のいいねをまとめて読む", () => {
    const SECOND = testPostIdOf(2);
    const THIRD = testPostIdOf(3);

    beforeEach(async () => {
        for (const [index, id] of [SECOND, THIRD].entries()) {
            await publishTestPost(database, bucket.r2, {
                id,
                playerUuid: POSTER,
                postedAt: 1_800_000_100 + index,
            });
        }
        // POST: ALICE と BOB、SECOND: BOB だけ、THIRD: だれも
        for (const [postId, playerUuid] of [
            [POST, ALICE],
            [POST, BOB],
            [SECOND, BOB],
        ] as const) {
            await setPostLike(database.d1, { postId, playerUuid, liked: true });
        }
    });

    /** 最後に送った SQL の、SQLite の実行計画 */
    const lastPlan = () => {
        const { sql, values } = database.executed.at(-1) ?? {
            sql: "",
            values: [],
        };
        return (
            database.sqlite
                .prepare(`EXPLAIN QUERY PLAN ${sql}`)
                .all(...values) as { detail: string }[]
        )
            .map(({ detail }) => detail)
            .join("\n");
    };

    test("投稿ごとの数と、見ている人がいいねしたかを返す。いいねの無い投稿は 0", async () => {
        const likes = await readPostLikesOf(
            database.d1,
            [THIRD, SECOND, POST],
            ALICE,
        );
        expect(Object.fromEntries(likes)).toEqual({
            [POST]: { count: 2, liked: true },
            [SECOND]: { count: 1, liked: false },
            [THIRD]: { count: 0, liked: false },
        });
    });

    test("いいねしたかは見ている人ごとに変わり、ほかの人のいいねは数にだけ入る", async () => {
        const ofBob = await readPostLikesOf(database.d1, [POST, SECOND], BOB);
        expect(Object.fromEntries(ofBob)).toEqual({
            [POST]: { count: 2, liked: true },
            [SECOND]: { count: 1, liked: true },
        });
        const ofPoster = await readPostLikesOf(
            database.d1,
            [POST, SECOND],
            POSTER,
        );
        expect(Object.fromEntries(ofPoster)).toEqual({
            [POST]: { count: 2, liked: false },
            [SECOND]: { count: 1, liked: false },
        });
        // UUID を取れない人は、だれのいいねとも一致しない
        const ofUnknown = await readPostLikesOf(
            database.d1,
            [POST, SECOND],
            null,
        );
        expect(Object.fromEntries(ofUnknown)).toEqual({
            [POST]: { count: 2, liked: false },
            [SECOND]: { count: 1, liked: false },
        });
    });

    test("ページの投稿を 1 つの SQL で、主キーの索引だけを使って読む", async () => {
        const before = database.executed.length;
        await readPostLikesOf(database.d1, [POST, SECOND, THIRD], ALICE);
        expect(database.executed.length - before).toBe(1);
        expect(lastPlan()).toMatch(
            /SEARCH moristagram_post_likes USING COVERING INDEX sqlite_autoindex_moristagram_post_likes_1 \(post_id=\?\)/,
        );
    });

    test("投稿が無いページでは問い合わせない", async () => {
        const before = database.executed.length;
        expect((await readPostLikesOf(database.d1, [], ALICE)).size).toBe(0);
        expect(database.executed.length).toBe(before);
    });

    test("一覧のページに、投稿ごとのいいねと、押せるかを添える", async () => {
        const page = await listPublishedPosts(database.d1, {
            cursor: null,
            limit: 12,
        });
        const withLikes = await withPostLikes(database.d1, page, ALICE);
        expect(withLikes.posts.map(({ id, likes }) => ({ id, likes }))).toEqual(
            [
                { id: THIRD, likes: { count: 0, liked: false } },
                { id: SECOND, likes: { count: 1, liked: false } },
                { id: POST, likes: { count: 2, liked: true } },
            ],
        );
        expect(withLikes.canLike).toBe(true);
        expect(withLikes.nextCursor).toBeNull();
        // UUID を取れないときは、数だけを見せて押させない
        expect((await withPostLikes(database.d1, page, null)).canLike).toBe(
            false,
        );
    });
});

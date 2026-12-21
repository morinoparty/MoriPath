import { beforeEach, describe, expect, test } from "vite-plus/test";
import {
    createTestBucket,
    createTestDatabase,
    publishTestPost,
    testPostIdOf,
} from "./d1.test-utils";
import { readPostLikes, setPostLike } from "./post-likes";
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

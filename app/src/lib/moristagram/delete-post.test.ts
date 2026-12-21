import { beforeEach, describe, expect, test } from "vite-plus/test";
import {
    createTestBucket,
    createTestDatabase,
    testPostIdOf,
} from "./d1.test-utils";
import { deleteOwnPost } from "./delete-post";
import { setPostLike } from "./post-likes";
import { imageKeyOf } from "./post-row";
import { publishDraft } from "./settle-draft";
import { storeDraft } from "./store-draft";

const POSTER = "f8b761ec-4a54-48eb-a040-c5604042bcc9";
const OTHER = "389b1a68-f647-4dd0-a421-61b6c22fdebe";
const FRIEND = "0ebbb0bf-f0d1-41a6-ac80-ca9b2f6df883";
const POST = testPostIdOf(1);

let database: ReturnType<typeof createTestDatabase>;
let bucket: ReturnType<typeof createTestBucket>;

/** 表ごとの、その投稿の行の数 */
const rowsOf = (id: string) => {
    const count = (sql: string) =>
        (database.sqlite.prepare(sql).get(id) as { count: number }).count;
    return {
        posts: count(
            "SELECT COUNT(*) AS count FROM moristagram_posts WHERE id = ?",
        ),
        players: count(
            "SELECT COUNT(*) AS count FROM moristagram_post_players WHERE post_id = ?",
        ),
        likes: count(
            "SELECT COUNT(*) AS count FROM moristagram_post_likes WHERE post_id = ?",
        ),
        tags: count(
            "SELECT COUNT(*) AS count FROM moristagram_post_tags WHERE post_id = ?",
        ),
    };
};

beforeEach(async () => {
    database = createTestDatabase();
    bucket = createTestBucket();
    // 一緒にいた人を選び、いいねも付いた投稿
    await storeDraft(database.d1, bucket.r2, {
        token: {
            sub: POSTER,
            jti: POST,
            iat: 1_790_000_000,
            server: "main",
            world: "world",
            pos: { x: 0, y: 64, z: 0 },
            nearby: [FRIEND],
            online: [FRIEND],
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
    await publishDraft(database.d1, POST, {
        caption: "夕日 #夕焼け #Sky",
        station: null,
        companions: [FRIEND],
        showCoordinates: true,
        crop: null,
    });
    await setPostLike(database.d1, {
        postId: POST,
        playerUuid: OTHER,
        liked: true,
    });
});

describe("撮影者の削除", () => {
    test("画像を消してから行を消し、一緒にいた人・いいね・ハッシュタグも一緒に消える", async () => {
        expect(rowsOf(POST)).toEqual({
            posts: 1,
            players: 1,
            likes: 1,
            tags: 2,
        });
        // 画像を消した時点では、まだ行が残っている (途中で止まってもやり直せる)
        let rowsWhenImageDeleted: ReturnType<typeof rowsOf> | null = null;
        const r2 = {
            delete: async (key: string) => {
                rowsWhenImageDeleted = rowsOf(POST);
                await bucket.r2.delete(key);
            },
        } as unknown as R2Bucket;

        expect(
            await deleteOwnPost(database.d1, r2, {
                id: POST,
                playerUuid: POSTER,
            }),
        ).toBe(true);
        expect(rowsWhenImageDeleted).toEqual({
            posts: 1,
            players: 1,
            likes: 1,
            tags: 2,
        });
        expect(bucket.deleted).toEqual([imageKeyOf(POST)]);
        expect(bucket.objects.has(imageKeyOf(POST))).toBe(false);
        expect(rowsOf(POST)).toEqual({
            posts: 0,
            players: 0,
            likes: 0,
            tags: 0,
        });
    });

    test("画像を消せなければ、行は残り、あとでもう一度消せる", async () => {
        const failing = {
            delete: async () => {
                throw new Error("R2 に届きません");
            },
        } as unknown as R2Bucket;
        await expect(
            deleteOwnPost(database.d1, failing, {
                id: POST,
                playerUuid: POSTER,
            }),
        ).rejects.toThrow();
        expect(rowsOf(POST)).toEqual({
            posts: 1,
            players: 1,
            likes: 1,
            tags: 2,
        });

        expect(
            await deleteOwnPost(database.d1, bucket.r2, {
                id: POST,
                playerUuid: POSTER,
            }),
        ).toBe(true);
        expect(rowsOf(POST)).toEqual({
            posts: 0,
            players: 0,
            likes: 0,
            tags: 0,
        });
    });

    test("別のプレイヤーは消せず、無い投稿と同じ結果になり、何も消えない", async () => {
        const byOther = await deleteOwnPost(database.d1, bucket.r2, {
            id: POST,
            playerUuid: OTHER,
        });
        const missing = await deleteOwnPost(database.d1, bucket.r2, {
            id: testPostIdOf(9),
            playerUuid: POSTER,
        });
        expect(byOther).toBe(false);
        expect(byOther).toEqual(missing);
        expect(bucket.deleted).toEqual([]);
        expect(rowsOf(POST)).toEqual({
            posts: 1,
            players: 1,
            likes: 1,
            tags: 2,
        });
    });

    test("投稿していない下書きは、撮影者でも消さない (下書きは破棄と定期処理で消す)", async () => {
        const draft = testPostIdOf(2);
        await storeDraft(database.d1, bucket.r2, {
            token: {
                sub: POSTER,
                jti: draft,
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
            image: new Uint8Array([4]),
        });
        expect(
            await deleteOwnPost(database.d1, bucket.r2, {
                id: draft,
                playerUuid: POSTER,
            }),
        ).toBe(false);
        expect(bucket.objects.has(imageKeyOf(draft))).toBe(true);
        expect(rowsOf(draft).posts).toBe(1);
    });

    test("2 回押されても、2 回目は何も消さずに false を返す", async () => {
        await deleteOwnPost(database.d1, bucket.r2, {
            id: POST,
            playerUuid: POSTER,
        });
        expect(
            await deleteOwnPost(database.d1, bucket.r2, {
                id: POST,
                playerUuid: POSTER,
            }),
        ).toBe(false);
        expect(bucket.deleted).toEqual([imageKeyOf(POST)]);
    });
});

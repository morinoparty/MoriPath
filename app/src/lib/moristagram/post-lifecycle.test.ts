import { readdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { beforeEach, describe, expect, test, vi } from "vite-plus/test";
import { deleteExpiredDrafts } from "./delete-expired-drafts";
import { findPost } from "./post-row";
import { discardDraft, publishDraft } from "./settle-draft";
import { type NewDraft, resolveRetry, storeDraft } from "./store-draft";

// 本番と同じ順に、すべての migrations を当てる
const migrationsDir = new URL("../../../migrations/", import.meta.url);
const schema = readdirSync(migrationsDir)
    .filter((name) => name.endsWith(".sql"))
    .sort()
    .map((name) => readFileSync(new URL(name, migrationsDir), "utf8"))
    .join("\n");

type Row = Record<string, unknown>;

// D1 と同じ SQLite で SQL を確かめるための、使うメソッドだけの D1
const createDatabase = () => {
    const sqlite = new DatabaseSync(":memory:");
    sqlite.exec(schema);
    const prepare = (sql: string, values: (string | number | null)[] = []) => {
        const execute = () => {
            const results = sqlite.prepare(sql).all(...values) as Row[];
            const { changes } = sqlite
                .prepare("SELECT changes() AS changes")
                .get() as { changes: number };
            return { results, meta: { changes } };
        };
        return {
            bind: (...bound: (string | number | null)[]) => prepare(sql, bound),
            run: async () => execute(),
            all: async () => execute(),
            first: async () => execute().results[0] ?? null,
            execute,
        };
    };
    const d1 = {
        prepare: (sql: string) => prepare(sql),
        batch: async (statements: ReturnType<typeof prepare>[]) =>
            statements.map((statement) => statement.execute()),
    };
    return { d1: d1 as unknown as D1Database, sqlite };
};

const createBucket = () => {
    const objects = new Map<string, Uint8Array>();
    const bucket = {
        put: vi.fn(async (key: string, value: Uint8Array) => {
            objects.set(key, value);
        }),
        delete: async (keys: string[]) => {
            for (const key of keys) {
                objects.delete(key);
            }
        },
    };
    return { r2: bucket as unknown as R2Bucket, put: bucket.put, objects };
};

const ID = "0b8f6f0e-6f3c-4b57-9d51-1f5b4c1c9a10";
const FRIEND = "389b1a68-f647-4dd0-a421-61b6c22fdebe";
// 同じサーバーにはいたが、近くにはいなかった人
const SAME_SERVER = "0c0ffee0-1111-4222-8333-444455556666";

const draftOf = (image: number[], id = ID): NewDraft => ({
    token: {
        sub: "f8b761ec-4a54-48eb-a040-c5604042bcc9",
        jti: id,
        iat: 1_790_000_000,
        server: "main",
        world: "world",
        pos: { x: 120, y: 64, z: -35 },
        nearby: [FRIEND],
        online: [SAME_SERVER, FRIEND],
    },
    meta: {
        version: 1,
        width: 64,
        height: 36,
        blurhash: "LhFs[cWUjUo#_NaxbLj?%OkEf5ad",
        shader: { state: "off", pack: null, profile: null },
        client: { mod: "0.1.0", minecraft: "26.3" },
    },
    image: new Uint8Array(image),
});

const content = {
    caption: "きれい",
    station: { id: "station-1", name: "もりもと", townSlug: "morimoto" },
    companions: [FRIEND, FRIEND],
    showCoordinates: true,
    crop: null,
};

let database: ReturnType<typeof createDatabase>;
let bucket: ReturnType<typeof createBucket>;

beforeEach(() => {
    database = createDatabase();
    bucket = createBucket();
});

const store = (draft: NewDraft) => storeDraft(database.d1, bucket.r2, draft);
const statusOf = async (id = ID) =>
    (await findPost(database.d1, id))?.status ?? null;
const playersOf = () =>
    database.sqlite
        .prepare("SELECT player_uuid FROM moristagram_post_players")
        .all();

describe("下書きの保存", () => {
    test("同じサーバーにいた人を、近くにいた人と合わせて保存する", async () => {
        const draft = draftOf([1]);
        // moripa-utils が nearby を入れ忘れても、候補から落とさない
        await store({
            ...draft,
            token: { ...draft.token, online: [SAME_SERVER] },
        });
        const row = await findPost(database.d1, ID);
        expect(JSON.parse(row?.online ?? "null")).toEqual([
            SAME_SERVER,
            FRIEND,
        ]);
        expect(JSON.parse(row?.nearby ?? "null")).toEqual([FRIEND]);
    });
});

describe("同じトークンで再び送られたとき", () => {
    test.each([
        ["uploading", "a", "resume"],
        ["uploading", "b", "image_mismatch"],
        ["draft", "a", "existing"],
        ["draft", "b", "existing"],
        ["posted", "a", "existing"],
        ["discarded", "a", "draft_discarded"],
    ] as const)("%s の行に画像 %s を送ると %s", (status, sha, expected) => {
        expect(resolveRetry({ status, image_sha256: "a" }, sha)).toBe(expected);
    });

    test("下書きができたあとの再送は、何も変えない", async () => {
        expect(await store(draftOf([1]))).toBe("created");
        expect(await store(draftOf([2]))).toBe("existing");
        expect(bucket.put).toHaveBeenCalledTimes(1);
    });

    test("画像の保存で失敗したら、同じ画像のときだけ続きから進める", async () => {
        bucket.put.mockRejectedValueOnce(new Error("R2"));
        await expect(store(draftOf([1]))).rejects.toThrow("R2");
        expect(await statusOf()).toBe("uploading");
        expect(await store(draftOf([2]))).toBe("image_mismatch");
        expect(await store(draftOf([1]))).toBe("created");
        expect(await statusOf()).toBe("draft");
    });

    test("画像を保存しているあいだに並行した送信が終わっていたら、その結果に従う", async () => {
        bucket.put.mockImplementationOnce(async () => {
            await store(draftOf([1]));
        });
        expect(await store(draftOf([1]))).toBe("existing");
    });
});

describe("投稿と破棄", () => {
    test("2 回投稿しても、先の 1 回だけが残る", async () => {
        await store(draftOf([1]));
        expect(await publishDraft(database.d1, ID, content)).toBe(true);
        expect(
            await publishDraft(database.d1, ID, {
                ...content,
                caption: "2 回目",
                companions: ["someone"],
            }),
        ).toBe(false);
        await discardDraft(database.d1, ID);
        expect(await findPost(database.d1, ID)).toMatchObject({
            status: "posted",
            caption: "きれい",
            station_name: "もりもと",
            town_slug: "morimoto",
            // シェーダーは選べないため、いつも載せる印になる
            show_shader: 1,
            show_coordinates: 1,
        });
        expect(playersOf()).toEqual([{ player_uuid: FRIEND }]);
    });

    test("破棄した下書きは投稿できず、同じトークンでも作り直せない", async () => {
        await store(draftOf([1]));
        await discardDraft(database.d1, ID);
        await publishDraft(database.d1, ID, content);
        expect(await statusOf()).toBe("discarded");
        expect(playersOf()).toEqual([]);
        expect(await store(draftOf([1]))).toBe("draft_discarded");
    });
});

describe("定期処理", () => {
    // 作成から経った時間を変える
    const age = (id: string, seconds: number) =>
        database.sqlite
            .prepare(
                "UPDATE moristagram_posts SET created_at = created_at - ? WHERE id = ?",
            )
            .run(seconds, id);
    const DAY = 24 * 60 * 60;

    test("24 時間を過ぎた、投稿されていない行と画像だけを消す", async () => {
        const ids = ["expired", "fresh", "posted", "discarded", "recent"];
        for (const id of ids) {
            await store(draftOf([1], id));
        }
        await publishDraft(database.d1, "posted", content);
        await discardDraft(database.d1, "discarded");
        await discardDraft(database.d1, "recent");
        for (const id of ["expired", "posted", "discarded"]) {
            age(id, DAY + 60);
        }
        await deleteExpiredDrafts(database.d1, bucket.r2);
        expect(await Promise.all(ids.map(statusOf))).toEqual([
            null,
            "draft",
            "posted",
            null,
            "discarded",
        ]);
        expect([...bucket.objects.keys()]).toEqual([
            "moristagram/fresh.avif",
            "moristagram/posted.avif",
            "moristagram/recent.avif",
        ]);
    });

    test("画像を消せなかった行は、投稿できない状態で次の回まで残る", async () => {
        await store(draftOf([1]));
        age(ID, DAY + 60);
        const failing = {
            delete: () => Promise.reject(new Error("R2")),
        } as unknown as R2Bucket;
        await expect(deleteExpiredDrafts(database.d1, failing)).rejects.toThrow(
            "R2",
        );
        expect(await statusOf()).toBe("discarded");
        await deleteExpiredDrafts(database.d1, bucket.r2);
        expect(await statusOf()).toBeNull();
    });
});

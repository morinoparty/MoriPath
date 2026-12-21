import { readdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import type { PostCrop } from "./post-crop";
import { publishDraft } from "./settle-draft";
import { type NewDraft, storeDraft } from "./store-draft";

// テストで、D1 と同じ SQLite に本番と同じ migrations を当て、実際の SQL を確かめるための道具。
// *.test.ts ではないのでテストとしては動かず、アプリにも入らない (tsconfig.test.json だけが読む)

// 本番と同じ順に、すべての migrations を当てる
const migrationsDir = new URL("../../../migrations/", import.meta.url);
const migrations = readdirSync(migrationsDir)
    .filter((name) => name.endsWith(".sql"))
    .sort()
    .map((name) => readFileSync(new URL(name, migrationsDir), "utf8"));

type Row = Record<string, unknown>;
type Value = string | number | null;

/** 使うメソッドだけの D1。実行した SQL と値も記録し、索引を使うかなどを送った SQL で確かめられる */
export const createTestDatabase = () => {
    const sqlite = new DatabaseSync(":memory:");
    for (const migration of migrations) {
        sqlite.exec(migration);
    }
    const executed: { sql: string; values: Value[] }[] = [];
    const prepare = (sql: string, values: Value[] = []) => {
        const execute = () => {
            executed.push({ sql, values });
            const results = sqlite.prepare(sql).all(...values) as Row[];
            const { changes } = sqlite
                .prepare("SELECT changes() AS changes")
                .get() as { changes: number };
            return { results, meta: { changes } };
        };
        return {
            bind: (...bound: Value[]) => prepare(sql, bound),
            run: async () => execute(),
            all: async () => execute(),
            first: async () => execute().results[0] ?? null,
            execute,
        };
    };
    const d1 = {
        prepare: (sql: string) => prepare(sql),
        // D1 の batch は 1 つのトランザクションなので、途中で失敗したら全体を戻す
        batch: async (statements: ReturnType<typeof prepare>[]) => {
            sqlite.exec("BEGIN");
            try {
                const results = statements.map((statement) =>
                    statement.execute(),
                );
                sqlite.exec("COMMIT");
                return results;
            } catch (error) {
                sqlite.exec("ROLLBACK");
                throw error;
            }
        },
    };
    return { d1: d1 as unknown as D1Database, sqlite, executed };
};

/** 置いた画像をキーごとに持つ R2。消した順番も記録する */
export const createTestBucket = () => {
    const objects = new Map<string, Uint8Array>();
    const deleted: string[] = [];
    const bucket = {
        put: async (key: string, value: Uint8Array) => {
            objects.set(key, value);
        },
        delete: async (keys: string | string[]) => {
            for (const key of Array.isArray(keys) ? keys : [keys]) {
                deleted.push(key);
                objects.delete(key);
            }
        },
    };
    return { r2: bucket as unknown as R2Bucket, objects, deleted };
};

/** テストで投稿する 1 件。書かなかった値は、main の world で撮った、場所なしの投稿にする */
export interface TestPost {
    id: string;
    playerUuid: string;
    postedAt: number;
    server?: NewDraft["token"]["server"];
    world?: string;
    x?: number;
    z?: number;
    station?: { id: string; name: string; townSlug: string | null } | null;
    showCoordinates?: boolean;
    crop?: PostCrop | null;
    /** 近くにいた人 (本人以外に返してはいけない) */
    nearby?: string[];
    /** 本文。ハッシュタグの行もここから作られる */
    caption?: string | null;
}

/** 下書きを作って投稿し、投稿時刻を postedAt にする */
export const publishTestPost = async (
    database: ReturnType<typeof createTestDatabase>,
    bucket: R2Bucket,
    post: TestPost,
): Promise<void> => {
    const draft: NewDraft = {
        token: {
            sub: post.playerUuid,
            jti: post.id,
            iat: post.postedAt - 60,
            server: post.server ?? "main",
            world: post.world ?? "world",
            pos: { x: post.x ?? 0, y: 64, z: post.z ?? 0 },
            nearby: post.nearby ?? [],
            online: post.nearby ?? [],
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
    };
    await storeDraft(database.d1, bucket, draft);
    await publishDraft(database.d1, post.id, {
        caption: post.caption ?? null,
        station: post.station ?? null,
        companions: [],
        showCoordinates: post.showCoordinates ?? false,
        crop: post.crop ?? null,
    });
    // ハッシュタグの行の posted_at は投稿の写しなので、一緒に書き換える
    database.sqlite
        .prepare("UPDATE moristagram_posts SET posted_at = ? WHERE id = ?")
        .run(post.postedAt, post.id);
    database.sqlite
        .prepare(
            "UPDATE moristagram_post_tags SET posted_at = ? WHERE post_id = ?",
        )
        .run(post.postedAt, post.id);
};

/** 投稿の ID (UUID の形) */
export const testPostIdOf = (index: number): string =>
    `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`;

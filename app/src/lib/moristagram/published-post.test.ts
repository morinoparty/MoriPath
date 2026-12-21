import { readdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { beforeEach, describe, expect, test } from "vite-plus/test";
import {
    findPublishedPost,
    listPublishedPosts,
    type PlayerNameLookup,
    type PublishedPostCursor,
} from "./published-post";
import { discardDraft, publishDraft } from "./settle-draft";
import { type NewDraft, storeDraft } from "./store-draft";

// 本番と同じ順に、すべての migrations を当てる
const migrationsDir = new URL("../../../migrations/", import.meta.url);
const migrations = readdirSync(migrationsDir)
    .filter((name) => name.endsWith(".sql"))
    .sort()
    .map((name) => readFileSync(new URL(name, migrationsDir), "utf8"));

type Row = Record<string, unknown>;

// D1 と同じ SQLite で SQL を確かめるための、使うメソッドだけの D1 (post-lifecycle.test.ts と同じ)
const createDatabase = () => {
    const sqlite = new DatabaseSync(":memory:");
    for (const migration of migrations) {
        sqlite.exec(migration);
    }
    // 実行した SQL と値。索引を使うかを、実際に送った SQL で確かめる
    const executed: { sql: string; values: (string | number | null)[] }[] = [];
    const prepare = (sql: string, values: (string | number | null)[] = []) => {
        const execute = () => {
            executed.push({ sql, values });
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
    return { d1: d1 as unknown as D1Database, sqlite, executed };
};

// 画像は保存できれば何でもよい
const bucket = { put: async () => {} } as unknown as R2Bucket;

const POSTER = "f8b761ec-4a54-48eb-a040-c5604042bcc9";
const FRIEND = "389b1a68-f647-4dd0-a421-61b6c22fdebe";
// 近くにいたが、一緒にいた人には選ばれなかった人。本人以外に知られてはいけない
const HIDDEN_NEARBY = "0ebbb0bf-f0d1-41a6-ac80-ca9b2f6df883";
// 同じサーバーにいただけの人。一緒にいた人の候補にはなるが、本人以外に知られてはいけない
const HIDDEN_ONLINE = "0c0ffee0-1111-4222-8333-444455556666";

// 使っていたシェーダー。載せるかを選べないため、使っていればいつも返す
const SHADER = {
    pack: "ComplementaryReimagined_r5.6",
    profile: "High",
};

// 本人以外に返してはいけない値。どの応答にも、この文字列が現れないことを確かめる
const SECRETS = {
    world: "secret_world_name",
    modVersion: "9.8.7-secret-mod",
    minecraftVersion: "99.9-secret-minecraft",
    stationId: "secret-station-id",
    // 座標は、ほかの数 (時刻・幅・高さ) の一部と重ならない値にする
    x: 7_654_321,
    y: -987,
    z: -8_765_432,
};

const idOf = (index: number) =>
    `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`;

const draftOf = (id: string, shaderState: "on" | "off" = "on"): NewDraft => ({
    token: {
        sub: POSTER,
        jti: id,
        iat: 1_790_000_000,
        server: "main",
        world: SECRETS.world,
        pos: { x: SECRETS.x, y: SECRETS.y, z: SECRETS.z },
        nearby: [FRIEND, HIDDEN_NEARBY],
        online: [FRIEND, HIDDEN_NEARBY, HIDDEN_ONLINE],
    },
    meta: {
        version: 1,
        width: 64,
        height: 36,
        blurhash: "LhFs[cWUjUo#_NaxbLj?%OkEf5ad",
        shader:
            shaderState === "on"
                ? { state: "on", ...SHADER }
                : { state: "off", pack: null, profile: null },
        client: {
            mod: SECRETS.modVersion,
            minecraft: SECRETS.minecraftVersion,
        },
    },
    image: new Uint8Array([1, 2, 3]),
});

const contentOf = (showCoordinates: boolean) => ({
    caption: "夕日がきれい",
    station: {
        id: SECRETS.stationId,
        name: "もりもと駅",
        townSlug: "morimoto",
    },
    companions: [FRIEND],
    showCoordinates,
});

let database: ReturnType<typeof createDatabase>;

beforeEach(() => {
    database = createDatabase();
});

/** 下書きを作り、投稿する。postedAt を渡すと投稿時刻をその値にする */
const publish = async (
    id: string,
    options: {
        postedAt?: number;
        showCoordinates?: boolean;
        shaderState?: "on" | "off";
    } = {},
) => {
    await storeDraft(database.d1, bucket, draftOf(id, options.shaderState));
    await publishDraft(
        database.d1,
        id,
        contentOf(options.showCoordinates ?? false),
    );
    if (options.postedAt !== undefined) {
        database.sqlite
            .prepare("UPDATE moristagram_posts SET posted_at = ? WHERE id = ?")
            .run(options.postedAt, id);
    }
};

/** 画像の SHA-256 (保存した値)。応答に現れてはいけない */
const imageSha256Of = (id: string) =>
    (
        database.sqlite
            .prepare("SELECT image_sha256 FROM moristagram_posts WHERE id = ?")
            .get(id) as { image_sha256: string }
    ).image_sha256;

/** 一覧を最後のページまでめくり、ページごとの ID を返す */
const readAllPages = async (limit: number) => {
    const pages: string[][] = [];
    let cursor: PublishedPostCursor | null = null;
    do {
        const page = await listPublishedPosts(database.d1, { cursor, limit });
        pages.push(page.posts.map((post) => post.id));
        cursor = page.nextCursor;
    } while (cursor !== null);
    return pages;
};

describe("見せる投稿", () => {
    test("投稿済みのものだけが一覧に出て、ほかの状態は詳細でもすべて null になる", async () => {
        await publish(idOf(1));
        await storeDraft(database.d1, bucket, draftOf(idOf(2)));
        await storeDraft(database.d1, bucket, draftOf(idOf(3)));
        await discardDraft(database.d1, idOf(3));
        // 画像の保存の途中で止まった uploading の行
        database.sqlite
            .prepare(
                "UPDATE moristagram_posts SET status = 'uploading' WHERE id = ?",
            )
            .run(idOf(2));
        await storeDraft(database.d1, bucket, draftOf(idOf(4)));

        const page = await listPublishedPosts(database.d1, {
            cursor: null,
            limit: 10,
        });
        expect(page.posts.map((post) => post.id)).toEqual([idOf(1)]);
        expect(await findPublishedPost(database.d1, idOf(1))).not.toBeNull();
        // uploading・draft・discarded・無い ID は、どれも同じ結果にする
        for (const id of [idOf(2), idOf(3), idOf(4), idOf(5), "post"]) {
            expect(await findPublishedPost(database.d1, id)).toBeNull();
        }
    });

    test("新しい順に並べ、同じ秒の投稿もページの境目で抜けや重なりを出さない", async () => {
        // 3 件が同じ秒に投稿されている
        await publish(idOf(1), { postedAt: 1_800_000_100 });
        await publish(idOf(2), { postedAt: 1_800_000_200 });
        await publish(idOf(3), { postedAt: 1_800_000_200 });
        await publish(idOf(4), { postedAt: 1_800_000_200 });
        await publish(idOf(5), { postedAt: 1_800_000_300 });

        expect(await readAllPages(2)).toEqual([
            [idOf(5), idOf(4)],
            [idOf(3), idOf(2)],
            [idOf(1)],
        ]);
        // ちょうど割り切れるときは、空のページを作らない
        expect(await readAllPages(5)).toEqual([
            [idOf(5), idOf(4), idOf(3), idOf(2), idOf(1)],
        ]);
    });

    test.each([
        ["最初のページ", null],
        ["続きのページ", { postedAt: 1_800_000_000, id: idOf(1) }],
    ])("%sは、投稿時刻の索引の順に読み、並べ替えない", async (_, cursor) => {
        await listPublishedPosts(database.d1, { cursor, limit: 2 });
        const { sql, values } = database.executed.at(-1) ?? {
            sql: "",
            values: [],
        };
        const plan = database.sqlite
            .prepare(`EXPLAIN QUERY PLAN ${sql}`)
            .all(...values) as { detail: string }[];
        const details = plan.map(({ detail }) => detail).join("\n");
        expect(details).toContain("moristagram_posts_status_posted_at");
        expect(details).not.toContain("TEMP B-TREE");
    });
});

describe("本人以外に返す値", () => {
    test("詳細は決められた項目だけを返し、一緒にいた人は選ばれた人だけにする", async () => {
        await publish(idOf(1), { postedAt: 1_800_000_000 });
        expect(await findPublishedPost(database.d1, idOf(1))).toEqual({
            id: idOf(1),
            player: { id: POSTER, name: null },
            postedAt: 1_800_000_000,
            imageUrl: `/api/moristagram/images/${idOf(1)}`,
            width: 64,
            height: 36,
            // blurhash の文字列ではなく、サーバーで作った下絵を返す
            placeholderUrl: expect.stringMatching(/^data:image\/bmp;base64,/),
            caption: "夕日がきれい",
            place: { stationName: "もりもと駅", townLabel: "もりもと" },
            // 撮った時刻は、mod が撮影したときに発行したトークンの時刻 (iat)
            capturedAt: 1_790_000_000,
            server: "main",
            companions: [{ id: FRIEND, name: null }],
            shader: SHADER,
            coordinates: null,
        });
    });

    test("載せないと選んだ座標・nearby・online・画像のハッシュ・バージョン・駅 ID は、一覧にも詳細にも出ない", async () => {
        await publish(idOf(1), { postedAt: 1_800_000_000 });
        const sha256 = imageSha256Of(idOf(1));
        const responses = JSON.stringify([
            await listPublishedPosts(database.d1, { cursor: null, limit: 10 }),
            await findPublishedPost(database.d1, idOf(1)),
        ]);
        for (const secret of [
            ...Object.values(SECRETS).map(String),
            HIDDEN_NEARBY,
            HIDDEN_ONLINE,
            sha256,
        ]) {
            expect(responses).not.toContain(secret);
        }
    });

    test("シェーダーは使っていればいつも返し、座標は載せると選んだときだけ返す", async () => {
        await publish(idOf(1), { postedAt: 1_800_000_000 });
        await publish(idOf(2), {
            postedAt: 1_800_000_000,
            showCoordinates: true,
            shaderState: "off",
        });
        const shaderOnly = await findPublishedPost(database.d1, idOf(1));
        const coordinatesOnly = await findPublishedPost(database.d1, idOf(2));
        expect(shaderOnly).toMatchObject({ shader: SHADER, coordinates: null });
        expect(JSON.stringify(shaderOnly)).not.toContain(SECRETS.world);
        expect(coordinatesOnly).toMatchObject({
            shader: null,
            coordinates: {
                world: SECRETS.world,
                x: SECRETS.x,
                y: SECRETS.y,
                z: SECRETS.z,
            },
        });
        // 載せると選んでも、それ以外の値は増えない
        for (const post of [shaderOnly, coordinatesOnly]) {
            for (const secret of [
                SECRETS.modVersion,
                SECRETS.minecraftVersion,
                SECRETS.stationId,
                HIDDEN_NEARBY,
                HIDDEN_ONLINE,
                imageSha256Of(post?.id ?? ""),
            ]) {
                expect(JSON.stringify(post)).not.toContain(secret);
            }
        }
    });

    test("前にシェーダーを外すと選んだ投稿でも、使っていればシェーダーを返す", async () => {
        await publish(idOf(1));
        // 選べたころに外した投稿と同じ印にする
        database.sqlite
            .prepare(
                "UPDATE moristagram_posts SET show_shader = 0 WHERE id = ?",
            )
            .run(idOf(1));
        expect(await findPublishedPost(database.d1, idOf(1))).toMatchObject({
            shader: SHADER,
        });
    });

    test("一覧の投稿は、詳細と同じ共通の項目だけを持つ", async () => {
        await publish(idOf(1), { showCoordinates: true });
        const { posts } = await listPublishedPosts(database.d1, {
            cursor: null,
            limit: 10,
        });
        expect(Object.keys(posts[0]).sort()).toEqual(
            [
                "id",
                "player",
                "postedAt",
                "imageUrl",
                "width",
                "height",
                "placeholderUrl",
                "caption",
                "place",
            ].sort(),
        );
    });

    test("知らない街の slug は街名にしない", async () => {
        await publish(idOf(1));
        database.sqlite
            .prepare(
                "UPDATE moristagram_posts SET town_slug = 'constructor' WHERE id = ?",
            )
            .run(idOf(1));
        expect((await findPublishedPost(database.d1, idOf(1)))?.place).toEqual({
            stationName: "もりもと駅",
            townLabel: null,
        });
    });
});

describe("プレイヤーの名前", () => {
    /** 決まった名前を返し、問い合わせた UUID を記録する lookupNames */
    const recordLookups = (names: Record<string, string>) => {
        const asked: string[][] = [];
        const lookupNames: PlayerNameLookup = async (uuids) => {
            asked.push(uuids);
            return new Map(
                uuids.flatMap((uuid) =>
                    names[uuid] ? [[uuid, names[uuid]] as const] : [],
                ),
            );
        };
        return { asked, lookupNames };
    };

    test("一覧は、ページの投稿した人をまとめて 1 回で引いて入れる", async () => {
        await publish(idOf(1), { postedAt: 1_800_000_000 });
        await publish(idOf(2), { postedAt: 1_800_000_100 });
        const { asked, lookupNames } = recordLookups({ [POSTER]: "_NIKOMARU" });
        const page = await listPublishedPosts(database.d1, {
            cursor: null,
            limit: 10,
            lookupNames,
        });
        expect(page.posts.map((post) => post.player)).toEqual([
            { id: POSTER, name: "_NIKOMARU" },
            { id: POSTER, name: "_NIKOMARU" },
        ]);
        expect(asked).toEqual([[POSTER]]);
    });

    test("詳細は、投稿した人と選ばれた一緒にいた人だけを引き、引けない人は null にする", async () => {
        await publish(idOf(1));
        const { asked, lookupNames } = recordLookups({ [FRIEND]: "Chocolatt" });
        const post = await findPublishedPost(database.d1, idOf(1), {
            lookupNames,
        });
        expect(post?.player).toEqual({ id: POSTER, name: null });
        expect(post?.companions).toEqual([{ id: FRIEND, name: "Chocolatt" }]);
        // 近くや同じサーバーにいただけの人は、mc-api への問い合わせにも出さない
        expect(asked).toEqual([[POSTER, FRIEND]]);
    });

    test("見られない投稿では、名前を引かない", async () => {
        await storeDraft(database.d1, bucket, draftOf(idOf(1)));
        const { asked, lookupNames } = recordLookups({});
        expect(
            await findPublishedPost(database.d1, idOf(1), { lookupNames }),
        ).toBeNull();
        expect(asked).toEqual([]);
    });
});

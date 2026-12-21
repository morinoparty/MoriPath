import { z } from "zod";
import { toDashedUuid } from "./uuid";

// mc-api の一括取得 (POST /v1/players/lookup) が受け付ける 1 回あたりの件数
const BATCH_LIMIT = 100;

// 名前はページの表示を待たせて引くため、mc-api が遅いときは早めに諦めて名前なしで出す
export const PLAYER_NAMES_TIMEOUT_MS = 2000;

// POST /v1/players/lookup の応答。名前以外 (skin など) は使わないので読まない。
// プレイヤーが登録されていなければ null、登録済みでも名前をまだ取得していなければ name が null
const lookupResponseSchema = z.object({
    players: z.record(
        z.string(),
        z.object({ name: z.string().nullable() }).nullable(),
    ),
});

/** BATCH_LIMIT 件までの UUID (ハイフン付き) の名前を 1 回で引き、名前の分かったものだけを返す */
async function lookupBatch(
    mcApiUrl: string,
    ids: readonly string[],
    signal: AbortSignal,
): Promise<Map<string, string>> {
    const response = await fetch(`${mcApiUrl}/v1/players/lookup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids }),
        signal,
    });
    if (!response.ok) {
        throw new Error(`mc-api が ${response.status} を返しました`);
    }
    const { players } = lookupResponseSchema.parse(await response.json());
    const names = new Map<string, string>();
    // 応答は送った ID の文字列そのままのキーで返る
    for (const id of ids) {
        const name = players[id]?.name;
        if (name) {
            names.set(id, name);
        }
    }
    return names;
}

/**
 * UUID の名前をまとめて mc-api から引く (サーバーの loader から使う)。
 * 返す Map のキーは渡した UUID の表記のまま。登録されていない・名前がまだ無い・形のおかしい UUID は含めない。
 * mc-api が落ちていても画面は出したいので、失敗や時間切れでは投げずに、引けた分だけを返す
 */
export async function lookupPlayerNames(
    mcApiUrl: string,
    uuids: Iterable<string>,
): Promise<Map<string, string>> {
    // 形のおかしい ID が 1 件でもあると全体が 400 になるため、UUID にそろえられたものだけを送る
    const idsByUuid = new Map<string, string>();
    for (const uuid of uuids) {
        const id = toDashedUuid(uuid);
        if (id) {
            idsByUuid.set(uuid, id);
        }
    }
    const ids = [...new Set(idsByUuid.values())];
    if (ids.length === 0) {
        return new Map();
    }
    // 何回に分けて引いても、待つのは全体で PLAYER_NAMES_TIMEOUT_MS まで
    const signal = AbortSignal.timeout(PLAYER_NAMES_TIMEOUT_MS);
    const batches: string[][] = [];
    for (let start = 0; start < ids.length; start += BATCH_LIMIT) {
        batches.push(ids.slice(start, start + BATCH_LIMIT));
    }
    const results = await Promise.allSettled(
        batches.map((batch) => lookupBatch(mcApiUrl, batch, signal)),
    );
    const namesById = new Map<string, string>();
    for (const result of results) {
        if (result.status === "fulfilled") {
            for (const [id, name] of result.value) {
                namesById.set(id, name);
            }
        } else {
            console.warn("プレイヤー名を引けません:", result.reason);
        }
    }
    const names = new Map<string, string>();
    for (const [uuid, id] of idsByUuid) {
        const name = namesById.get(id);
        if (name) {
            names.set(uuid, name);
        }
    }
    return names;
}

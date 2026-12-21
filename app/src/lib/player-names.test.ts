import { afterEach, describe, expect, test, vi } from "vite-plus/test";
import { lookupPlayerNames } from "./player-names";

const MC_API = "https://mc-api.example";

const NIKOMARU = "f8b761ec-4a54-48eb-a040-c5604042bcc9";
const CHOCOLATT = "389b1a68-f647-4dd0-a421-61b6c22fdebe";
// 登録されていないプレイヤー
const UNKNOWN = "0ebbb0bf-f0d1-41a6-ac80-ca9b2f6df883";

/** 送られた ID の名前を names から答える、POST /v1/players/lookup の代わり */
const stubLookup = (names: Record<string, string | null>) => {
    const requests: string[][] = [];
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
        const { ids } = JSON.parse(String(init?.body)) as { ids: string[] };
        requests.push(ids);
        const players = Object.fromEntries(
            ids.map((id) => [id, id in names ? { name: names[id] } : null]),
        );
        return Response.json({ players });
    });
    vi.stubGlobal("fetch", fetchMock);
    return { fetchMock, requests };
};

afterEach(() => {
    vi.unstubAllGlobals();
});

describe("lookupPlayerNames", () => {
    test("名前の分かった UUID だけを、渡した表記のまま返す", async () => {
        const { fetchMock } = stubLookup({
            [NIKOMARU]: "_NIKOMARU",
            [CHOCOLATT]: null,
        });
        // ハイフンなし・大文字でも mc-api にはそろえて送る
        const undashed = NIKOMARU.replaceAll("-", "").toUpperCase();
        const names = await lookupPlayerNames(MC_API, [
            undashed,
            CHOCOLATT,
            UNKNOWN,
            "not-a-uuid",
        ]);
        expect(names).toEqual(new Map([[undashed, "_NIKOMARU"]]));
        expect(fetchMock).toHaveBeenCalledOnce();
        expect(fetchMock.mock.calls[0][0]).toBe(`${MC_API}/v1/players/lookup`);
    });

    test("同じ人は 1 回だけ送り、100 件を超えたら分けて引く", async () => {
        const many = Array.from(
            { length: 150 },
            (_, index) =>
                `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`,
        );
        const { requests } = stubLookup({ [many[149]]: "last" });
        const names = await lookupPlayerNames(MC_API, [...many, ...many]);
        expect(requests.map((ids) => ids.length)).toEqual([100, 50]);
        expect(names.get(many[149])).toBe("last");
    });

    test("UUID が 1 件も無ければ mc-api に問い合わせない", async () => {
        const { fetchMock } = stubLookup({});
        expect(await lookupPlayerNames(MC_API, ["運営"])).toEqual(new Map());
        expect(fetchMock).not.toHaveBeenCalled();
    });

    test("mc-api が失敗しても投げず、空の結果にする", async () => {
        vi.stubGlobal(
            "fetch",
            vi.fn(async () => new Response(null, { status: 503 })),
        );
        const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
        expect(await lookupPlayerNames(MC_API, [NIKOMARU])).toEqual(new Map());
        expect(warn).toHaveBeenCalledOnce();
        warn.mockRestore();
    });
});

import { expect, test } from "vite-plus/test";
import { parseDraftMeta } from "./draft-meta";

// 設計の 6.1 の例
const meta = {
    version: 1,
    width: 1920,
    height: 1080,
    blurhash: "LhFs[cWUjUo#_NaxbLj?%OkEf5ad",
    shader: {
        state: "on",
        pack: "ComplementaryReimagined_r5.6",
        profile: null,
    },
    client: { mod: "0.1.0", minecraft: "26.3" },
};

test("設計の例を読む", () => {
    expect(parseDraftMeta(JSON.stringify(meta))).toEqual(meta);
});

test.each([
    ["知らないバージョン", { version: 2 }],
    ["大きすぎる幅", { width: 1921 }],
    ["小さすぎる高さ", { height: 15 }],
    ["長さの合わない blurhash", { blurhash: meta.blurhash.slice(0, -1) }],
    ["使えない文字の blurhash", { blurhash: `${meta.blurhash.slice(0, -1)}"` }],
    ["長すぎるパック名", { shader: { ...meta.shader, pack: "a".repeat(101) } }],
    ["off なのにパック名がある", { shader: { ...meta.shader, state: "off" } }],
    ["client が無い", { client: undefined }],
])("%s は断る", (_, changed) => {
    expect(parseDraftMeta(JSON.stringify({ ...meta, ...changed }))).toBeNull();
});

test("JSON でなければ断る", () => {
    expect(parseDraftMeta("{")).toBeNull();
});

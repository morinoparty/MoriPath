import { describe, expect, test } from "vite-plus/test";
import { resolvePlayerParam, resolveTagParam } from "./filtered-feed-param";

describe("タグの一覧の URL", () => {
    test("正規化したタグはそのまま開く", () => {
        expect(resolveTagParam("夕焼け")).toEqual({
            kind: "ok",
            value: "夕焼け",
        });
        expect(resolveTagParam("a/b?c%d")).toEqual({
            kind: "ok",
            value: "a/b?c%d",
        });
    });

    test("大文字・全角・# 付きは、正規化した URL に移す", () => {
        expect(resolveTagParam("Morino")).toEqual({
            kind: "redirect",
            value: "morino",
        });
        expect(resolveTagParam("＃ＭＯＲＩＮＯ")).toEqual({
            kind: "redirect",
            value: "morino",
        });
        expect(resolveTagParam("#夕焼け")).toEqual({
            kind: "redirect",
            value: "夕焼け",
        });
    });

    test("タグにできないものは見つからない", () => {
        for (const raw of ["", "#", "##", "a b", "　", "¨"]) {
            expect(resolveTagParam(raw)).toEqual({ kind: "notFound" });
        }
    });
});

describe("撮影者の一覧の URL", () => {
    const uuid = "f8b761ec-4a54-48eb-a040-c5604042bcc9";

    test("ハイフン付きの小文字の UUID はそのまま開く", () => {
        expect(resolvePlayerParam(uuid)).toEqual({ kind: "ok", value: uuid });
        // 統合版のプレイヤー (バージョンの桁を持たない UUID) も開く
        const bedrock = "00000000-0000-0000-0009-01f6b1d6a7c2";
        expect(resolvePlayerParam(bedrock)).toEqual({
            kind: "ok",
            value: bedrock,
        });
    });

    test("大文字やハイフンなしは、ハイフン付きの小文字の URL に移す", () => {
        expect(resolvePlayerParam(uuid.toUpperCase())).toEqual({
            kind: "redirect",
            value: uuid,
        });
        expect(resolvePlayerParam(uuid.replaceAll("-", ""))).toEqual({
            kind: "redirect",
            value: uuid,
        });
    });

    test("UUID の形でないものは見つからない", () => {
        for (const raw of [
            "",
            "alice",
            `${uuid}0`,
            "g8b761ec-4a54-48eb-a040-c5604042bcc9",
        ]) {
            expect(resolvePlayerParam(raw)).toEqual({ kind: "notFound" });
        }
    });
});

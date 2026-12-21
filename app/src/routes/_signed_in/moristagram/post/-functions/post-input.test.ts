import { describe, expect, test } from "vite-plus/test";
import {
    countCaption,
    MAX_CAPTION_LENGTH,
    publishInputSchema,
} from "./post-input";

const inputWith = (caption: string) => ({
    id: "0b8f6f0e-6f3c-4b57-9d51-1f5b4c1c9a10",
    caption,
    stationId: null,
    companions: [],
    showCoordinates: true,
    crop: null,
});

describe("本文の文字数", () => {
    test("上限は 80 文字", () => {
        expect(MAX_CAPTION_LENGTH).toBe(80);
    });

    test("前後の空白を除き、絵文字なども 1 文字と数える", () => {
        expect(countCaption("  夕日🌅  ")).toBe(3);
    });

    test("80 文字までは受け付け、81 文字は断る", () => {
        expect(
            publishInputSchema.safeParse(inputWith("あ".repeat(80))).success,
        ).toBe(true);
        expect(
            publishInputSchema.safeParse(inputWith("🌅".repeat(80))).success,
        ).toBe(true);
        expect(
            publishInputSchema.safeParse(inputWith("あ".repeat(81))).success,
        ).toBe(false);
    });

    test("前後の空白は数えない", () => {
        expect(
            publishInputSchema.safeParse(inputWith(` ${"あ".repeat(80)} `))
                .success,
        ).toBe(true);
    });
});

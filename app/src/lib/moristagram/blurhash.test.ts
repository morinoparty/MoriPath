import { describe, expect, test } from "vite-plus/test";
import {
    BLURHASH_ALPHABET,
    blurhashAverageColor,
    decodeBlurhash,
} from "./blurhash";

// woltapp/blurhash の README の例 (4 × 3 成分)
const SAMPLE = "LEHV6nWB2yk8pyo0adR*.7kCMdnj";

/** 数を、桁数をそろえた 83 進数の文字列にする */
const encode83 = (value: number, length: number): string =>
    Array.from({ length }, (_, index) => {
        const digit = Math.floor(value / 83 ** (length - 1 - index)) % 83;
        return BLURHASH_ALPHABET[digit];
    }).join("");

describe("blurhash", () => {
    test("平均の色は、文字から読んだ整数そのままの色にする", () => {
        // 成分 1 つ (先頭 0)、揺れの上限 0、平均の色 #336699
        const flat = `00${encode83(0x336699, 4)}`;
        expect(blurhashAverageColor(flat)).toBe("rgb(51 102 153)");
    });

    test("成分が平均の色だけなら、すべての画素がその色になる", () => {
        const flat = `00${encode83(0x336699, 4)}`;
        const pixels = decodeBlurhash(flat, 4, 3);
        expect(pixels).toHaveLength(4 * 3 * 4);
        for (let offset = 0; offset < (pixels?.length ?? 0); offset += 4) {
            expect([...(pixels?.slice(offset, offset + 4) ?? [])]).toEqual([
                51, 102, 153, 255,
            ]);
        }
    });

    test("揺れのある blurhash は、場所によって違う色の画素になる", () => {
        const pixels = decodeBlurhash(SAMPLE, 8, 8);
        expect(pixels).toHaveLength(8 * 8 * 4);
        const topLeft = [...(pixels?.slice(0, 3) ?? [])];
        const bottomRight = [...(pixels?.slice(-4, -1) ?? [])];
        expect(topLeft).not.toEqual(bottomRight);
        // 透明にはしない
        expect(pixels?.filter((_, index) => index % 4 === 3)).toEqual(
            new Uint8ClampedArray(64).fill(255),
        );
    });

    test.each([
        ["空", ""],
        ["知らない文字", "L€Fs[cWUjUo#_NaxbLj?%OkEf5ad"],
        ["成分の数と長さが合わない", SAMPLE.slice(0, -2)],
    ])("%sの blurhash は読まない", (_, value) => {
        expect(blurhashAverageColor(value)).toBeNull();
        expect(decodeBlurhash(value, 4, 4)).toBeNull();
    });
});

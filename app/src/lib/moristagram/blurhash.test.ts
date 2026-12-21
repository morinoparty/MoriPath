import { describe, expect, test } from "vite-plus/test";
import {
    BLURHASH_ALPHABET,
    blurhashPlaceholderUrl,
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
        expect(decodeBlurhash(value, 4, 4)).toBeNull();
        expect(blurhashPlaceholderUrl(value, 1920, 1080)).toBeNull();
    });
});

/** data URL の BMP を読み、幅・高さと、上の行から並べた RGB の画素にする */
const readBmp = (url: string) => {
    const prefix = "data:image/bmp;base64,";
    expect(url.startsWith(prefix)).toBe(true);
    const bytes = Uint8Array.from(atob(url.slice(prefix.length)), (char) =>
        char.charCodeAt(0),
    );
    const view = new DataView(bytes.buffer);
    const width = view.getInt32(18, true);
    const height = view.getInt32(22, true);
    const offset = view.getUint32(10, true);
    const rowBytes = Math.ceil((width * 3) / 4) * 4;
    const rgb: number[][] = [];
    for (let y = 0; y < height; y++) {
        const rowStart = offset + (height - 1 - y) * rowBytes;
        for (let x = 0; x < width; x++) {
            const at = rowStart + x * 3;
            rgb.push([bytes[at + 2], bytes[at + 1], bytes[at]]);
        }
    }
    return {
        signature: String.fromCharCode(bytes[0], bytes[1]),
        fileSize: view.getUint32(2, true),
        byteLength: bytes.length,
        bitsPerPixel: view.getUint16(28, true),
        width,
        height,
        rgb,
    };
};

describe("blurhashPlaceholderUrl", () => {
    test("画像と同じ縦横比の、長い辺が 8 画素の 24 bit BMP にする", () => {
        const flat = `00${encode83(0x336699, 4)}`;
        for (const [imageWidth, imageHeight, width, height] of [
            [1920, 1080, 8, 5],
            // 幅 5 画素の行 (15 byte) は 4 byte の倍数まで詰める
            [1080, 1920, 5, 8],
            [64, 64, 8, 8],
            // 極端に細長くても、短い辺を 1 画素は残す
            [1920, 16, 8, 1],
        ]) {
            const url = blurhashPlaceholderUrl(flat, imageWidth, imageHeight);
            const bmp = readBmp(url ?? "");
            expect(bmp).toMatchObject({
                signature: "BM",
                bitsPerPixel: 24,
                width,
                height,
            });
            expect(bmp.fileSize).toBe(bmp.byteLength);
            expect(bmp.rgb).toEqual(
                Array.from({ length: width * height }, () => [51, 102, 153]),
            );
        }
    });

    test("画素は decodeBlurhash と同じ色を、上下を取り違えずに並べる", () => {
        const bmp = readBmp(blurhashPlaceholderUrl(SAMPLE, 1920, 1080) ?? "");
        const pixels = decodeBlurhash(SAMPLE, 8, 5);
        const expected = Array.from({ length: 8 * 5 }, (_, index) => [
            ...(pixels?.slice(index * 4, index * 4 + 3) ?? []),
        ]);
        expect(bmp.rgb).toEqual(expected);
        // 上と下で色が違う blurhash なので、上下を入れ替えると一致しない
        expect(bmp.rgb).not.toEqual([...expected].reverse());
    });

    test("一覧の 1 ページ分を HTML に入れても重くならない大きさにする", () => {
        // 横長・縦長のどちらでも 1 件 300 文字ほどに収める
        for (const [width, height] of [
            [1920, 1080],
            [1080, 1920],
        ]) {
            const url = blurhashPlaceholderUrl(SAMPLE, width, height) ?? "";
            expect(url.length).toBeLessThan(320);
        }
    });
});

import { describe, expect, test } from "vite-plus/test";
import { readAvifSize } from "./read-avif-size";

const uint32 = (value: number) => [
    (value >>> 24) & 0xff,
    (value >>> 16) & 0xff,
    (value >>> 8) & 0xff,
    value & 0xff,
];
const ascii = (text: string) => [...text].map((char) => char.charCodeAt(0));
const box = (type: string, ...content: number[][]) => {
    const body = content.flat();
    return [...uint32(body.length + 8), ...ascii(type), ...body];
};

const ftyp = box("ftyp", ascii("avif"), uint32(0), ascii("mif1"));
const ispe = (width: number, height: number) =>
    box("ispe", uint32(0), uint32(width), uint32(height));
const meta = (...properties: number[][]) =>
    box("meta", uint32(0), box("iprp", box("ipco", ...properties)));

const read = (...boxes: number[][]) =>
    readAvifSize(new Uint8Array(boxes.flat()));

describe("readAvifSize", () => {
    test("ispe の幅と高さを読む", () => {
        const size = { width: 1920, height: 1080 };
        expect(read(ftyp, meta(box("av1C"), ispe(1920, 1080)))).toEqual(size);
        // compatible brand だけが avif のファイルも AVIF として読む
        const compatible = box("ftyp", ascii("mif1"), uint32(0), ascii("avif"));
        expect(read(compatible, meta(ispe(1920, 1080)))).toEqual(size);
    });

    test("大きさ 0 (残り全部) と 1 (64 bit) の箱を読む", () => {
        const rest = [...uint32(0), ...ascii("mdat"), 1, 2, 3];
        const large = [
            ...uint32(1),
            ...ascii("free"),
            ...uint32(0),
            ...uint32(18),
            0,
            0,
        ];
        expect(read(ftyp, large, meta(ispe(64, 36)), rest)).toEqual({
            width: 64,
            height: 36,
        });
    });

    test("AVIF でないか、大きさが分からないファイルは null", () => {
        expect(read()).toBeNull();
        expect(
            read([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        ).toBeNull();
        // minor version の位置に avif と書いてあっても、ブランドではない
        const heic = box("ftyp", ascii("heic"), ascii("avif"), ascii("mif1"));
        expect(read(heic, meta(ispe(64, 36)))).toBeNull();
        expect(read(ftyp)).toBeNull();
        expect(read(ftyp, meta(box("ispe", uint32(0))))).toBeNull();
        expect(read(ftyp, meta(ispe(64, 36), ispe(128, 72)))).toBeNull();
    });

    test("壊れたファイルでも例外を投げず、終わらなくなることもない", () => {
        const valid = [ftyp, meta(ispe(64, 36))].flat();
        // 途中で切れたファイル
        for (let length = 0; length < valid.length; length++) {
            expect(readAvifSize(new Uint8Array(valid.slice(0, length)))).toBe(
                null,
            );
        }
        // どこか 1 byte が化けたファイル
        for (let index = 0; index < valid.length; index++) {
            for (const value of [0, 1, 7, 0x7f, 0xff]) {
                const broken = new Uint8Array(valid);
                broken[index] = value;
                expect(() => readAvifSize(broken)).not.toThrow();
            }
        }
    });
});

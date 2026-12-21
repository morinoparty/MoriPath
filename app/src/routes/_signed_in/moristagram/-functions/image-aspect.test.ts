import { describe, expect, test } from "vite-plus/test";
import { feedImageAspectOf } from "./image-aspect";

describe("feedImageAspectOf", () => {
    test("16:9 や 4:5 のような比率はそのまま使う", () => {
        expect(feedImageAspectOf({ width: 1920, height: 1080 })).toBe(
            1920 / 1080,
        );
        expect(feedImageAspectOf({ width: 1080, height: 1350 })).toBe(0.8);
    });

    test("4:5 より縦長の写真は 4:5 にする", () => {
        expect(feedImageAspectOf({ width: 1080, height: 1920 })).toBe(0.8);
        // これまでに 2:3 で切り抜いた投稿も 4:5 にする
        expect(feedImageAspectOf({ width: 1000, height: 1500 })).toBe(0.8);
    });

    test("2:1 より横長の写真は 2:1 にする", () => {
        expect(feedImageAspectOf({ width: 3840, height: 1080 })).toBe(2);
    });

    test("切り抜いた写真は、切り抜いた範囲の比率にする", () => {
        expect(
            feedImageAspectOf({
                width: 1920,
                height: 1080,
                crop: { x: 528, y: 0, width: 864, height: 1080 },
            }),
        ).toBe(0.8);
        // 1 px のずれで 4:5 をわずかに下回っても、4:5 に収める
        expect(
            feedImageAspectOf({
                width: 1920,
                height: 1080,
                crop: { x: 0, y: 0, width: 863, height: 1080 },
            }),
        ).toBe(0.8);
    });
});

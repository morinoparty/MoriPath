import { describe, expect, test } from "vite-plus/test";
import { feedImageAspectOf } from "./image-aspect";

describe("feedImageAspectOf", () => {
    test("16:9 や 4:5 のような比率はそのまま使う", () => {
        expect(feedImageAspectOf({ width: 1920, height: 1080 })).toBe(
            1920 / 1080,
        );
        expect(feedImageAspectOf({ width: 1080, height: 1350 })).toBe(0.8);
    });

    test("2:3 より縦長の写真は 2:3 にする", () => {
        expect(feedImageAspectOf({ width: 1080, height: 1920 })).toBe(2 / 3);
        expect(feedImageAspectOf({ width: 1000, height: 1500 })).toBe(2 / 3);
    });

    test("2:1 より横長の写真は 2:1 にする", () => {
        expect(feedImageAspectOf({ width: 3840, height: 1080 })).toBe(2);
    });
});

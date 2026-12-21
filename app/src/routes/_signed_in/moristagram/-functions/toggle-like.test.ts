import { describe, expect, test } from "vite-plus/test";
import { toggledLikeState } from "./toggle-like";

describe("toggledLikeState", () => {
    test("付けると 1 増え、外すと 1 減る", () => {
        expect(toggledLikeState({ count: 12, liked: false })).toEqual({
            count: 13,
            liked: true,
        });
        expect(toggledLikeState({ count: 13, liked: true })).toEqual({
            count: 12,
            liked: false,
        });
    });

    test("2 回押すと元に戻る", () => {
        const initial = { count: 3, liked: false };
        expect(toggledLikeState(toggledLikeState(initial))).toEqual(initial);
    });

    test("数は 0 を下回らない", () => {
        expect(toggledLikeState({ count: 0, liked: true })).toEqual({
            count: 0,
            liked: false,
        });
    });
});

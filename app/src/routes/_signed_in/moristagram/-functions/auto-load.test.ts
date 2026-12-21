import { describe, expect, test } from "vite-plus/test";
import { type AutoLoadState, shouldAutoLoad } from "./auto-load";

// 最初のページ (12 件) を出したところ
const idle: AutoLoadState = {
    hasMore: true,
    loadingMore: false,
    loadMoreFailed: false,
    itemCount: 12,
    lastAutoLoadCount: null,
};

describe("shouldAutoLoad", () => {
    test("続きがあり、読んでいる途中でも失敗したあとでもなければ読む", () => {
        expect(shouldAutoLoad(idle)).toBe(true);
    });

    test("次のページが届いて投稿が増えたら、また読める", () => {
        expect(
            shouldAutoLoad({ ...idle, itemCount: 24, lastAutoLoadCount: 12 }),
        ).toBe(true);
    });

    test.each<[string, Partial<AutoLoadState>]>([
        ["最後まで読んだ", { hasMore: false }],
        ["読んでいる途中", { loadingMore: true }],
        // 押して読み直すまでは、終わりが見えていても読み直さない
        ["読めなかった", { loadMoreFailed: true }],
        // 読んでも増えなかった (同じ数のまま) ときは、終わりが見えたままでも読み続けない
        ["前に読み始めたときから増えていない", { lastAutoLoadCount: 12 }],
    ])("%sときは読まない", (_, state) => {
        expect(shouldAutoLoad({ ...idle, ...state })).toBe(false);
    });
});

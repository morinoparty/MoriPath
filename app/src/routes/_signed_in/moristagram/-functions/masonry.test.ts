import { describe, expect, test } from "vite-plus/test";
import { layoutMasonry } from "./masonry";

const LANDSCAPE = 16 / 9;
const SQUARE = 1;
const PORTRAIT = 4 / 5;
const TALL = 2 / 3;

/** 列の高さ (列の幅を 1 とした値) */
const columnHeights = (columns: ReturnType<typeof layoutMasonry>) =>
    columns.map((tiles) => tiles.reduce((sum, tile) => sum + tile.height, 0));

describe("layoutMasonry", () => {
    // Figma の「ほかの写真」と同じ 15 枚の組み合わせと、偏った組み合わせ
    const sets = {
        mixed: [
            TALL,
            LANDSCAPE,
            SQUARE,
            LANDSCAPE,
            PORTRAIT,
            LANDSCAPE,
            4 / 3,
            TALL,
            LANDSCAPE,
            SQUARE,
            LANDSCAPE,
            TALL,
            4 / 3,
            LANDSCAPE,
            LANDSCAPE,
        ],
        allLandscape: Array.from({ length: 15 }, () => LANDSCAPE),
        allTall: Array.from({ length: 14 }, () => TALL),
        tallThenWide: [TALL, TALL, TALL, LANDSCAPE, LANDSCAPE, TALL, 2],
    };

    test.each(Object.entries(sets))(
        "%s: 列の下端がそろい、どの写真も 1 回だけ置く",
        (_, aspects) => {
            const columns = layoutMasonry(aspects);
            expect(columns).toHaveLength(2);
            const heights = columnHeights(columns);
            for (const height of heights) {
                expect(height).toBeCloseTo(heights[0], 9);
            }
            const indexes = columns.flat().map((tile) => tile.index);
            expect([...indexes].sort((a, b) => a - b)).toEqual(
                aspects.map((_, index) => index),
            );
        },
    );

    test.each(Object.entries(sets))(
        "%s: 最後の 1 枚だけを伸ばし縮めし、元の高さの 6 割より縮めない",
        (_, aspects) => {
            for (const tiles of layoutMasonry(aspects)) {
                for (const [position, tile] of tiles.entries()) {
                    const natural = 1 / aspects[tile.index];
                    if (position < tiles.length - 1) {
                        expect(tile.height).toBe(natural);
                    } else {
                        expect(tile.height).toBeGreaterThanOrEqual(
                            natural * 0.6 - 1e-9,
                        );
                    }
                }
            }
        },
    );

    test("各列の中は渡した順に並び、いちばん低い列 (同じなら左) に積む", () => {
        const columns = layoutMasonry([TALL, LANDSCAPE, SQUARE, LANDSCAPE]);
        expect(columns.map((tiles) => tiles.map((tile) => tile.index))).toEqual(
            [
                [0, 3],
                [1, 2],
            ],
        );
    });

    test("いちばん縮める 1 枚といちばん伸ばす 1 枚の割合を釣り合わせる", () => {
        // 列の高さが 1.5 / 0.5625 になる並び。1.5 を縮める割合と 0.5625 を伸ばす割合が同じになる高さにそろえる
        const columns = layoutMasonry([TALL, LANDSCAPE]);
        const target = Math.sqrt(1.5 * 0.5625);
        for (const height of columnHeights(columns)) {
            expect(height).toBeCloseTo(target, 6);
        }
    });

    test("1 列でも、2 列でも、伸び縮みは必要な分だけにする", () => {
        // 1 枚なら伸び縮みしない
        expect(layoutMasonry([TALL])[0][0].height).toBeCloseTo(1.5, 9);
        // 同じ比率の 2 枚なら伸び縮みしない
        for (const tiles of layoutMasonry([SQUARE, SQUARE])) {
            expect(tiles[0].height).toBeCloseTo(1, 9);
        }
    });

    test("写真が 2 枚より少なければ列を減らし、無ければ何も置かない", () => {
        const [[single]] = layoutMasonry([LANDSCAPE]);
        expect(single.index).toBe(0);
        expect(single.height).toBeCloseTo(9 / 16, 9);
        expect(layoutMasonry([LANDSCAPE, TALL, SQUARE], 3)).toHaveLength(3);
        expect(layoutMasonry([])).toEqual([]);
    });
});

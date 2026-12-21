import { describe, expect, test } from "vite-plus/test";
import {
    canCropImage,
    clampCropView,
    CROP_PRESETS,
    cropFromColumns,
    cropPresetOf,
    cropRectOf,
    type CropView,
    initialCropView,
    isCropPresetAvailable,
    isValidCrop,
    isWholeImage,
    maxCropZoomOf,
} from "./post-crop";

const FULL_HD = { width: 1920, height: 1080 };
const HD = { width: 1280, height: 720 };

/** 比率ごとに選べるかを、ID の一覧で返す */
const availableIds = (image: { width: number; height: number }) =>
    CROP_PRESETS.filter((preset) => isCropPresetAvailable(preset, image)).map(
        (preset) => preset.id,
    );

describe("選べる比率と倍率", () => {
    test("1920×1080 ではすべての比率を選べ、2:3 は拡大できない", () => {
        expect(availableIds(FULL_HD)).toEqual([
            "16:9",
            "4:3",
            "1:1",
            "4:5",
            "2:3",
        ]);
        // 2:3 のいちばん大きな範囲は 720×1080 で、短い辺がちょうど 720 px
        expect(maxCropZoomOf(cropPresetOf("2:3"), FULL_HD)).toBe(1);
        // 16:9 は 1080 px から 720 px まで拡大できる
        expect(maxCropZoomOf(cropPresetOf("16:9"), FULL_HD)).toBe(1.5);
    });

    test("1280×720 では、短い辺が 720 px に満たなくなる 4:5 と 2:3 を選べない", () => {
        expect(availableIds(HD)).toEqual(["16:9", "4:3", "1:1"]);
    });

    test("短い辺が 720 px 未満の画像は、どの比率も選べず切り抜けない", () => {
        const small = { width: 1024, height: 576 };
        expect(availableIds(small)).toEqual([]);
        expect(canCropImage(small)).toBe(false);
        expect(canCropImage(HD)).toBe(true);
        // 縦長でも、短い辺 (幅) で決まる
        expect(canCropImage({ width: 719, height: 1920 })).toBe(false);
    });

    test("縦長の画像では 16:9 を選べず、最初に選べる比率から始める", () => {
        const portrait = { width: 1080, height: 1920 };
        expect(availableIds(portrait)).toEqual(["4:3", "1:1", "4:5", "2:3"]);
        expect(initialCropView(portrait, null).presetId).toBe("4:3");
    });
});

describe("画面の状態から保存する範囲", () => {
    test("切り抜いていなければ 16:9 で拡大せず中央に置き、16:9 の画像なら画像全体になる", () => {
        const view = initialCropView(FULL_HD, null);
        expect(view).toEqual({
            presetId: "16:9",
            zoom: 1,
            centerX: 960,
            centerY: 540,
        });
        const crop = cropRectOf(view, FULL_HD);
        expect(crop).toEqual({ x: 0, y: 0, width: 1920, height: 1080 });
        expect(isWholeImage(crop, FULL_HD)).toBe(true);
    });

    test("中心と倍率は、範囲が画像からはみ出さない所に収める", () => {
        const view: CropView = {
            presetId: "1:1",
            zoom: 99,
            centerX: -500,
            centerY: 5000,
        };
        expect(clampCropView(view, FULL_HD)).toEqual({
            presetId: "1:1",
            // 1080 px の正方形を 720 px まで
            zoom: 1.5,
            centerX: 360,
            centerY: 720,
        });
        expect(cropRectOf(view, FULL_HD)).toEqual({
            x: 0,
            y: 360,
            width: 720,
            height: 720,
        });
    });

    test("保存した範囲から画面を開き直すと、同じ範囲に戻る", () => {
        const crop = { x: 400, y: 0, width: 864, height: 1080 };
        const reopened = cropRectOf(initialCropView(FULL_HD, crop), FULL_HD);
        expect(reopened).toEqual(crop);
        const zoomed = { x: 333, y: 222, width: 1000, height: 750 };
        expect(cropRectOf(initialCropView(FULL_HD, zoomed), FULL_HD)).toEqual(
            zoomed,
        );
    });

    // 実際のスクリーンショットは、ウィンドウの大きさのままの半端な幅と高さになる
    const images = [
        FULL_HD,
        HD,
        { width: 1366, height: 768 },
        { width: 1920, height: 1017 },
        { width: 1919, height: 1079 },
        { width: 1600, height: 900 },
        { width: 1080, height: 1920 },
        { width: 721, height: 1283 },
        { width: 720, height: 720 },
        { width: 1440, height: 1440 },
    ];

    test.each(images)(
        "$width×$height で画面が作れる範囲は、どれもサーバーの確かめに通る",
        (image) => {
            // 倍率を細かく変え、中心を端から端まで動かして、作れる範囲を一通り試す
            const zoomSteps = 24;
            const positions = [-1, 0, 0.13, 0.5, 0.77, 1, 2];
            for (const preset of CROP_PRESETS) {
                if (!isCropPresetAvailable(preset, image)) {
                    continue;
                }
                const maxZoom = maxCropZoomOf(preset, image);
                for (let step = 0; step <= zoomSteps; step += 1) {
                    const zoom = 1 + ((maxZoom - 1) * step) / zoomSteps;
                    for (const px of positions) {
                        for (const py of positions) {
                            const crop = cropRectOf(
                                {
                                    presetId: preset.id,
                                    zoom,
                                    centerX: image.width * px,
                                    centerY: image.height * py,
                                },
                                image,
                            );
                            expect(
                                isValidCrop(crop, image),
                                `${preset.id} ×${zoom} ${JSON.stringify(crop)}`,
                            ).toBe(true);
                        }
                    }
                }
            }
        },
    );
});

describe("サーバーでの確かめ", () => {
    test.each([
        ["16:9 の画像全体", { x: 0, y: 0, width: 1920, height: 1080 }],
        ["4:5", { x: 528, y: 0, width: 864, height: 1080 }],
        ["2:3", { x: 0, y: 0, width: 720, height: 1080 }],
        ["4:3 で 1 px ずれた", { x: 0, y: 0, width: 961, height: 720 }],
        [
            "1:1 の短い辺がちょうど 720 px",
            { x: 1200, y: 360, width: 720, height: 720 },
        ],
    ])("%s は通す", (_, crop) => {
        expect(isValidCrop(crop, FULL_HD)).toBe(true);
    });

    test.each([
        ["右にはみ出す", { x: 1201, y: 0, width: 720, height: 720 }],
        ["下にはみ出す", { x: 0, y: 361, width: 720, height: 720 }],
        ["負の位置", { x: -1, y: 0, width: 720, height: 720 }],
        ["短い辺が 720 px 未満", { x: 0, y: 0, width: 719, height: 719 }],
        ["比率が 2 px ずれた", { x: 0, y: 0, width: 962, height: 720 }],
        ["選べない比率 (21:9)", { x: 0, y: 0, width: 1890, height: 810 }],
        ["整数でない", { x: 0.5, y: 0, width: 720, height: 720 }],
        ["幅が 0", { x: 0, y: 0, width: 0, height: 720 }],
    ])("%s は断る", (_, crop) => {
        expect(isValidCrop(crop, FULL_HD)).toBe(false);
    });

    test("短い辺が 720 px 未満の画像では、画像全体でも切り抜きとしては断る", () => {
        expect(
            isValidCrop(
                { x: 0, y: 0, width: 1024, height: 576 },
                {
                    width: 1024,
                    height: 576,
                },
            ),
        ).toBe(false);
    });
});

describe("D1 の列から範囲を作る", () => {
    test("4 つそろっていれば範囲、1 つでも null なら切り抜かない", () => {
        expect(
            cropFromColumns({
                crop_x: 1,
                crop_y: 2,
                crop_width: 720,
                crop_height: 720,
            }),
        ).toEqual({ x: 1, y: 2, width: 720, height: 720 });
        expect(
            cropFromColumns({
                crop_x: 1,
                crop_y: 2,
                crop_width: null,
                crop_height: 720,
            }),
        ).toBeNull();
    });
});

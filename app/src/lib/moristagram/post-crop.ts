import { z } from "zod";

// 投稿で見せる範囲 (切り抜き) の決まり (設計 7.7)。
// 切り抜き画面とサーバーの確かめが同じ計算を使うよう、ここにまとめる

/** 切り抜きの範囲。元の画像のピクセル単位 */
export interface PostCrop {
    x: number;
    y: number;
    width: number;
    height: number;
}

/** 範囲を受け取るときの形。値の中身 (画像に収まるか・比率など) は isValidCrop で確かめる */
export const postCropSchema = z.object({
    x: z.int().nonnegative(),
    y: z.int().nonnegative(),
    width: z.int().positive(),
    height: z.int().positive(),
});

/** 画像の幅と高さ (px) */
export interface ImageSize {
    width: number;
    height: number;
}

/** 選べる比率 (幅:高さ)。先頭が初期値 */
export const CROP_PRESETS = [
    { id: "16:9", width: 16, height: 9 },
    { id: "4:3", width: 4, height: 3 },
    { id: "1:1", width: 1, height: 1 },
    { id: "4:5", width: 4, height: 5 },
    { id: "2:3", width: 2, height: 3 },
] as const;

export type CropPreset = (typeof CROP_PRESETS)[number];
export type CropPresetId = CropPreset["id"];

/** 範囲の短い辺の下限 (px)。これより小さく切り抜くと、画面で粗く見えるため */
export const MIN_CROP_SHORT_SIDE = 720;

// ピクセルに丸めるため、比率から 1 px までのずれは許す
const RATIO_TOLERANCE_PX = 1;

/** 比率の ID から比率を引く */
export const cropPresetOf = (id: CropPresetId): CropPreset =>
    CROP_PRESETS.find((preset) => preset.id === id) ?? CROP_PRESETS[0];

/** 比率 (幅 / 高さ) */
const ratioOf = (preset: CropPreset): number => preset.width / preset.height;

/** その比率で画像に収まる、いちばん大きな範囲の幅と高さ (小数のまま) */
export const largestCropSizeOf = (
    preset: CropPreset,
    image: ImageSize,
): ImageSize => {
    const ratio = ratioOf(preset);
    const width = Math.min(image.width, image.height * ratio);
    return { width, height: width / ratio };
};

/**
 * その比率で拡大できる最大の倍率。いちばん大きな範囲を 1 として、短い辺が 720 px になる倍率。
 * 1 より小さければ、拡大しなくても短い辺が 720 px に満たないので、その比率は選べない
 */
export const maxCropZoomOf = (preset: CropPreset, image: ImageSize): number => {
    const { width, height } = largestCropSizeOf(preset, image);
    return Math.min(width, height) / MIN_CROP_SHORT_SIDE;
};

/** その比率を選べるか。いちばん大きな範囲でも短い辺が 720 px に満たなければ選べない */
export const isCropPresetAvailable = (
    preset: CropPreset,
    image: ImageSize,
): boolean => maxCropZoomOf(preset, image) >= 1;

/** 画像を切り抜けるか。短い辺が 720 px あれば 1:1 を必ず選べ、無ければどの比率も選べない */
export const canCropImage = (image: ImageSize): boolean =>
    Math.min(image.width, image.height) >= MIN_CROP_SHORT_SIDE;

/** 切り抜き画面の状態。範囲の大きさは比率と倍率で、位置は範囲の中心 (元の画像の px) で持つ */
export interface CropView {
    presetId: CropPresetId;
    /** いちばん大きな範囲を 1 とした倍率。大きいほど狭い範囲を拡大して見せる */
    zoom: number;
    centerX: number;
    centerY: number;
}

/** 範囲の幅と高さ (小数のまま)。画面で動かしているあいだは丸めずに描く */
export const cropSizeOf = (view: CropView, image: ImageSize): ImageSize => {
    const largest = largestCropSizeOf(cropPresetOf(view.presetId), image);
    return {
        width: largest.width / view.zoom,
        height: largest.height / view.zoom,
    };
};

const clamp = (value: number, min: number, max: number): number =>
    Math.min(Math.max(value, min), max);

/** 倍率を選べる範囲に、中心を範囲が画像からはみ出さない位置に収める */
export const clampCropView = (view: CropView, image: ImageSize): CropView => {
    const preset = cropPresetOf(view.presetId);
    // 選べない比率では倍率を 1 にしておく (画面では比率ごと押せない)
    const zoom = clamp(view.zoom, 1, Math.max(1, maxCropZoomOf(preset, image)));
    const size = cropSizeOf({ ...view, zoom }, image);
    return {
        presetId: view.presetId,
        zoom,
        centerX: clamp(
            view.centerX,
            size.width / 2,
            image.width - size.width / 2,
        ),
        centerY: clamp(
            view.centerY,
            size.height / 2,
            image.height - size.height / 2,
        ),
    };
};

/** 選べる比率のうち、最初のもの。初期値の 16:9 を選べなければ、次に選べるものにする */
const firstAvailablePreset = (image: ImageSize): CropPreset =>
    CROP_PRESETS.find((preset) => isCropPresetAvailable(preset, image)) ??
    CROP_PRESETS[0];

/** 範囲の比率に合う比率。どれにも合わなければ null */
const presetOfCrop = (crop: PostCrop): CropPreset | null =>
    CROP_PRESETS.find((preset) => matchesRatio(crop, preset)) ?? null;

/**
 * 切り抜き画面を開いたときの状態。
 * 切り抜いていなければ、初期値の比率で拡大せず、画像の中央に置く。切り抜いてあれば、その範囲を再現する
 */
export const initialCropView = (
    image: ImageSize,
    crop: PostCrop | null,
): CropView => {
    const preset = crop ? presetOfCrop(crop) : null;
    if (crop && preset) {
        const largest = largestCropSizeOf(preset, image);
        return clampCropView(
            {
                presetId: preset.id,
                zoom: largest.width / crop.width,
                centerX: crop.x + crop.width / 2,
                centerY: crop.y + crop.height / 2,
            },
            image,
        );
    }
    return {
        presetId: firstAvailablePreset(image).id,
        zoom: 1,
        centerX: image.width / 2,
        centerY: image.height / 2,
    };
};

/**
 * 画面の状態を、保存する範囲 (整数の px) にする。
 * 短い辺を先に 720 px 以上の整数に丸め、長い辺は比率から決めるので、比率のずれは 1 px に収まる
 */
export const cropRectOf = (view: CropView, image: ImageSize): PostCrop => {
    const clamped = clampCropView(view, image);
    const preset = cropPresetOf(clamped.presetId);
    const size = cropSizeOf(clamped, image);
    const landscape = preset.width >= preset.height;
    // 横長なら高さ、縦長なら幅が短い辺
    const shortLimit = landscape ? image.height : image.width;
    const longLimit = landscape ? image.width : image.height;
    const longPerShort = landscape
        ? preset.width / preset.height
        : preset.height / preset.width;
    const short = Math.min(
        Math.max(
            Math.round(landscape ? size.height : size.width),
            MIN_CROP_SHORT_SIDE,
        ),
        shortLimit,
    );
    const long = Math.min(Math.round(short * longPerShort), longLimit);
    const width = landscape ? long : short;
    const height = landscape ? short : long;
    return {
        x: clamp(
            Math.round(clamped.centerX - width / 2),
            0,
            image.width - width,
        ),
        y: clamp(
            Math.round(clamped.centerY - height / 2),
            0,
            image.height - height,
        ),
        width,
        height,
    };
};

/** 範囲が画像全体か。画像全体なら、切り抜かない (null) として保存する */
export const isWholeImage = (crop: PostCrop, image: ImageSize): boolean =>
    crop.x === 0 &&
    crop.y === 0 &&
    crop.width === image.width &&
    crop.height === image.height;

/** 比率が preset から 1 px 以内か。|幅 - 高さ×比率| か |高さ - 幅÷比率| のどちらかが 1 以下 */
const matchesRatio = (
    { width, height }: Pick<PostCrop, "width" | "height">,
    preset: CropPreset,
): boolean =>
    // 整数のまま比べるため、両辺に比率の分母を掛けておく
    Math.abs(width * preset.height - height * preset.width) <=
    RATIO_TOLERANCE_PX * Math.max(preset.width, preset.height);

/**
 * 投稿で受け取った範囲を確かめる (設計 7.7)。
 * 整数で、画像の中に収まり、短い辺が 720 px 以上で、選べる比率から 1 px 以内であること
 */
export const isValidCrop = (crop: PostCrop, image: ImageSize): boolean => {
    const { x, y, width, height } = crop;
    if (![x, y, width, height].every(Number.isInteger)) {
        return false;
    }
    if (x < 0 || y < 0 || width <= 0 || height <= 0) {
        return false;
    }
    if (x + width > image.width || y + height > image.height) {
        return false;
    }
    if (Math.min(width, height) < MIN_CROP_SHORT_SIDE) {
        return false;
    }
    return CROP_PRESETS.some((preset) => matchesRatio(crop, preset));
};

/** D1 の 4 つの列から範囲を作る。どれかが null なら、切り抜かない (null) とする */
export const cropFromColumns = (row: {
    crop_x: number | null;
    crop_y: number | null;
    crop_width: number | null;
    crop_height: number | null;
}): PostCrop | null =>
    row.crop_x === null ||
    row.crop_y === null ||
    row.crop_width === null ||
    row.crop_height === null
        ? null
        : {
              x: row.crop_x,
              y: row.crop_y,
              width: row.crop_width,
              height: row.crop_height,
          };

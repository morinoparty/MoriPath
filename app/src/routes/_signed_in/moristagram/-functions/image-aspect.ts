import type { PostCrop } from "../../../../lib/moristagram/post-crop";

// 写真の縦横比 (幅 / 高さ) の範囲。縦は 4:5 まで、横は 2:1 まで出し、それより極端な写真は中央で切り抜く
const MIN_IMAGE_ASPECT = 4 / 5;
const MAX_IMAGE_ASPECT = 2;

/**
 * 一覧と詳細で写真を出す縦横比。切り抜いてあればその範囲の比率、無ければ元の比率を使い、
 * 極端なものだけ範囲に収める
 */
export const feedImageAspectOf = ({
    width,
    height,
    crop,
}: {
    width: number;
    height: number;
    crop?: PostCrop | null;
}): number => {
    const shown = crop ?? { width, height };
    return Math.min(
        Math.max(shown.width / shown.height, MIN_IMAGE_ASPECT),
        MAX_IMAGE_ASPECT,
    );
};

// 写真の縦横比 (幅 / 高さ) の範囲。縦は 2:3 まで、横は 2:1 まで出し、それより極端な写真は中央で切り抜く
const MIN_IMAGE_ASPECT = 2 / 3;
const MAX_IMAGE_ASPECT = 2;

/** 一覧と詳細で写真を出す縦横比。元の比率のまま、極端なものだけ範囲に収める */
export const feedImageAspectOf = ({
    width,
    height,
}: {
    width: number;
    height: number;
}): number =>
    Math.min(Math.max(width / height, MIN_IMAGE_ASPECT), MAX_IMAGE_ASPECT);

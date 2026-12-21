// 「ほかの写真」の 2 列の石積み (masonry)。DOM を測らず、写真の縦横比だけから並べ方を決める。
// 高さは列の幅を 1 とした値で持ち、画面の幅が変わっても同じ並びになる

/** 1 枚の置き場所 */
export interface MasonryTile {
    /** 渡した縦横比の配列での位置 */
    index: number;
    /** 列の幅を 1 とした高さ。各列の最後の 1 枚は、下端をそろえるために伸ばすか縮めてある */
    height: number;
}

// 最後の 1 枚を縮めるときに残す、元の高さの割合。これより縮めると写真が細くなりすぎる
const MIN_LAST_TILE_SCALE = 0.6;
// そろえる高さを探すときの、範囲を 3 つに分けて狭める回数 (範囲は 1 回で 2/3 になる)
const SEARCH_STEPS = 60;

/**
 * 縦横比 (幅 / 高さ) の写真を、渡した順にいちばん低い列へ積み、列の高さをそろえる。
 * 各列の最後の 1 枚を伸ばすか縮めて合わせ、いちばん大きく伸び縮みする 1 枚の割合が最小になる高さにそろえる
 * (伸ばす列と縮める列で、切り抜かれる量を釣り合わせる)。
 * ただし、元の高さの MIN_LAST_TILE_SCALE より縮めない。写真が列の数より少なければ、列を減らす
 */
export const layoutMasonry = (
    aspects: readonly number[],
    maxColumns = 2,
): MasonryTile[][] => {
    const columnCount = Math.min(maxColumns, aspects.length);
    const columns: MasonryTile[][] = Array.from(
        { length: columnCount },
        () => [],
    );
    const heights = Array.from({ length: columnCount }, () => 0);
    for (const [index, aspect] of aspects.entries()) {
        // 同じ高さなら左の列に積む
        const column = heights.indexOf(Math.min(...heights));
        const height = 1 / aspect;
        columns[column].push({ index, height });
        heights[column] += height;
    }
    if (columnCount === 0) {
        return [];
    }
    const lastHeights = columns.map((tiles) => tiles.at(-1)?.height ?? 0);
    // 高さを target にそろえたときの、最後の 1 枚の伸び縮みの大きさ (2 倍と 1/2 倍を同じ大きさとみる) の最大
    const distortionAt = (target: number) =>
        Math.max(
            ...lastHeights.map((last, column) =>
                Math.abs(Math.log((target - heights[column] + last) / last)),
            ),
        );
    // 各列の最後の 1 枚を、元の高さの MIN_LAST_TILE_SCALE より縮めない高さから、いちばん高い列までを探す。
    // 列ごとの伸び縮みは、そろえる高さに対して谷が 1 つの形なので、その最大も谷が 1 つになる
    let low = Math.max(
        ...lastHeights.map(
            (last, column) =>
                heights[column] - last * (1 - MIN_LAST_TILE_SCALE),
        ),
    );
    let high = Math.max(low, ...heights);
    for (let step = 0; step < SEARCH_STEPS; step += 1) {
        const lower = low + (high - low) / 3;
        const upper = high - (high - low) / 3;
        if (distortionAt(lower) <= distortionAt(upper)) {
            high = upper;
        } else {
            low = lower;
        }
    }
    const target = (low + high) / 2;
    return columns.map((tiles, column) =>
        tiles.map((tile, position) =>
            position === tiles.length - 1
                ? { ...tile, height: tile.height + target - heights[column] }
                : tile,
        ),
    );
};

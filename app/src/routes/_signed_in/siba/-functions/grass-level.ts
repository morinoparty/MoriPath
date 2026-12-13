import type { GrassLevel } from "../-types/playtime";

/**
 * 2 時間のブロックのプレイ時間 (0〜120 分) を芝の濃さにする。
 * 30 分ごとに 1 段ずつ濃くする
 */
export const blockGrassLevel = (minutes: number): GrassLevel => {
    if (minutes <= 0) return 0;
    if (minutes <= 30) return 1;
    if (minutes <= 60) return 2;
    if (minutes <= 90) return 3;
    return 4;
};

/**
 * 1 日のプレイ時間を芝の濃さにする。
 * 1 時間未満・3 時間未満・5 時間未満・5 時間以上で分ける
 */
export const dayGrassLevel = (minutes: number): GrassLevel => {
    if (minutes <= 0) return 0;
    if (minutes < 60) return 1;
    if (minutes < 180) return 2;
    if (minutes < 300) return 3;
    return 4;
};

/** 凡例に並べる濃さ (薄い順) */
export const GRASS_LEVELS: readonly GrassLevel[] = [0, 1, 2, 3, 4];

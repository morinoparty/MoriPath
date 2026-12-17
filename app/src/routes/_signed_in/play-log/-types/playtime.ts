import { z } from "zod";

/** moripautils の GET /me/playtime の 1 件 (1 ブロックまたは 1 日分) */
export const playtimeEntrySchema = z.object({
    /** granularity=block では UTC の ISO 8601、granularity=day では JST の日付 (yyyy-MM-dd) */
    start: z.string(),
    /** プレイ時間 (分)。5 分の窓の数 × 5 */
    minutes: z.number().int().nonnegative(),
});

/** moripautils の GET /me/playtime の応答。プレイ時間が 0 のブロック・日は entries に含まれない */
export const playtimeResponseSchema = z.object({
    playerUuid: z.string(),
    /** 絞り込んだサーバー。すべてのサーバーを合わせたときは null (省略されることもある) */
    server: z.string().nullish(),
    /** 最初の日 (JST の yyyy-MM-dd、含む) */
    from: z.string(),
    /** 最後の日 (JST の yyyy-MM-dd、含む) */
    to: z.string(),
    granularity: z.enum(["block", "day"]),
    totalMinutes: z.number().int().nonnegative(),
    entries: z.array(playtimeEntrySchema),
});

export type PlaytimeResponse = z.infer<typeof playtimeResponseSchema>;

/** グラフの濃さ。0 は遊んでいない、4 がいちばん濃い */
export type GrassLevel = 0 | 1 | 2 | 3 | 4;

/** 1 週間のグラフの 1 日 (列) */
export interface WeekGrassDay {
    /** JST の日付 (yyyy-MM-dd) */
    date: string;
    /** 0 = 日曜 … 6 = 土曜 */
    weekday: number;
    /** 2 時間ごとの 12 ブロックのプレイ時間 (分)。0:00 JST のブロックから順に並ぶ */
    blockMinutes: number[];
}

/** 1 週間 × 2 時間ごとのグラフ */
export interface WeekGrass {
    /** 古い日から順に並んだ 7 日分 */
    days: WeekGrassDay[];
    totalMinutes: number;
}

/** 1 年のグラフの 1 マス (1 日) */
export interface YearGrassCell {
    /** JST の日付 (yyyy-MM-dd) */
    date: string;
    minutes: number;
}

/** 1 年のグラフの 1 列 (日曜から土曜までの 1 週間) */
export interface YearGrassWeek {
    /** 日曜から順に 7 マス。期間の外のマスは null */
    cells: (YearGrassCell | null)[];
    /** この週に月の 1 日が入っていれば、その月 (1〜12)。列の上に月の見出しを出す */
    monthLabel: number | null;
}

/** GitHub のコントリビューショングラフのような、1 年 × 1 日ごとのグラフ */
export interface YearGrass {
    /** 古い週から順に並んだ列 */
    weeks: YearGrassWeek[];
    totalMinutes: number;
    /** 1 分でも遊んだ日の数 */
    playedDays: number;
}

/** /play-log で出す自分のプレイ時間 */
export interface MyPlaytime {
    week: WeekGrass;
    year: YearGrass;
}

import { toWeekGrass } from "@/routes/_signed_in/play-log/-functions/to-week-grass";
import { toYearGrass } from "@/routes/_signed_in/play-log/-functions/to-year-grass";
import type {
    MyPlaytime,
    PlaytimeResponse,
} from "@/routes/_signed_in/play-log/-types/playtime";

// 見本の「今日」。2026-12-14 (月) を最後の日にする
const TODAY = "2026-12-14";
const WEEK_FROM = "2026-12-08";
const YEAR_FROM = "2025-12-15";
const DAY_MS = 24 * 60 * 60 * 1000;

/** 見本のたびに同じ値になるよう、種から決まる乱数を使う */
const createRandom = (seed: number) => {
    let state = seed;
    return () => {
        state = (state * 16807) % 2147483647;
        return state / 2147483647;
    };
};

/** 夜に多く遊ぶプレイヤーの 2 時間ごとのプレイ時間 (API と同じく 0 分のブロックは含めない) */
const sampleWeekResponse = (): PlaytimeResponse => {
    const random = createRandom(7);
    // 0:00 JST から 2 時間ごとの、遊びやすさの目安 (0〜1)
    const eveningWeight = [
        0.2, 0.05, 0, 0, 0, 0.1, 0.2, 0.3, 0.3, 0.6, 0.9, 0.7,
    ];
    const entries = Array.from({ length: 7 }, (_, dayIndex) =>
        eveningWeight.flatMap((weight, blockIndex) => {
            const minutes = Math.round((random() * weight * 120) / 5) * 5;
            if (minutes === 0) return [];
            // JST のブロックの始まりを UTC の ISO 8601 にする
            const start = new Date(
                Date.parse(`${WEEK_FROM}T00:00:00+09:00`) +
                    dayIndex * DAY_MS +
                    blockIndex * 2 * 60 * 60 * 1000,
            ).toISOString();
            return [{ start: start.replace(".000Z", "Z"), minutes }];
        }),
    ).flat();
    return {
        playerUuid: "0ccac2d8-368e-5229-9d9b-80455c5ed79c",
        server: null,
        from: WEEK_FROM,
        to: TODAY,
        granularity: "block",
        totalMinutes: entries.reduce((sum, entry) => sum + entry.minutes, 0),
        entries,
    };
};

/** 週末に長く遊ぶプレイヤーの 1 日ごとのプレイ時間 (0 分の日は含めない) */
const sampleYearResponse = (): PlaytimeResponse => {
    const random = createRandom(42);
    const entries = Array.from({ length: 365 }, (_, index) => {
        const date = new Date(
            Date.parse(`${YEAR_FROM}T00:00:00Z`) + index * DAY_MS,
        );
        const weekend = date.getUTCDay() === 0 || date.getUTCDay() === 6;
        const roll = random();
        // 4 割ほどの日は遊ばない
        if (roll < 0.4) return null;
        const minutes = Math.round((roll * (weekend ? 480 : 240)) / 5) * 5;
        return { start: date.toISOString().slice(0, 10), minutes };
    }).filter((entry) => entry !== null);
    return {
        playerUuid: "0ccac2d8-368e-5229-9d9b-80455c5ed79c",
        server: null,
        from: YEAR_FROM,
        to: TODAY,
        granularity: "day",
        totalMinutes: entries.reduce((sum, entry) => sum + entry.minutes, 0),
        entries,
    };
};

export const samplePlaytime: MyPlaytime = {
    week: toWeekGrass(sampleWeekResponse()),
    year: toYearGrass(sampleYearResponse()),
};

/** まだ一度も遊んでいないプレイヤー (どの期間も entries が空) */
export const emptyPlaytime: MyPlaytime = {
    week: toWeekGrass({
        ...sampleWeekResponse(),
        totalMinutes: 0,
        entries: [],
    }),
    year: toYearGrass({
        ...sampleYearResponse(),
        totalMinutes: 0,
        entries: [],
    }),
};

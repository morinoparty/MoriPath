import type {
    PlaytimeResponse,
    YearGrass,
    YearGrassCell,
    YearGrassWeek,
} from "../-types/playtime";
import { listDates, monthDayOf, weekdayOf } from "./jst-date";

const DAYS_PER_WEEK = 7;

/** granularity=day の応答を、週 (列) × 曜日 (行、日曜から) のグラフにする */
export const toYearGrass = (response: PlaytimeResponse): YearGrass => {
    const minutesByDate = new Map(
        response.entries.map((entry) => [entry.start, entry.minutes]),
    );
    const cells: (YearGrassCell | null)[] = listDates(
        response.from,
        response.to,
    ).map((date) => ({ date, minutes: minutesByDate.get(date) ?? 0 }));

    // 最初の列が日曜から始まるよう、期間より前の曜日を空きマスで埋める
    const leading = weekdayOf(response.from);
    const padded = [...Array.from({ length: leading }, () => null), ...cells];
    // 最後の列も 7 マスにそろえる
    while (padded.length % DAYS_PER_WEEK !== 0) {
        padded.push(null);
    }

    const weeks: YearGrassWeek[] = [];
    for (let start = 0; start < padded.length; start += DAYS_PER_WEEK) {
        const weekCells = padded.slice(start, start + DAYS_PER_WEEK);
        // 月の 1 日が入っている列にだけ、その月の見出しを付ける
        const firstOfMonth = weekCells.find(
            (cell) => cell && monthDayOf(cell.date).day === 1,
        );
        weeks.push({
            cells: weekCells,
            monthLabel: firstOfMonth
                ? monthDayOf(firstOfMonth.date).month
                : null,
        });
    }

    return {
        weeks,
        totalMinutes: response.totalMinutes,
        playedDays: response.entries.filter((entry) => entry.minutes > 0)
            .length,
    };
};

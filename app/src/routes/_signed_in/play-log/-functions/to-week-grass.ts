import type { PlaytimeResponse, WeekGrass } from "../-types/playtime";
import { BLOCKS_PER_DAY, listDates, toJstBlock, weekdayOf } from "./jst-date";

/** granularity=block の応答を、日 (列) × 2 時間のブロック (行) のグラフにする */
export const toWeekGrass = (response: PlaytimeResponse): WeekGrass => {
    // 応答の from / to から日を並べ、サーバーとブラウザの時計に左右されないようにする
    const days = listDates(response.from, response.to).map((date) => ({
        date,
        weekday: weekdayOf(date),
        blockMinutes: Array.from({ length: BLOCKS_PER_DAY }, () => 0),
    }));
    const dayByDate = new Map(days.map((day) => [day.date, day]));

    for (const entry of response.entries) {
        const { date, blockIndex } = toJstBlock(entry.start);
        // 期間の外のブロックは来ないはずだが、来ても捨てる
        const day = dayByDate.get(date);
        if (day) {
            day.blockMinutes[blockIndex] += entry.minutes;
        }
    }

    return { days, totalMinutes: response.totalMinutes };
};

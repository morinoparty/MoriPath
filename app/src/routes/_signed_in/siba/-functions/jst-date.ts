// JST は夏時間が無いので、UTC に 9 時間足すだけで JST の暦と時刻が求まる
const JST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
/** 1 ブロックの長さ (時間)。moripautils は JST の 0:00 から 2 時間ごとにブロックを区切る */
export const BLOCK_HOURS = 2;
/** 1 日のブロックの数 */
export const BLOCKS_PER_DAY = 24 / BLOCK_HOURS;

/** yyyy-MM-dd を、その日の 0:00 UTC のエポックミリ秒にする (日付の計算にだけ使う) */
const toEpochDay = (date: string): number => Date.parse(`${date}T00:00:00Z`);

/** エポックミリ秒を、UTC の暦の yyyy-MM-dd にする */
const toDateString = (epochMs: number): string =>
    new Date(epochMs).toISOString().slice(0, 10);

/** 時刻 now の JST の日付 (yyyy-MM-dd) */
export const todayInJst = (now: Date): string =>
    toDateString(now.getTime() + JST_OFFSET_MS);

/** date の days 日後 (負なら前) の日付 */
export const addDays = (date: string, days: number): string =>
    toDateString(toEpochDay(date) + days * DAY_MS);

/** date の曜日。0 = 日曜 … 6 = 土曜 */
export const weekdayOf = (date: string): number =>
    new Date(toEpochDay(date)).getUTCDay();

/** date の月 (1〜12) と日 */
export const monthDayOf = (date: string): { month: number; day: number } => {
    const [, month, day] = date.split("-").map(Number);
    return { month, day };
};

/** from から to まで (両端を含む) の日付を古い順に並べる */
export const listDates = (from: string, to: string): string[] => {
    const count = Math.round((toEpochDay(to) - toEpochDay(from)) / DAY_MS) + 1;
    return Array.from({ length: Math.max(0, count) }, (_, index) =>
        addDays(from, index),
    );
};

/** ブロックの開始時刻 (UTC の ISO 8601) を、JST の日付とその日のブロック番号 (0〜11) にする */
export const toJstBlock = (
    startIso: string,
): { date: string; blockIndex: number } => {
    const jst = new Date(Date.parse(startIso) + JST_OFFSET_MS);
    return {
        date: jst.toISOString().slice(0, 10),
        blockIndex: Math.floor(jst.getUTCHours() / BLOCK_HOURS),
    };
};

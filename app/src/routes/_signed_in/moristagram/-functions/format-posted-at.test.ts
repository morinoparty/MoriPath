import { describe, expect, test } from "vite-plus/test";
import { formatPostedAt, postedAtIso } from "./format-posted-at";

/** UTC の年月日時分を UNIX 秒にする */
const utcSeconds = (
    year: number,
    month: number,
    day: number,
    hour: number,
    minute: number,
) => Date.UTC(year, month - 1, day, hour, minute) / 1000;

describe("formatPostedAt", () => {
    test("日本時間の「12月22日 18:30」にする", () => {
        expect(formatPostedAt(utcSeconds(2026, 12, 22, 9, 30))).toBe(
            "12月22日 18:30",
        );
    });

    test("UTC の 15:00 は、日本時間では次の日の 0 時になる (年をまたぐときも)", () => {
        expect(formatPostedAt(utcSeconds(2026, 12, 31, 14, 59))).toBe(
            "12月31日 23:59",
        );
        expect(formatPostedAt(utcSeconds(2026, 12, 31, 15, 0))).toBe(
            "1月1日 00:00",
        );
    });

    test("月と日は 0 で埋めず、時と分は 2 桁にそろえる", () => {
        expect(formatPostedAt(utcSeconds(2027, 1, 1, 23, 5))).toBe(
            "1月2日 08:05",
        );
    });
});

describe("postedAtIso", () => {
    test("機械向けには UTC の ISO-8601 を返す", () => {
        expect(postedAtIso(utcSeconds(2026, 12, 22, 9, 30))).toBe(
            "2026-12-22T09:30:00.000Z",
        );
    });
});

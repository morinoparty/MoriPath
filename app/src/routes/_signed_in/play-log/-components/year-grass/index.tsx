import { css, sva } from "../../../../../../styled-system/css";
import { formatDuration } from "../../-functions/format-duration";
import { dayGrassLevel } from "../../-functions/grass-level";
import { monthDayOf } from "../../-functions/jst-date";
import type { YearGrass as YearGrassData } from "../../-types/playtime";
import { GrassCell } from "../grass-cell";

/** 曜日の見出し。GitHub と同じく、日曜から始まる行のうち月・水・金だけに出す */
const WEEKDAY_LABELS = ["", "月", "", "水", "", "金", ""];

const yearGrassStyle = sva({
    slots: [
        "root",
        "weekdays",
        "weekdayLabel",
        "scroller",
        "week",
        "monthLabel",
        "empty",
    ],
    base: {
        root: {
            display: "flex",
            gap: "1",
        },
        weekdays: {
            // 曜日の見出しは横にスクロールさせず、左に残す
            display: "grid",
            gridTemplateRows: "14px repeat(7, 11px)",
            rowGap: "3px",
            flexShrink: 0,
            width: "16px",
        },
        weekdayLabel: {
            fontSize: "9px",
            fontWeight: "medium",
            lineHeight: "11px",
            color: "colorPalette.fg.muted",
        },
        scroller: {
            // 新しい週を右端に置き、開いた時点で右端 (今日) が見えるよう逆向きに並べる
            display: "flex",
            flexDirection: "row-reverse",
            gap: "3px",
            overflowX: "auto",
            minWidth: "0",
            // スクロールバーで格子が詰まって見えないよう、下に少し空ける
            paddingBottom: "1",
            scrollbarWidth: "thin",
        },
        week: {
            display: "grid",
            gridTemplateRows: "14px repeat(7, 11px)",
            rowGap: "3px",
            flexShrink: 0,
            width: "11px",
        },
        monthLabel: {
            // 見出しは列の幅をはみ出して右へ伸ばす
            fontSize: "9px",
            fontWeight: "medium",
            lineHeight: "11px",
            whiteSpace: "nowrap",
            color: "colorPalette.fg.muted",
        },
        empty: {
            width: "11px",
            height: "11px",
        },
    },
});

export interface YearGrassProps {
    year: YearGrassData;
}

/** 1 年のグラフ。列が週 (日曜はじまり)、1 マスが 1 日。横にスクロールし、最初は今日の週を見せる */
export const YearGrass = ({ year }: YearGrassProps) => {
    const classes = yearGrassStyle();
    return (
        <>
            {/* 格子は見た目だけにし、読み上げには合計とログイン日数だけを伝える */}
            <p className={css({ srOnly: true })}>
                この1年のプレイ時間: 合計{formatDuration(year.totalMinutes)}、
                {year.playedDays}日ログイン
            </p>
            <div className={classes.root} aria-hidden="true">
                <div className={classes.weekdays}>
                    {/* 月の見出しの段の分を空ける */}
                    <span />
                    {WEEKDAY_LABELS.map((label, index) => (
                        // oxlint-disable-next-line react/no-array-index-key -- 曜日の並びは変わらない
                        <span key={index} className={classes.weekdayLabel}>
                            {label}
                        </span>
                    ))}
                </div>
                <div className={classes.scroller}>
                    {/* row-reverse で並べるため、新しい週から順に置く */}
                    {[...year.weeks].reverse().map((week) => {
                        const firstDate = week.cells.find(Boolean)?.date;
                        return (
                            <div key={firstDate} className={classes.week}>
                                <span className={classes.monthLabel}>
                                    {week.monthLabel
                                        ? `${week.monthLabel}月`
                                        : ""}
                                </span>
                                {week.cells.map((cell, index) => {
                                    if (!cell) {
                                        return (
                                            <span
                                                // oxlint-disable-next-line react/no-array-index-key -- 空きマスは曜日の位置で区別する
                                                key={index}
                                                className={classes.empty}
                                            />
                                        );
                                    }
                                    const { month, day } = monthDayOf(
                                        cell.date,
                                    );
                                    return (
                                        <GrassCell
                                            key={cell.date}
                                            level={dayGrassLevel(cell.minutes)}
                                            size="year"
                                            title={`${month}/${day} ${formatDuration(cell.minutes)}`}
                                        />
                                    );
                                })}
                            </div>
                        );
                    })}
                </div>
            </div>
        </>
    );
};

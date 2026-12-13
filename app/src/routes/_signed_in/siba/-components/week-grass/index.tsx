import { Fragment } from "react";
import { css, sva } from "../../../../../../styled-system/css";
import { formatDuration } from "../../-functions/format-duration";
import { blockGrassLevel } from "../../-functions/grass-level";
import { BLOCK_HOURS, monthDayOf } from "../../-functions/jst-date";
import type { WeekGrass as WeekGrassData } from "../../-types/playtime";
import { GrassCell } from "../grass-cell";

const WEEKDAY_LABELS = ["日", "月", "火", "水", "木", "金", "土"];
/** 時刻の見出しを出す間隔 (ブロック数)。6 時間ごとに出して詰まりすぎないようにする */
const HOUR_LABEL_EVERY = 3;

const weekGrassStyle = sva({
    slots: ["grid", "hourLabel", "dayLabel", "weekday", "dayNumber"],
    base: {
        grid: {
            // 左端の日付の見出し + 12 ブロック分の列。行は時刻の見出しの段と 7 日
            display: "grid",
            gridTemplateColumns: "40px repeat(12, minmax(0, 1fr))",
            gap: "1",
            alignItems: "center",
        },
        hourLabel: {
            // 見出しはブロックの左端に合わせ、右のマスへはみ出して書く
            fontSize: "10px",
            fontWeight: "medium",
            whiteSpace: "nowrap",
            color: "colorPalette.fg.muted",
            fontVariantNumeric: "tabular-nums",
        },
        dayLabel: {
            display: "flex",
            alignItems: "baseline",
            gap: "1",
            color: "colorPalette.fg",
            // 今日の行は見出しをパレットの色で目立たせる
            "&[data-today]": {
                color: "colorPalette.fg.accent",
            },
        },
        weekday: {
            fontSize: "11px",
            fontWeight: "medium",
            color: "colorPalette.fg.muted",
            "[data-today] &": {
                color: "inherit",
            },
        },
        dayNumber: {
            fontSize: "13px",
            fontWeight: "medium",
            fontVariantNumeric: "tabular-nums",
            "[data-today] &": {
                fontWeight: "bold",
            },
        },
    },
});

export interface WeekGrassProps {
    week: WeekGrassData;
}

/** 1 週間の芝。行が日 (古い日が上、今日が下)、列が JST の 2 時間ごとのブロック (0 時が左) */
export const WeekGrass = ({ week }: WeekGrassProps) => {
    const classes = weekGrassStyle();
    const blockCount = week.days[0]?.blockMinutes.length ?? 0;
    const lastIndex = week.days.length - 1;
    return (
        <>
            {/* 格子は見た目だけにし、読み上げには合計だけを伝える */}
            <p className={css({ srOnly: true })}>
                この1週間のプレイ時間: 合計{formatDuration(week.totalMinutes)}
            </p>
            <div className={classes.grid} aria-hidden="true">
                {/* 左上の角は空ける */}
                <span />
                {Array.from({ length: blockCount }, (_, blockIndex) => {
                    const hour = blockIndex * BLOCK_HOURS;
                    return (
                        <span key={hour} className={classes.hourLabel}>
                            {blockIndex % HOUR_LABEL_EVERY === 0
                                ? `${hour}時`
                                : ""}
                        </span>
                    );
                })}
                {week.days.map((day, index) => {
                    const { month, day: dayOfMonth } = monthDayOf(day.date);
                    return (
                        <Fragment key={day.date}>
                            <span
                                className={classes.dayLabel}
                                data-today={
                                    index === lastIndex ? "" : undefined
                                }
                            >
                                <span className={classes.dayNumber}>
                                    {dayOfMonth}
                                </span>
                                <span className={classes.weekday}>
                                    {WEEKDAY_LABELS[day.weekday]}
                                </span>
                            </span>
                            {day.blockMinutes.map((minutes, blockIndex) => {
                                const hour = blockIndex * BLOCK_HOURS;
                                return (
                                    <GrassCell
                                        key={hour}
                                        level={blockGrassLevel(minutes)}
                                        size="week"
                                        title={`${month}/${dayOfMonth} ${hour}時〜 ${formatDuration(minutes)}`}
                                    />
                                );
                            })}
                        </Fragment>
                    );
                })}
            </div>
        </>
    );
};

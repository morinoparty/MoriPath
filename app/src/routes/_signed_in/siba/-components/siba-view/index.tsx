import { Button, Stat } from "@morinoparty/chlorophyll-react/components";
import { RotateCw } from "lucide-react";
import type { ReactNode } from "react";
import { css, sva } from "../../../../../../styled-system/css";
import { toDurationStat } from "../../-functions/format-duration";
import { monthDayOf } from "../../-functions/jst-date";
import type { MyPlaytime } from "../../-types/playtime";
import { GrassLegend } from "../grass-legend";
import { WeekGrass } from "../week-grass";
import { YearGrass } from "../year-grass";

const sibaViewStyle = sva({
    slots: [
        "root",
        "heading",
        "title",
        "lead",
        "card",
        "section",
        "sectionHeader",
        "sectionTitle",
        "sectionMeta",
        "notice",
        "noticeText",
    ],
    base: {
        root: {
            display: "flex",
            flexDirection: "column",
            gap: "5",
            paddingX: "6",
            paddingTop: "calc(env(safe-area-inset-top) + {spacing.6})",
        },
        heading: {
            display: "flex",
            flexDirection: "column",
            gap: "1",
        },
        title: {
            fontSize: "24px",
            fontWeight: "bold",
            lineHeight: "1.5",
            color: "colorPalette.fg",
        },
        lead: {
            textStyle: "sm",
            color: "colorPalette.fg.muted",
        },
        card: {
            // 枠線と影を持たない面のカード
            display: "flex",
            flexDirection: "column",
            gap: "2",
            bg: "colorPalette.surface",
            borderRadius: "panel",
            padding: "4",
        },
        section: {
            display: "flex",
            flexDirection: "column",
            gap: "3",
        },
        sectionHeader: {
            display: "flex",
            alignItems: "center",
            gap: "3",
        },
        sectionTitle: {
            // マイページのセクション見出しとそろえる
            flex: "1",
            fontSize: "18px",
            fontWeight: "bold",
            lineHeight: "1.5",
            color: "colorPalette.fg",
        },
        sectionMeta: {
            textStyle: "sm",
            color: "colorPalette.fg.muted",
            fontVariantNumeric: "tabular-nums",
        },
        notice: {
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "3",
            paddingY: "16",
            textAlign: "center",
        },
        noticeText: {
            textStyle: "sm",
            color: "colorPalette.fg.muted",
        },
    },
});

type SibaViewClasses = ReturnType<typeof sibaViewStyle>;

// <dl> では dt (ラベル) を dd (値) より前に書く必要があるため、見た目だけ値を上に出す (マイページの数値と同じ)
const statRootStyle = css({ flexDirection: "column-reverse" });

interface SectionProps {
    title: string;
    meta: string;
    classes: SibaViewClasses;
    children: ReactNode;
}

/** 見出しと、芝を載せるカード */
const Section = ({ title, meta, classes, children }: SectionProps) => (
    <section className={classes.section}>
        <div className={classes.sectionHeader}>
            <h2 className={classes.sectionTitle}>{title}</h2>
            <span className={classes.sectionMeta}>{meta}</span>
        </div>
        <div className={classes.card}>{children}</div>
    </section>
);

/** 「12/8 – 12/14」のような期間の表記 */
const formatRange = (from: string, to: string): string => {
    const start = monthDayOf(from);
    const end = monthDayOf(to);
    return `${start.month}/${start.day} – ${end.month}/${end.day}`;
};

interface SummaryProps {
    playtime: MyPlaytime;
    classes: SibaViewClasses;
}

/** 1 週間と 1 年の合計、ログイン日数を 1 枚のカードに並べる */
const Summary = ({ playtime, classes }: SummaryProps) => {
    const items = [
        {
            key: "week",
            label: "この1週間",
            ...toDurationStat(playtime.week.totalMinutes),
        },
        {
            key: "year",
            label: "この1年",
            ...toDurationStat(playtime.year.totalMinutes),
        },
        {
            key: "days",
            label: "ログイン日数",
            value: playtime.year.playedDays,
            unit: "日",
        },
    ];
    return (
        <div className={classes.card}>
            <Stat.Group size="sm" align="center">
                {items.map((item) => (
                    <Stat.Root key={item.key} className={statRootStyle}>
                        <Stat.Label>{item.label}</Stat.Label>
                        <Stat.Value>
                            {/* SSR とブラウザで桁区切りがずれないよう、ロケールを固定する */}
                            {item.value.toLocaleString("ja-JP")}
                            <Stat.Unit>{item.unit}</Stat.Unit>
                        </Stat.Value>
                    </Stat.Root>
                ))}
            </Stat.Group>
        </div>
    );
};

export interface SibaViewProps {
    /** 自分のプレイ時間。取得できなかったときは null */
    playtime: MyPlaytime | null;
    /** 再読み込みボタンを押したとき。ルートでは router.invalidate() で loader を取り直す */
    onRetry: () => void;
}

/** プレイ時間の芝のページ。1 週間 × 2 時間ごとの芝と、1 年 × 1 日ごとの芝を並べる */
export const SibaView = ({ playtime, onRetry }: SibaViewProps) => {
    const classes = sibaViewStyle();
    const firstDay = playtime?.week.days[0]?.date;
    const lastDay = playtime?.week.days.at(-1)?.date;
    return (
        <div className={classes.root}>
            <div className={classes.heading}>
                <h1 className={classes.title}>プレイの芝</h1>
                <p className={classes.lead}>
                    サーバーにいた時間を 5 分ごとに記録しています
                </p>
            </div>
            {playtime ? (
                <>
                    <Summary playtime={playtime} classes={classes} />
                    <Section
                        title="この1週間"
                        meta={
                            firstDay && lastDay
                                ? formatRange(firstDay, lastDay)
                                : ""
                        }
                        classes={classes}
                    >
                        <WeekGrass week={playtime.week} />
                        <GrassLegend note="1マス = 2時間" />
                    </Section>
                    <Section
                        title="この1年"
                        meta={`${playtime.year.playedDays}日ログイン`}
                        classes={classes}
                    >
                        <YearGrass year={playtime.year} />
                        <GrassLegend note="1マス = 1日" />
                    </Section>
                </>
            ) : (
                // 空の芝と区別できるよう、取れなかったときは再読み込みを促す
                <div className={classes.notice} role="alert">
                    <p className={classes.noticeText}>
                        プレイ時間を読み込めませんでした
                    </p>
                    <Button intent="secondary" onClick={onRetry}>
                        <RotateCw size={16} aria-hidden />
                        再読み込み
                    </Button>
                </div>
            )}
        </div>
    );
};

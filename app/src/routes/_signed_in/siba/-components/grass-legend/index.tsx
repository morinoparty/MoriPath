import { sva } from "../../../../../../styled-system/css";
import { GRASS_LEVELS } from "../../-functions/grass-level";
import { GrassCell } from "../grass-cell";

const grassLegendStyle = sva({
    slots: ["root", "note", "scale", "label"],
    base: {
        root: {
            display: "flex",
            alignItems: "center",
            gap: "2",
        },
        note: {
            // 左に 1 マスの長さ、右に濃さの目安を置く
            flex: "1",
            fontSize: "11px",
            fontWeight: "medium",
            color: "colorPalette.fg.muted",
        },
        scale: {
            display: "flex",
            alignItems: "center",
            gap: "1",
        },
        label: {
            fontSize: "11px",
            fontWeight: "medium",
            color: "colorPalette.fg.muted",
        },
    },
});

export interface GrassLegendProps {
    /** 1 マスが表す長さ (例: 「1マス = 2時間」) */
    note: string;
}

/** 芝の凡例。1 マスの長さと、薄い (少) から濃い (多) までの段階を並べる */
export const GrassLegend = ({ note }: GrassLegendProps) => {
    const classes = grassLegendStyle();
    return (
        <div className={classes.root}>
            <span className={classes.note}>{note}</span>
            <span className={classes.scale} aria-hidden="true">
                <span className={classes.label}>少</span>
                {GRASS_LEVELS.map((level) => (
                    <GrassCell key={level} level={level} size="legend" />
                ))}
                <span className={classes.label}>多</span>
            </span>
        </div>
    );
};

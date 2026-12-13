import {
    cva,
    type RecipeVariantProps,
} from "../../../../../../styled-system/css";
import type { GrassLevel } from "../../-types/playtime";

/** 芝の 1 マス。濃さはパレットの段階を飛ばしながら上げ、5 段がはっきり見分けられるようにする */
export const grassCellStyle = cva({
    base: {
        display: "block",
        flexShrink: 0,
    },
    variants: {
        level: {
            0: { bg: "colorPalette.3" },
            1: { bg: "colorPalette.6" },
            2: { bg: "colorPalette.8" },
            3: { bg: "colorPalette.9" },
            4: { bg: "colorPalette.12" },
        },
        size: {
            // 1 週間の芝: 列の幅いっぱいに伸ばす、正方形に近いマス
            week: { width: "100%", height: "20px", borderRadius: "4px" },
            // 1 年の芝と凡例: 小さな正方形
            year: { width: "11px", height: "11px", borderRadius: "2px" },
            legend: { width: "10px", height: "10px", borderRadius: "2px" },
        },
    },
});

type GrassCellVariants = NonNullable<RecipeVariantProps<typeof grassCellStyle>>;

export interface GrassCellProps {
    level: GrassLevel;
    size: NonNullable<GrassCellVariants["size"]>;
    /** ホバーで出す説明 (日付やプレイ時間) */
    title?: string;
}

/** 芝の 1 マス。読み上げは格子全体の説明に任せ、マスは見た目だけにする */
export const GrassCell = ({ level, size, title }: GrassCellProps) => (
    <span
        className={grassCellStyle({ level, size })}
        title={title}
        aria-hidden="true"
    />
);

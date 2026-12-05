import { Stat } from "@morinoparty/chlorophyll-react/components";
import { Link } from "@tanstack/react-router";
import { ChevronRight, ExternalLink } from "lucide-react";
import { sva } from "../../../../../styled-system/css";
import { InlineSkeleton } from "../../../../components/skeleton";

const balanceTileStyle = sva({
    slots: ["link", "root", "label", "indicator", "value", "srOnly"],
    base: {
        // タイル全体を押せるようにする。押したときの面の変化は root に付ける
        link: {
            flex: "1",
            display: "flex",
            flexDirection: "column",
            color: "inherit",
            textDecoration: "none",
            borderRadius: "panel",
        },
        // ページの地より一段明るい面。枠線と影は付けない
        root: {
            flex: "1",
            justifyContent: "center",
            gap: "1.5",
            paddingX: "4",
            paddingY: "3",
            bg: "colorPalette.surface",
            // カードの角丸は panel にそろえる (preset の radius: lg で 12px)
            borderRadius: "panel",
            transition: "background 0.15s",
            "a:hover > &": { bg: "colorPalette.surface.hover" },
            "a:active > &": { bg: "colorPalette.surface.active" },
        },
        label: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "1",
            textStyle: "xs",
        },
        // 押せることを控えめに伝える、ラベル横の小さなアイコン
        indicator: {
            width: "14px",
            height: "14px",
            flexShrink: 0,
            color: "colorPalette.fg.muted",
        },
        value: {
            textStyle: "xl",
            lineHeight: "1.3",
        },
        srOnly: {
            // 見た目には出さず、スクリーンリーダーにだけ読ませる
            srOnly: true,
        },
    },
});

interface BalanceTileProps {
    label: string;
    /** 表示する数値。取得できなかったときは null で「—」を出す */
    value: number | null;
    /** 数値の後ろに付ける単位 (例: 日) */
    unit?: string;
    /** 値が届くまでの場所取りを出すか。ラベルとタイルの大きさはそのままにする */
    loading?: boolean;
    /** 押したときの移動先。省略時は押せないタイルにする */
    href?: string;
    /** href が外部サイトか。新しいタブで開く */
    external?: boolean;
}

/** ホームのヒーロー右列に縦に並べる残高のタイル */
export const BalanceTile = ({
    label,
    value,
    unit,
    loading = false,
    href,
    external = false,
}: BalanceTileProps) => {
    const style = balanceTileStyle();
    const Indicator = external ? ExternalLink : ChevronRight;

    const tile = (
        <Stat.Root className={style.root}>
            <Stat.Label className={style.label}>
                {label}
                {href !== undefined && (
                    <Indicator className={style.indicator} aria-hidden />
                )}
            </Stat.Label>
            <Stat.Value className={style.value}>
                {loading ? (
                    // 数字の行と同じ高さの帯にして、届いたときにタイルが伸び縮みしないようにする
                    <InlineSkeleton width="4em" />
                ) : value === null ? (
                    // 取得できないときは単位を付けずに「—」だけ出す
                    "—"
                ) : (
                    <>
                        {/* サーバーとブラウザで区切りが変わらないようロケールを固定する */}
                        {value.toLocaleString("ja-JP")}
                        {unit && <Stat.Unit>{unit}</Stat.Unit>}
                    </>
                )}
            </Stat.Value>
        </Stat.Root>
    );

    if (href === undefined) {
        return tile;
    }
    if (external) {
        return (
            // 外部サイトはルーターを通さず、新しいタブで開く。opener を渡さず参照元も送らない
            <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className={style.link}
            >
                {tile}
                <span className={style.srOnly}>(新しいタブで開きます)</span>
            </a>
        );
    }
    return (
        <Link to={href} className={style.link}>
            {tile}
        </Link>
    );
};

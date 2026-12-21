import { Link } from "@tanstack/react-router";
import {
    Camera,
    House,
    type LucideIcon,
    MapPin,
    ScrollText,
    User,
} from "lucide-react";
import { sva } from "../../../styled-system/css";
import { useRouteLayout } from "../../lib/use-route-layout";

/** TabBar のタブを識別するキー */
export type TabKey = "home" | "map" | "quest" | "moristagram" | "me";

interface TabDefinition {
    key: TabKey;
    // 型付きの to にすると定義の配列を作りにくいため、文字列で持つ
    to: string;
    label: string;
    icon: LucideIcon;
}

// 表示順どおりに並べたタブの定義
const tabs: readonly TabDefinition[] = [
    { key: "home", to: "/", label: "ホーム", icon: House },
    { key: "map", to: "/map", label: "マップ", icon: MapPin },
    { key: "quest", to: "/quest", label: "クエスト", icon: ScrollText },
    // タブには公式の略称を出す。ページの見出しは「もりすたぐらむ」のまま
    {
        key: "moristagram",
        to: "/moristagram",
        label: "もりすた",
        icon: Camera,
    },
    { key: "me", to: "/my-page", label: "あなた", icon: User },
];

const tabBarStyle = sva({
    slots: ["root", "item", "icon", "label"],
    base: {
        root: {
            // ページの上に浮かぶクロムなので、白い面 + 影で持ち上げる
            position: "fixed",
            left: "50%",
            transform: "translateX(-50%)",
            // 下端から 52px 浮かせる。ホームインジケーターがある端末ではその上に余白を確保する
            bottom: "max(24px, calc(env(safe-area-inset-bottom) + 8px))",
            zIndex: "sticky",
            display: "flex",
            alignItems: "center",
            gap: "1",
            // 左右 16px ずつ空け、Layout の最大幅 (md) を超えない
            width: "calc(100% - 32px)",
            maxWidth: "calc({sizes.md} - 32px)",
            height: "64px",
            padding: "6px",
            bg: "bg.panel",
            borderRadius: "full",
            boxShadow: "chrome",
            // 画面の移動のクロスフェードに混ぜず、同じ位置に置いたままにする
            viewTransitionName: "tab-bar",
        },
        item: {
            flex: 1,
            minWidth: 0,
            height: "52px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "2px",
            borderRadius: "full",
            textDecoration: "none",
            color: "colorPalette.fg.muted",
            transition: "background 0.15s",
            // 選択中のタブはブランド色の面で囲み、アイコンと文字もブランドの濃い色にする (以前のデザインと同じ)
            "&[data-active]": {
                bg: "colorPalette.surface.muted",
                color: "colorPalette.fg.accent",
            },
        },
        icon: {
            width: "22px",
            height: "22px",
            flexShrink: 0,
        },
        label: {
            fontSize: "12px",
            lineHeight: "1.5",
            fontWeight: "medium",
            whiteSpace: "nowrap",
            "[data-active] > &": {
                fontWeight: "bold",
            },
        },
    },
});

export interface TabBarProps {
    /** 選択中のタブを明示する。省略時は描画中のルートの staticData.tab を使う */
    active?: TabKey | null;
}

/** 画面下部に浮かぶピル型のタブバー */
export const TabBar = ({ active }: TabBarProps) => {
    const layout = useRouteLayout();
    const style = tabBarStyle();
    // props で指定されていればそれを優先し、未指定なら描画中のルートから求める
    const activeTab = active === undefined ? (layout.tab ?? null) : active;

    return (
        <nav aria-label="メイン" className={style.root}>
            {tabs.map(({ key, to, label, icon: Icon }) => (
                <Link
                    key={key}
                    to={to}
                    className={style.item}
                    // 見た目は data-active で切り替える (aria-current は Link が URL から付ける)
                    data-active={activeTab === key ? "" : undefined}
                    // ホームを前方一致にすると全ページで選択扱いになるため完全一致にする
                    activeOptions={{
                        exact: key === "home",
                        includeSearch: false,
                    }}
                >
                    <Icon className={style.icon} aria-hidden />
                    <span className={style.label}>{label}</span>
                </Link>
            ))}
        </nav>
    );
};

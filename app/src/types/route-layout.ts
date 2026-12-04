import type { PartyId } from "../components/home-header";
import type { TabKey } from "../components/tab-bar";

/**
 * ルートの staticData に置く、ページ全体の見せ方。
 * URL ではなく描画中のルートから読むので、画面を移る途中でも中身と背景がずれない
 */
export interface RouteLayout {
    /** TabBar で選択中にするタブ */
    tab?: TabKey;
    /** ページのパーティ。省略時はもりのパーティ */
    party?: PartyId;
    /** ページ全体の地の色。省略時は colorPalette.bg */
    tone?: "secondary";
    /** 地図のように画面いっぱいに敷き、本文の下に余白を持たない */
    fullBleed?: boolean;
    /** タブバーを出さず、戻るボタンの上部バーで移動する下層ページ */
    subPage?: boolean;
}

declare module "@tanstack/react-router" {
    // createFileRoute の staticData に RouteLayout の型を付ける
    interface StaticDataRouteOption extends RouteLayout {}
}

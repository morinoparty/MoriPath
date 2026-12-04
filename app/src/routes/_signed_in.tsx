import { createFileRoute, Outlet } from "@tanstack/react-router";
import { css } from "../../styled-system/css";
import { TabBar } from "../components/tab-bar";
import { authMiddleware } from "../lib/auth-middleware";
import {
    getSession,
    type SessionData,
    type SessionResult,
} from "../lib/server-functions";
import { redirectToUnavailable } from "../lib/unavailable-redirect";
import { useRouteLayout } from "../lib/use-route-layout";

export const Route = createFileRoute("/_signed_in")({
    server: {
        middleware: [authMiddleware],
    },
    beforeLoad: async ({ location }) => {
        const result = await getSessionForNavigation();
        // MineAuth に届かずセッションを確かめられないときは、サインインへ回さず案内ページへ送る
        if (result.authServerUnavailable) {
            throw redirectToUnavailable(location.href);
        }
        return { session: result.session };
    },
    component: SignedInLayout,
});

// ブラウザで画面を移るたびにセッションをサーバーへ聞き直すと、その往復が終わるまで
// 次のページ (スケルトンを含む) が出ない。表示に使うセッションはブラウザで少しのあいだ覚えておく。
// 各サーバー関数の認可は authMiddleware / アクセストークンでそれぞれ確かめるので、ここを使い回しても権限は広がらない
const CLIENT_SESSION_TTL_MS = 5 * 60 * 1000;
let clientSession:
    | { value: NonNullable<SessionData>; fetchedAt: number }
    | undefined;

/** 画面の移動で使うセッション。サーバーでは毎回、ブラウザでは覚えている間はそれを返す */
async function getSessionForNavigation(): Promise<SessionResult> {
    if (typeof window === "undefined") {
        return getSession();
    }
    const now = Date.now();
    if (
        clientSession &&
        now - clientSession.fetchedAt < CLIENT_SESSION_TTL_MS
    ) {
        return { session: clientSession.value, authServerUnavailable: false };
    }
    const result = await getSession();
    // サインアウトしている (null) ときや確かめられなかったときは覚えない。サインアウトの操作はページを読み込み直すので、この値も消える
    clientSession = result.session
        ? { value: result.session, fetchedAt: now }
        : undefined;
    return result;
}

const layoutStyle = css({
    minHeight: "100vh",
    // 浮いている TabBar (高さ 64px + 下端からの余白) に本文が隠れないようにする
    paddingBottom: "calc(120px + env(safe-area-inset-bottom))",
    // 地図のように画面いっぱいに敷くページでは余白を持たず、スクロールさせない
    "&[data-full-bleed]": {
        paddingBottom: "0",
    },
    // タブバーを出さない下層ページは、本文の下に余白を足さない
    "&[data-sub-page]": {
        paddingBottom: "0",
    },
    // クエストのページ (/quest) は、受付嬢のポートレートから続く濃い地の色で全体を塗る
    "&[data-tone=secondary]": {
        bg: "colorPalette.bg.secondary",
    },
    // つりのパーティのページ (/fishing) は、タブバーを含めて中身をうみの配色にする
    "&[data-party=tsuri]": {
        colorPalette: "umi",
        bg: "colorPalette.bg",
    },
});

function SignedInLayout() {
    // URL ではなく描画中のルートの staticData から決め、移動の途中で前のページの中身に次のページの地が付かないようにする
    const { party, tone, fullBleed, subPage } = useRouteLayout();
    return (
        <div
            className={layoutStyle}
            data-full-bleed={fullBleed ? "" : undefined}
            data-sub-page={subPage ? "" : undefined}
            data-party={party ?? "mori"}
            data-tone={tone}
        >
            <Outlet />
            {!subPage && <TabBar />}
        </div>
    );
}

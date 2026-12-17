import { createFileRoute, useRouter } from "@tanstack/react-router";
import { PlayLogView } from "./-components/play-log-view";
import { getMyPlaytime } from "./-functions/get-my-playtime";

// 自分のプレイ時間を記録したページ。ヘッダーのユーザーメニューから開く
export const Route = createFileRoute("/_signed_in/play-log/")({
    // 自分の記録なので、タブバーでは「あなた」を選んだ状態にする
    staticData: { tab: "me" },
    loader: async () => {
        // 通信自体の失敗も null にして、ページ側で再読み込みを促す
        const playtime = await getMyPlaytime().catch(() => null);
        return { playtime };
    },
    component: PlayLogPage,
});

function PlayLogPage() {
    const { playtime } = Route.useLoaderData();
    const router = useRouter();
    // invalidate で loader を取り直す
    return (
        <PlayLogView playtime={playtime} onRetry={() => router.invalidate()} />
    );
}

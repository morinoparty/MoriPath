import { createFileRoute, useRouter } from "@tanstack/react-router";
import { SibaView } from "./-components/siba-view";
import { getMyPlaytime } from "./-functions/get-my-playtime";

// どこからもリンクせず、/siba を直接開いたときだけ見えるページ
export const Route = createFileRoute("/_signed_in/siba/")({
    // 自分の記録なので、タブバーでは「あなた」を選んだ状態にする
    staticData: { tab: "me" },
    loader: async () => {
        // 通信自体の失敗も null にして、ページ側で再読み込みを促す
        const playtime = await getMyPlaytime().catch(() => null);
        return { playtime };
    },
    component: SibaPage,
});

function SibaPage() {
    const { playtime } = Route.useLoaderData();
    const router = useRouter();
    // invalidate で loader を取り直す
    return <SibaView playtime={playtime} onRetry={() => router.invalidate()} />;
}

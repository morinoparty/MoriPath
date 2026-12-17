import { useQuery } from "@tanstack/react-query";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { onlinePlayersQueryOptions } from "../-functions/online-players-query";
import { MyPageError } from "./-components/my-page-error";
import { MyPageView } from "./-components/my-page-view";
import { getMyPageData } from "./-functions/get-my-page-data";
import { myPageSearchSchema } from "./-functions/my-page-search";
import { pickPortraitPose } from "./-functions/portrait-pose";
import { toLivePresence } from "./-functions/to-live-presence";
import { useStatsHidden } from "./-functions/use-stats-hidden";
import type { MyPageData } from "./-types/my-page";
import type { PortraitPoseId } from "./-types/portrait-pose";

export const Route = createFileRoute("/_signed_in/my-page/")({
    staticData: { tab: "me" },
    // ?pose= でポートレートのポーズを固定する (ポーズは表示だけなので loader の依存にはしない)
    validateSearch: myPageSearchSchema,
    // getMyPageData はトークンを 1 回だけ取り、数値・スタンプ帳・オンライン状況をそろえてから返す (最初から完成した形で出す)
    loader: async ({
        context,
    }): Promise<MyPageData & { portraitPose: PortraitPoseId }> => {
        const { playerId, presence, stats, stamps, statsHidden } =
            await getMyPageData();
        // MineAuth の name / preferred_username はどちらも MCID で、サインイン時にセッションへ入る
        const name = context.session?.user.name ?? "";
        return {
            playerId,
            // UUID が分からなければ MCID でスキンとアバターを引く
            player: { id: playerId ?? name, name },
            presence,
            stats,
            stamps,
            statsHidden,
            // ポーズは SSR の時点で決め、持たせるアイテムのアセットを HTML から先読みできるようにする
            portraitPose: pickPortraitPose(),
        };
    },
    component: MyPage,
    // 既定の "Something went wrong!" の代わりに、再読み込みできる案内を出す
    errorComponent: MyPageErrorBoundary,
});

function MyPage() {
    const data = Route.useLoaderData();
    const { pose } = Route.useSearch();
    const [statsHidden, setStatsHidden] = useStatsHidden(data.statsHidden);
    // オンライン状況はホームと同じ一覧を取り直し続け、サーバーの移動やログアウトを反映する
    const { data: onlinePlayers } = useQuery(onlinePlayersQueryOptions);
    const presence = toLivePresence(
        onlinePlayers,
        data.playerId,
        data.presence,
    );
    return (
        <MyPageView
            {...data}
            presence={presence}
            // ?pose= があればそれを優先し、なければ loader がランダムに選んだポーズにする
            portraitPose={pose ?? data.portraitPose}
            statsHidden={statsHidden}
            onStatsHiddenChange={setStatsHidden}
        />
    );
}

function MyPageErrorBoundary() {
    const router = useRouter();
    // invalidate で loader を取り直し、エラー境界も元に戻す
    return <MyPageError onRetry={() => router.invalidate()} />;
}

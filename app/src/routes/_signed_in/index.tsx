import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { HomeView } from "./-components/home-view";
import { getHomeData } from "./-functions/get-home-data";
import { onlinePlayersQueryOptions } from "./-functions/online-players-query";

export const Route = createFileRoute("/_signed_in/")({
    staticData: { tab: "home" },
    // 残高・ダイアリー・オンライン一覧をそろえてから描き、最初の HTML から値を出す。
    // オンライン一覧はブラウザで取り直し続けるため Query に入れ、SSR の結果をそのまま引き継ぐ
    // (取れなければ null になり、reject しない)
    loader: async ({ context }) => {
        const [data] = await Promise.all([
            getHomeData(),
            context.queryClient.ensureQueryData(onlinePlayersQueryOptions),
        ]);
        return data;
    },
    component: Home,
    // タブで移ってきて待つあいだは、同じ形の場所取りを出す (最初の表示はサーバーでそろえて描く)
    pendingComponent: HomePending,
});

function HomePending() {
    const { session } = Route.useRouteContext();
    return (
        <HomeView
            session={session}
            // UUID は届くまで分からないため、MCID でスキンを引く
            player={{ id: null, name: session?.user?.name ?? "" }}
            loading
        />
    );
}

function Home() {
    const { playerId, balance, claimBlocks, voteStreak, diaryEntries } =
        Route.useLoaderData();
    const { session } = Route.useRouteContext();
    // loader で取りそろえてあり、そのあとは 5 秒おきに取り直す。取れなかったときは null
    const { data: onlinePlayers } = useSuspenseQuery(onlinePlayersQueryOptions);

    return (
        <HomeView
            session={session}
            player={{
                // Better Auth のユーザー ID は UUID ではないため、MineAuth のトークンの sub を使う
                id: playerId,
                // MineAuth の name / preferred_username はどちらも MCID で、サインイン時にセッションへ入る
                name: session?.user?.name ?? "",
            }}
            balance={balance}
            claimBlocks={claimBlocks}
            voteStreak={voteStreak}
            diaryEntries={diaryEntries}
            onlinePlayers={onlinePlayers}
        />
    );
}

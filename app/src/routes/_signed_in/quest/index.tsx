import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { QuestView } from "./-components/quest-view";
import { questBoardQueryOptions } from "./-functions/quest-board-query";

export const Route = createFileRoute("/_signed_in/quest/")({
    // 受付嬢のポートレートから続く濃い地の色でページ全体を塗る
    staticData: { tab: "quest", tone: "secondary" },
    // 最初の表示は loader で取りそろえ、そのあとの取り直しは Query に任せる
    loader: ({ context }) =>
        context.queryClient.ensureQueryData(questBoardQueryOptions),
    component: QuestPage,
});

function QuestPage() {
    // ゲーム内で進めた達成数が、開いたままでも反映されるよう取り直し続ける
    const { data: board } = useSuspenseQuery(questBoardQueryOptions);
    const { session } = Route.useRouteContext();

    // 受注・リロールはゲーム内の受付だけで行い、Web では見るだけにする
    return <QuestView session={session} board={board} />;
}

import { createFileRoute } from "@tanstack/react-router";
import { QuestView } from "./-components/quest-view";
import { getQuestBoard } from "./-functions/get-quest-board";

export const Route = createFileRoute("/_signed_in/quest/")({
    // 取得できないときは null にして、画面で知らせる
    loader: async () => ({ board: await getQuestBoard() }),
    component: QuestPage,
});

function QuestPage() {
    const { board } = Route.useLoaderData();
    const { session } = Route.useRouteContext();

    // 受注・リロールはゲーム内の受付だけで行い、Web では見るだけにする
    return <QuestView session={session} board={board} />;
}

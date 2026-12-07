import { createFileRoute, redirect, useRouter } from "@tanstack/react-router";
import { TicketListView } from "./-components/ticket-list-view";
import { getMyTickets } from "./-functions/get-my-tickets";

export const Route = createFileRoute("/_signed_in/my-page/tickets/")({
    // お問い合わせは公開前のため、開かれたらマイページへ戻す。公開するときはこの beforeLoad を消す
    beforeLoad: () => {
        throw redirect({ to: "/my-page", replace: true });
    },
    // タブバーを出さず、戻るボタンの上部バーで移動する下層ページ
    staticData: { subPage: true },
    loader: async () => ({
        // 取れなければ null にして、画面に再読み込みの案内を出す
        tickets: await getMyTickets().catch(() => null),
    }),
    component: TicketListPage,
    // お問い合わせを待つあいだは、一覧の形のスケルトンを先に出す
    pendingComponent: () => (
        <TicketListView tickets={null} loading onRetry={() => {}} />
    ),
});

function TicketListPage() {
    const { tickets } = Route.useLoaderData();
    const router = useRouter();
    return (
        <TicketListView tickets={tickets} onRetry={() => router.invalidate()} />
    );
}

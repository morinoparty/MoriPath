import { createFileRoute } from "@tanstack/react-router";
import { MyClaimsView } from "./-components/my-claims-view";
import { getMyClaimList } from "./-functions/get-my-claim-list";

export const Route = createFileRoute("/_signed_in/my-page/claims/")({
    // タブバーを出さず、戻るボタンの上部バーで移動する下層ページ
    staticData: { subPage: true },
    // 取れなくても画面は出し、読み込めなかった旨を一覧の場所に出す
    loader: async () => ({
        data: await getMyClaimList().catch(() => null),
    }),
    component: MyClaimsPage,
    // 土地を待つあいだは、数字と一覧の形のスケルトンを先に出す
    pendingComponent: () => <MyClaimsView data={null} loading />,
});

function MyClaimsPage() {
    const { data } = Route.useLoaderData();
    return <MyClaimsView data={data} />;
}

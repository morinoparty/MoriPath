import { createFileRoute, redirect } from "@tanstack/react-router";
import { MyShopsView } from "./-components/my-shops-view";
import { getMyShops } from "./-functions/get-my-shops";

export const Route = createFileRoute("/_signed_in/my-page/shops/")({
    // お店の機能は公開前のため、開かれたらマイページへ戻す。公開するときはこの beforeLoad を消す
    beforeLoad: () => {
        throw redirect({ to: "/my-page", replace: true });
    },
    // タブバーを出さず、戻るボタンの上部バーで移動する下層ページ
    staticData: { subPage: true },
    loader: async ({ context }) => {
        // 取れなくても画面は出し、読み込めなかった旨を一覧の場所に出す
        const shops = await getMyShops().catch(() => null);
        // 持ち主はすべて本人なので、UUID の先頭の仮の名前をセッションの名前に置き換える
        const myName = context.session?.user.name;
        return {
            shops:
                shops && myName
                    ? shops.map((shop) =>
                          shop.owner
                              ? {
                                    ...shop,
                                    owner: { ...shop.owner, name: myName },
                                }
                              : shop,
                      )
                    : shops,
        };
    },
    component: MyShopsPage,
    // お店を待つあいだは、一覧の形のスケルトンを先に出す
    pendingComponent: () => <MyShopsView shops={null} loading />,
});

function MyShopsPage() {
    const { shops } = Route.useLoaderData();
    return <MyShopsView shops={shops} />;
}

import { createFileRoute } from "@tanstack/react-router";
import { getOnlinePlayers, getVaultBalance } from "../../-functions";
import { WalletSendView } from "./-components/wallet-send-view";
import { recipientQueryOptions } from "./-functions/recipient-query";
import { useWalletSend } from "./-functions/use-wallet-send";
import { walletSendSearchSchema } from "./-functions/wallet-send-search";
import type { Recipient } from "./-types/wallet-send";

// 候補として並べる人数の上限。多いときは横スクロールで見せる
const MAX_SUGGESTIONS = 12;

export const Route = createFileRoute("/_signed_in/wallet/send/")({
    // タブバーを出さず、戻るボタンの上部バーで移動する下層ページ
    staticData: { subPage: true },
    validateSearch: walletSendSearchSchema,
    // ?to= が変わったら、その送り先を引き直す
    loaderDeps: ({ search }) => ({ to: search.to }),
    loader: async ({ context, deps }) => {
        // 最近の送り先を返す API は無いため、いまオンラインの人を候補にする
        const [balance, onlinePlayers] = await Promise.all([
            // 残高が取れなければ null にして、送るボタンを押せなくする
            getVaultBalance().catch(() => null),
            getOnlinePlayers().catch(() => []),
            // ?to= で開いたときは送り先も先に引き、最初の HTML から「確認中」を出さない。
            // mc-api で引けなかったことも結果 (reason: "error") として返るので、フォームはその案内をそのまま出す。
            // サーバー関数の呼び出しそのものが失敗したときだけ、ここでは止めず、フォームが画面に入ってから引き直す
            deps.to &&
                context.queryClient
                    .ensureQueryData(recipientQueryOptions(deps.to))
                    .catch(() => undefined),
        ]);
        // 自分には送れないため候補から外す。セッションの id は Minecraft の UUID ではないため名前で比べる
        // (万一残っても、送金のサーバー関数が UUID で自分宛てを断る)
        const myName = context.session?.user.name.toLowerCase();
        const suggestions: Recipient[] = onlinePlayers
            .filter((player) => player.username.toLowerCase() !== myName)
            .slice(0, MAX_SUGGESTIONS)
            .map((player) => ({ id: player.id, name: player.username }));
        return { balance, suggestions };
    },
    component: WalletSendPage,
});

function WalletSendPage() {
    const { balance, suggestions } = Route.useLoaderData();
    const { to } = Route.useSearch();
    // ?to= で開いたときは送り先の欄に名前を入れておき、いつもの検索で UUID を引く
    const wallet = useWalletSend(balance, to);
    return (
        <WalletSendView
            balance={balance}
            suggestions={suggestions}
            recipientName={wallet.recipientName}
            recipientState={wallet.recipientState}
            amount={wallet.amount}
            canSend={wallet.canSend}
            step={wallet.step}
            isSending={wallet.isSending}
            sendFailure={wallet.sendFailure}
            result={wallet.result}
            onRecipientNameChange={wallet.changeRecipientName}
            onPickRecipient={wallet.pickRecipient}
            onAmountKey={wallet.pressAmountKey}
            onFillAll={wallet.fillAllAmount}
            onRequestConfirm={wallet.requestConfirm}
            onCancelConfirm={wallet.cancelConfirm}
            onConfirmSend={wallet.confirmSend}
            onSendAnother={wallet.sendAnother}
        />
    );
}

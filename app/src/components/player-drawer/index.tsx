import { useMutation, useQuery } from "@tanstack/react-query";
import { useRouteContext } from "@tanstack/react-router";
import { type ReactElement, useState } from "react";
import { boopPlayer } from "../../lib/server-functions/boop-player";
import { getPlayerActivity } from "../../lib/server-functions/get-player-activity";
import { getPlayerShopCount } from "../../lib/server-functions/get-player-shop-count";
import { getServerLabel } from "../../lib/server-labels";
import { toDashedUuid } from "../../lib/uuid";
import { onlinePlayersQueryOptions } from "../../routes/_signed_in/-functions/online-players-query";
import { MAP_SERVER_ID } from "../../routes/_signed_in/map/-functions/build-map-player-entries";
import { getMyStamps } from "../../routes/_signed_in/my-page/-functions/get-my-stamps";
import type { Stamp } from "../../routes/_signed_in/my-page/-types/stamp";
import type { PlayerDrawerTarget } from "../../types/player-drawer";
import { type PlayerBoopState, PlayerDrawerView } from "../player-drawer-view";

// 遊んだ記録は開くたびに取り直さず、しばらく使い回す
const ACTIVITY_STALE_MS = 60 * 1000;
// 自分のスタンプはめったに増えないため、長めに使い回す
const STAMPS_STALE_MS = 5 * 60 * 1000;

/** UUID をハイフン付きの小文字にそろえる。比べるときだけに使う */
const normalizeId = (id: string) => (toDashedUuid(id) ?? id).toLowerCase();

export interface PlayerDrawerProps {
    /** シートで開くプレイヤー */
    player: PlayerDrawerTarget;
    /** 押すとシートが開く部品。button など押せる要素を 1 つ渡す。open で開け閉めするときは省ける */
    children?: ReactElement;
    /** 外から開け閉めするときの状態。省くと children を押して開く */
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    /** 閉じたあとにフォーカスを戻す要素。children が無いときに渡す */
    finalFocusEl?: () => HTMLElement | null;
}

/**
 * 押すとプレイヤーのプロフィールを下から出すシート。
 * `<PlayerDrawer player={{ id, name }}><button>…</button></PlayerDrawer>` のように、開く部品を包んで使う。
 * 中身のデータは開いたときにだけ取り、どんぐりを送る・スタンプでつっつくができる
 */
export const PlayerDrawer = ({
    player,
    children,
    open: controlledOpen,
    onOpenChange,
    finalFocusEl,
}: PlayerDrawerProps) => {
    const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
    const open = controlledOpen ?? uncontrolledOpen;
    const [boop, setBoop] = useState<PlayerBoopState>({ status: "idle" });

    // セッションの id は Minecraft の UUID ではないため、自分かどうかは名前で比べる (送金ページと同じ)
    // どの画面に置いても使えるよう、近いルートのコンテキストから読む (サインイン外や Storybook では null)
    const myName = useRouteContext({
        strict: false,
        select: (context) =>
            "session" in context ? (context.session?.user.name ?? null) : null,
    });
    const isSelf = myName?.toLowerCase() === player.name.toLowerCase();

    const activity = useQuery({
        queryKey: ["player", "activity", normalizeId(player.id)],
        queryFn: () => getPlayerActivity({ data: { id: player.id } }),
        enabled: open,
        staleTime: ACTIVITY_STALE_MS,
    });
    const shopCount = useQuery({
        queryKey: ["player", "shop-count", normalizeId(player.id)],
        queryFn: () => getPlayerShopCount({ data: { id: player.id } }),
        enabled: open,
        // お店の一覧と同じく、しばらくは使い回す
        staleTime: ACTIVITY_STALE_MS,
    });
    // ホームと同じオンライン一覧を使い、開いているあいだは同じ間隔で取り直す
    const onlinePlayers = useQuery({
        ...onlinePlayersQueryOptions,
        enabled: open,
    });
    const stamps = useQuery({
        queryKey: ["player-drawer", "my-stamps"],
        queryFn: () => getMyStamps(),
        // 自分のシートではつっつけないため取らない
        enabled: open && !isSelf,
        staleTime: STAMPS_STALE_MS,
    });

    const boopMutation = useMutation({
        mutationFn: (stamp: Stamp) =>
            boopPlayer({
                data: { target: player.id, stamp: stamp.shortCode },
            }),
        // 相手に通知が飛ぶ POST なので、失敗しても自動では送り直さない
        retry: false,
    });

    const sendBoop = (stamp: Stamp) => {
        // 送っている最中は次を受け付けない (同じ描画で 2 回押されても 1 回だけ送る)
        if (boopMutation.isPending) return;
        setBoop({ status: "sending", stamp });
        boopMutation.mutate(stamp, {
            onSuccess: (result) =>
                setBoop(
                    result.ok
                        ? { status: "sent", stamp }
                        : { status: "error", stamp, message: result.message },
                ),
            onError: () =>
                setBoop({
                    status: "error",
                    stamp,
                    message: "つっつけませんでした",
                }),
        });
    };

    const playerId = normalizeId(player.id);
    const onlineEntry = onlinePlayers.data?.find(
        (entry) => normalizeId(entry.id) === playerId,
    );

    return (
        <PlayerDrawerView
            player={player}
            open={open}
            finalFocusEl={finalFocusEl}
            onOpenChange={(next) => {
                setUncontrolledOpen(next);
                onOpenChange?.(next);
                // 閉じたら前の結果は忘れ、次に開いたときはまっさらにする
                if (!next) setBoop({ status: "idle" });
            }}
            isSelf={isSelf}
            // 地図のサーバーにいる人だけ、地図で位置を見られる
            onMap={onlineEntry?.server === MAP_SERVER_ID}
            serverLabel={
                onlineEntry ? getServerLabel(onlineEntry.server) : null
            }
            // 取得に失敗したときは null (記録の欄を出さない) にそろえる
            activity={activity.isError ? null : activity.data}
            shopCount={shopCount.isError ? null : shopCount.data}
            stamps={
                stamps.isError || stamps.data === null
                    ? null
                    : stamps.data?.owned
            }
            boop={boop}
            onBoop={sendBoop}
        >
            {children}
        </PlayerDrawerView>
    );
};

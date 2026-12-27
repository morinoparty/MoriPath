import { Dialog } from "@ark-ui/react/dialog";
import { Portal } from "@ark-ui/react/portal";
import {
    Drawer,
    IconButton,
    PlayerPhraseCard,
} from "@morinoparty/chlorophyll-react/components";
import { XIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { sva } from "../../../../../styled-system/css";
import { PlayerDrawer } from "../../../../components/player-drawer";
import { SheetDragArea } from "../../../../components/sheet-drag-area";
import { groupOnlinePlayers } from "../../-functions/group-online-players";
import type { OnlinePlayer } from "../../-types/online-player";
import { OnlineStrip } from "../online-strip";

// 開いているあいだフレーズの基準時刻を進める間隔。フレーズ自体は 5 分ごとに切り替わる
const PHRASE_CLOCK_INTERVAL_MS = 60 * 1000;

const onlinePlayersSheetStyle = sva({
    slots: [
        "backdrop",
        "positioner",
        "content",
        "header",
        "heading",
        "title",
        "description",
        "close",
        "groups",
        "group",
        "groupTitle",
        "groupCount",
        "list",
        "playerButton",
    ],
    base: {
        // パレットの文字色を薄く敷いて、後ろのホームを沈める
        backdrop: {
            bg: "colorPalette.fg/32",
        },
        // ボトムシートを画面の幅いっぱいではなく、ホームの本文の幅で中央に寄せる
        positioner: {
            alignItems: "center",
        },
        // 開閉のアニメーションと 85dvh で止める高さは Chlorophyll の Drawer に任せ、余白と幅だけを決める
        content: {
            // 見出しを固定し、一覧 (groups) だけをスクロールさせるため、Content 自体はスクロールさせない
            overflow: "hidden",
            gap: "5",
            maxWidth: "md",
            paddingX: "6",
            // ホームインジケーターのある端末では、その分だけ下を空ける
            paddingBottom:
                "max(token(spacing.10), env(safe-area-inset-bottom))",
            // Morino Party のカードに合わせて、上の角を大きく丸める
            borderTopRadius: "3xl",
        },
        header: {
            display: "flex",
            alignItems: "flex-start",
            gap: "3",
        },
        heading: {
            display: "flex",
            flex: "1",
            flexDirection: "column",
            gap: "0.5",
            minWidth: "0",
            lineHeight: "1.4",
        },
        title: {
            textStyle: "xl",
            fontWeight: "bold",
            color: "colorPalette.fg",
        },
        description: {
            textStyle: "sm",
            fontWeight: "medium",
            color: "colorPalette.fg.muted",
        },
        close: {
            flexShrink: "0",
            bg: "colorPalette.surface",
        },
        // 残りの高さを埋めて、ここだけをスクロールさせる
        groups: {
            flex: "1",
            minHeight: "0",
            overflowY: "auto",
            // スクロールが端に達しても背後のページへ連鎖させない
            overscrollBehavior: "contain",
            display: "flex",
            flexDirection: "column",
            gap: "6",
        },
        group: {
            display: "flex",
            flexDirection: "column",
            gap: "3",
        },
        // サーバー名は一覧の区切りなので、タイトルより控えめに出す
        groupTitle: {
            display: "flex",
            alignItems: "baseline",
            gap: "1.5",
            textStyle: "sm",
            fontWeight: "bold",
            color: "colorPalette.fg.muted",
        },
        groupCount: {
            fontWeight: "medium",
            fontVariantNumeric: "tabular-nums",
        },
        list: {
            display: "flex",
            flexDirection: "column",
            gap: "4",
            listStyle: "none",
        },
        // 押すとその人のシートを開く。カードの見た目はそのままに、ボタンの既定の見た目だけ外す
        playerButton: {
            display: "block",
            width: "full",
            padding: "0",
            borderWidth: "0",
            bg: "transparent",
            font: "inherit",
            color: "inherit",
            textAlign: "start",
            cursor: "pointer",
            borderRadius: "panel",
            WebkitTapHighlightColor: "transparent",
        },
    },
});

interface OnlinePlayersSheetProps {
    players: OnlinePlayer[];
    /** フレーズの基準時刻 (ms)。Storybook などで固定したいときだけ渡す */
    referenceTime?: number;
    /** 一覧のプレイヤーを押したとき */
    onSelectPlayer: (player: OnlinePlayer) => void;
}

/**
 * フレーズ付きのプレイヤー一覧。Drawer.Content の中に置き、Root の lazyMount で
 * 開いたときに初めてクライアントで描かれるため、現在時刻から作るフレーズが
 * サーバーの描画とずれる (ハイドレーションの不一致) ことはない
 */
const OnlinePlayersList = ({
    players,
    referenceTime,
    onSelectPlayer,
}: OnlinePlayersSheetProps) => {
    const style = onlinePlayersSheetStyle();
    // 開いた時刻を基準にし、開いたままでも 5 分の区切りをまたげばフレーズが替わるよう時計を進める
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
        const timer = setInterval(
            () => setNow(Date.now()),
            PHRASE_CLOCK_INTERVAL_MS,
        );
        return () => clearInterval(timer);
    }, []);

    // ロビー・メイン・資源の順にサーバーごとに分け、誰もいないサーバーは出さない
    const groups = groupOnlinePlayers(players);

    return (
        <div className={style.groups}>
            {groups.map((group) => (
                <section key={group.server} className={style.group}>
                    <h3 className={style.groupTitle}>
                        {group.label}
                        <span className={style.groupCount}>
                            {group.players.length}人
                        </span>
                    </h3>
                    <ul className={style.list}>
                        {group.players.map((player) => (
                            <li key={player.id}>
                                {/* 押すとその人のプロフィールのシートを開く */}
                                <button
                                    type="button"
                                    className={style.playerButton}
                                    onClick={() => onSelectPlayer(player)}
                                >
                                    {/* フレーズは morino.party のフッターと同じく Chlorophyll の randomPhrase で作る */}
                                    <PlayerPhraseCard.Root
                                        playerId={player.id}
                                        playerName={player.name}
                                        referenceTime={referenceTime ?? now}
                                    >
                                        <PlayerPhraseCard.Avatar />
                                        <PlayerPhraseCard.Body>
                                            <PlayerPhraseCard.Phrase />
                                            <PlayerPhraseCard.Name />
                                        </PlayerPhraseCard.Body>
                                    </PlayerPhraseCard.Root>
                                </button>
                            </li>
                        ))}
                    </ul>
                </section>
            ))}
        </div>
    );
};

// 下から開くシート本体 (暗幕・見出し・閉じるボタン・一覧)
const OnlinePlayersSheet = ({
    players,
    referenceTime,
    onSelectPlayer,
}: OnlinePlayersSheetProps) => {
    const style = onlinePlayersSheetStyle();

    return (
        <Portal>
            <Drawer.Backdrop className={style.backdrop} />
            <Drawer.Positioner className={style.positioner}>
                <Drawer.Content className={style.content}>
                    {/* つまみと見出しをつかんで下へ引くと閉じる */}
                    <SheetDragArea>
                        <Drawer.Handle />
                        {/* Drawer は Ark UI の Dialog なので、見出しと説明・閉じるボタンは Dialog の部品で Content に結び付ける */}
                        <div className={style.header}>
                            <div className={style.heading}>
                                <Dialog.Title className={style.title}>
                                    こんな人たちも遊んでる
                                </Dialog.Title>
                                <Dialog.Description
                                    className={style.description}
                                >
                                    {players.length}人がプレイ中
                                </Dialog.Description>
                            </div>
                            <Dialog.CloseTrigger asChild>
                                <IconButton
                                    variant="ghost"
                                    shape="circle"
                                    aria-label="閉じる"
                                    className={style.close}
                                >
                                    <XIcon />
                                </IconButton>
                            </Dialog.CloseTrigger>
                        </div>
                    </SheetDragArea>
                    <OnlinePlayersList
                        players={players}
                        referenceTime={referenceTime}
                        onSelectPlayer={onSelectPlayer}
                    />
                </Drawer.Content>
            </Drawer.Positioner>
        </Portal>
    );
};

export interface OnlinePlayersProps {
    /** いまオンラインのプレイヤー */
    players: OnlinePlayer[];
    /** 最初から一覧を開いておくか (Storybook 用) */
    defaultOpen?: boolean;
    /** フレーズの基準時刻 (ms)。Storybook などで固定したいときだけ渡す */
    referenceTime?: number;
}

/**
 * ホームのオンライン帯と、押すと下から開くオンライン一覧のシート。
 * 誰もいないときは開くものがないため、押せない帯だけを出す
 */
export const OnlinePlayers = ({
    players,
    defaultOpen,
    referenceTime,
}: OnlinePlayersProps) => {
    const [open, setOpen] = useState(defaultOpen ?? false);
    const triggerRef = useRef<HTMLButtonElement>(null);
    // 一覧から選んだ人。シートを閉じても、閉じる動きのあいだは中身を残すため null に戻さない
    const [selected, setSelected] = useState<OnlinePlayer | null>(null);
    const [drawerOpen, setDrawerOpen] = useState(false);

    if (players.length === 0) {
        return <OnlineStrip players={players} />;
    }

    const openPlayer = (player: OnlinePlayer) => {
        // シートが 2 枚重ならないよう、一覧は閉じてから、外に 1 つだけ置いたシートで開く
        setOpen(false);
        setSelected(player);
        setDrawerOpen(true);
    };

    return (
        <>
            {/* フォーカストラップ・Esc で閉じる・背景のスクロール止めは Drawer (Ark UI の Dialog) に任せる */}
            <Drawer.Root
                placement="bottom"
                open={open}
                onOpenChange={(details) => setOpen(details.open)}
                lazyMount
                unmountOnExit
            >
                <Drawer.Trigger ref={triggerRef} asChild>
                    <OnlineStrip players={players} />
                </Drawer.Trigger>
                <OnlinePlayersSheet
                    players={players}
                    referenceTime={referenceTime}
                    onSelectPlayer={openPlayer}
                />
            </Drawer.Root>
            {selected && (
                <PlayerDrawer
                    player={{ id: selected.id, name: selected.name }}
                    open={drawerOpen}
                    onOpenChange={setDrawerOpen}
                    // 閉じたら一覧を開いたオンライン帯に戻す
                    finalFocusEl={() => triggerRef.current}
                />
            )}
        </>
    );
};

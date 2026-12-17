import {
    PlayerAvatar,
    PlayerAvatarGroup,
    Popover,
    Portal,
} from "@morinoparty/chlorophyll-react/components";
import { useEffect, useRef, useState } from "react";
import { cx, sva } from "../../../../../styled-system/css";
import { PlayerDrawer } from "../../../../components/player-drawer";
import type { DiaryPlayer } from "../../-types/diary";

// 顔を並べる最大人数。超えた分は「+N」にまとめる (押せば人数に関係なく全員を一覧で見られる)
const MAX_VISIBLE_AVATARS = 3;

const diaryPlayersStyle = sva({
    slots: ["avatars", "trigger", "content", "list", "item", "name"],
    // item は押すとその人のシートを開くボタン
    base: {
        avatars: {
            // 重なった顔の間のリングをページの地色にして、切り抜いたように見せる
            "--player-avatar-group-ring-color": "{colors.colorPalette.bg}",
        },
        // 顔の列ごと押せるようにして、32px の「+N」だけより押しやすくする
        trigger: {
            borderRadius: "lg",
        },
        content: {
            gap: "3",
            // 狭い画面でも、人数が多いときは一覧の中だけをスクロールさせる
            maxHeight: "min(20rem, var(--available-height))",
        },
        list: {
            display: "flex",
            flexDirection: "column",
            gap: "2.5",
            minHeight: "0",
            overflowY: "auto",
            listStyle: "none",
        },
        item: {
            display: "flex",
            alignItems: "center",
            gap: "2.5",
            width: "full",
            padding: "0",
            borderWidth: "0",
            bg: "transparent",
            font: "inherit",
            textAlign: "start",
            cursor: "pointer",
            borderRadius: "md",
            WebkitTapHighlightColor: "transparent",
        },
        name: {
            minWidth: "0",
            textStyle: "sm",
            fontWeight: "bold",
            color: "colorPalette.fg",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
        },
    },
});

export interface DiaryPlayersProps {
    /** その出来事に居合わせたプレイヤー (1 人以上) */
    players: DiaryPlayer[];
    /** 最初から一覧を開いておくか (Storybook 用) */
    defaultOpen?: boolean;
    className?: string;
}

/**
 * ダイアリーの 1 件に居合わせたプレイヤーの顔。
 * 顔だけでは誰か分からないため、全員が並んでいても顔の列をボタンにし、押すと全員の顔と名前をポップオーバーで出す。
 * 並びきらないときは「+N」にまとめる
 */
export const DiaryPlayers = ({
    players,
    defaultOpen,
    className,
}: DiaryPlayersProps) => {
    const style = diaryPlayersStyle();
    const [open, setOpen] = useState(defaultOpen ?? false);
    const contentRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    // 一覧から選んだ人。シートを閉じても、閉じる動きのあいだは中身を残すため null に戻さない
    const [selected, setSelected] = useState<DiaryPlayer | null>(null);
    const [drawerOpen, setDrawerOpen] = useState(false);

    // 開いたままページを動かすと一覧が置き去りになるため、一覧の外がスクロールしたら閉じる
    useEffect(() => {
        if (!open) return;
        const handleScroll = (event: Event) => {
            // 人数が多いときの一覧の中のスクロールでは閉じない
            if (
                event.target instanceof Node &&
                contentRef.current?.contains(event.target)
            ) {
                return;
            }
            setOpen(false);
        };
        // scroll は伝播しないため、キャプチャでページ内のどのスクロール領域のものも拾う
        document.addEventListener("scroll", handleScroll, {
            capture: true,
            passive: true,
        });
        return () =>
            document.removeEventListener("scroll", handleScroll, {
                capture: true,
            });
    }, [open]);

    const openPlayer = (player: DiaryPlayer) => {
        // シートを押すとポップオーバーの外側を押したことになり、中に置いたシートごと消えるため、
        // ポップオーバーは閉じてから、外に 1 つだけ置いたシートで開く
        setOpen(false);
        setSelected(player);
        setDrawerOpen(true);
    };

    return (
        <>
            {/* Esc や外側のタップで閉じてボタンにフォーカスを戻す動きは Ark UI の Popover に任せる。
            タイムラインの各行で一覧を先に描かないよう、開いたときに初めて中身を作る */}
            <Popover.Root
                positioning={{ placement: "bottom-end" }}
                open={open}
                onOpenChange={(details) => setOpen(details.open)}
                lazyMount
                unmountOnExit
            >
                <Popover.Trigger
                    ref={triggerRef}
                    aria-label={`あそんでいたプレイヤーを見る (${players.length}人)`}
                    className={cx(style.trigger, className)}
                >
                    {/* 読み上げは aria-label で足りるため、顔の並びは装飾として隠す */}
                    <PlayerAvatarGroup
                        players={players}
                        max={MAX_VISIBLE_AVATARS}
                        size="sm"
                        aria-hidden
                        className={style.avatars}
                    />
                </Popover.Trigger>
                {/* タイムラインの顔の欄は高さ 0 ではみ出して描くため、ページの最前面に出す */}
                <Portal>
                    <Popover.Positioner>
                        <Popover.Content
                            ref={contentRef}
                            className={style.content}
                        >
                            <Popover.Title>
                                あそんでいたプレイヤー ({players.length}人)
                            </Popover.Title>
                            <ul className={style.list}>
                                {players.map((player) => (
                                    <li key={player.id}>
                                        {/* 押すとその人のプロフィールのシートを開く */}
                                        <button
                                            type="button"
                                            className={style.item}
                                            onClick={() => openPlayer(player)}
                                        >
                                            {/* 名前を横に文字で出すため、顔は装飾にして読み上げを重ねない */}
                                            <PlayerAvatar
                                                playerId={player.id}
                                                playerName={player.name}
                                                size="sm"
                                                decorative
                                            />
                                            <span className={style.name}>
                                                {player.name}
                                            </span>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </Popover.Content>
                    </Popover.Positioner>
                </Portal>
            </Popover.Root>
            {selected && (
                <PlayerDrawer
                    player={selected}
                    open={drawerOpen}
                    onOpenChange={setDrawerOpen}
                    // 閉じたら一覧を開いた顔の列に戻す
                    finalFocusEl={() => triggerRef.current}
                />
            )}
        </>
    );
};

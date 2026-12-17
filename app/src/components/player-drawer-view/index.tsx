import { Dialog } from "@ark-ui/react/dialog";
import { Portal } from "@ark-ui/react/portal";
import {
    Drawer,
    PlayerPhraseCard,
    useMinecraftConfig,
} from "@morinoparty/chlorophyll-react/components";
import { Link } from "@tanstack/react-router";
import { ChevronRight, MapPin, Send } from "lucide-react";
import { type ReactElement, useRef, useState } from "react";
import { sva } from "../../../styled-system/css";
import {
    formatLastSeen,
    pickPlayerBandTone,
} from "../../lib/player-drawer-facts";
import { StampGlyph } from "../../routes/_signed_in/my-page/-components/stamp-tile";
import type { Stamp } from "../../routes/_signed_in/my-page/-types/stamp";
import type {
    PlayerActivity,
    PlayerDrawerTarget,
} from "../../types/player-drawer";
import { SheetDragArea } from "../sheet-drag-area";
import { Skeleton } from "../skeleton";

// 閉じた状態のスタンプのトレイに並べる枚数。残りは「+N」のタイルで開く
const TRAY_STAMP_COUNT = 6;
// 帯の高さと、帯に重ねる顔の大きさ (枠を含む)。顔の下半分が帯の下にはみ出す
const BAND_HEIGHT = 104;
const AVATAR_SIZE = 88;
// 顔の画像として頼む大きさ (px)。ドット絵なので、表示より大きめに取って縮める
const AVATAR_PIXEL_SIZE = 128;

const playerDrawerStyle = sva({
    slots: [
        "backdrop",
        "positioner",
        "content",
        "header",
        "band",
        "avatar",
        "body",
        "heading",
        "name",
        "phrase",
        "badges",
        "badge",
        "dot",
        "facts",
        "fact",
        "factLabel",
        "factValue",
        "factNumber",
        "factUnit",
        "section",
        "sectionHeader",
        "sectionTitle",
        "sectionHint",
        "tray",
        "stamp",
        "stampImage",
        "more",
        "note",
        "menu",
        "menuRow",
        "menuIcon",
        "menuLabel",
    ],
    base: {
        // パレットの文字色を薄く敷いて、後ろの画面を沈める
        backdrop: {
            bg: "colorPalette.fg/32",
        },
        // PC でも画面幅いっぱいに広げず、本文と同じ幅で中央に寄せる
        positioner: {
            alignItems: "center",
        },
        // 開閉の動きと 85dvh で止めて中をスクロールする動きは Chlorophyll の Drawer に任せる
        content: {
            maxWidth: "md",
            // 帯を端まで敷くため、左右と上の余白は中身の側で持つ
            gap: "0",
            borderTopRadius: "3xl",
            color: "colorPalette.fg",
            lineHeight: "1.4",
        },
        // 帯と顔をつかんで下へ引くと閉じる。顔を帯に重ねるため、ここを位置の基準にする
        header: {
            position: "relative",
            // 帯からはみ出す顔の下半分の分だけ下を空ける
            paddingBottom: `${AVATAR_SIZE / 2}px`,
        },
        band: {
            // つまみ (alignSelf: center) を帯の上端の中央に置く
            display: "flex",
            flexDirection: "column",
            height: `${BAND_HEIGHT}px`,
            // つまみは白い面の上での色なので、帯の上では文字色を薄くして使う
            "& > [data-part=handle]": { bg: "colorPalette.fg/24" },
        },
        avatar: {
            position: "absolute",
            top: `${BAND_HEIGHT - AVATAR_SIZE / 2}px`,
            left: "6",
            width: `${AVATAR_SIZE}px`,
            height: `${AVATAR_SIZE}px`,
            padding: "1",
            borderRadius: "3xl",
            // 顔のまわりをパネルの色で縁取り、帯から切り抜いたように見せる
            bg: "bg.panel",
            "& img": {
                width: "full",
                height: "full",
                borderRadius: "2xl",
                // ドット絵なので、拡大してもぼかさない
                imageRendering: "pixelated",
            },
        },
        body: {
            display: "flex",
            flexDirection: "column",
            gap: "5",
            paddingX: "6",
            paddingTop: "3",
            paddingBottom:
                "max(token(spacing.10), env(safe-area-inset-bottom))",
        },
        heading: {
            display: "flex",
            flexDirection: "column",
            gap: "2",
        },
        name: {
            textStyle: "display",
            fontSize: "26px",
            fontWeight: "bold",
            color: "colorPalette.fg",
            overflowWrap: "anywhere",
        },
        // Chlorophyll の PlayerPhraseCard の枠 (アバター用の格子) は使わず、フレーズの文字だけを出す
        phrase: {
            "& > div": { display: "contents" },
        },
        badges: {
            display: "flex",
            flexWrap: "wrap",
            gap: "2",
        },
        badge: {
            display: "inline-flex",
            alignItems: "center",
            gap: "1.5",
            paddingX: "2.5",
            paddingY: "0.5",
            borderRadius: "full",
            bg: "colorPalette.surface",
            fontSize: "12px",
            fontWeight: "bold",
            color: "colorPalette.fg",
        },
        dot: {
            width: "2",
            height: "2",
            borderRadius: "full",
            bg: "colorPalette.solid",
        },
        facts: {
            display: "flex",
            gap: "2",
        },
        fact: {
            display: "flex",
            flex: "1",
            flexDirection: "column",
            gap: "0.5",
            minWidth: "0",
            paddingX: "4",
            paddingY: "3",
            borderRadius: "panel",
            bg: "colorPalette.surface",
        },
        factLabel: {
            fontSize: "12px",
            fontWeight: "medium",
            color: "colorPalette.fg.muted",
        },
        factValue: {
            display: "flex",
            alignItems: "baseline",
            gap: "1",
            whiteSpace: "nowrap",
        },
        factNumber: {
            fontSize: "22px",
            fontWeight: "bold",
            color: "colorPalette.fg",
        },
        factUnit: {
            fontSize: "12px",
            fontWeight: "medium",
            color: "colorPalette.fg.muted",
        },
        section: {
            display: "flex",
            flexDirection: "column",
            gap: "2.5",
        },
        sectionHeader: {
            display: "flex",
            flexWrap: "wrap",
            alignItems: "baseline",
            columnGap: "2",
        },
        sectionTitle: {
            fontSize: "15px",
            fontWeight: "bold",
        },
        sectionHint: {
            fontSize: "12px",
            fontWeight: "medium",
            color: "colorPalette.fg.muted",
        },
        // 7 マス (スタンプ 6 枚 + 「+N」) が幅に合わせて縮むよう、格子で並べる
        tray: {
            display: "grid",
            gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
            gap: "2",
        },
        stamp: {
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            aspectRatio: "1",
            padding: "0",
            borderWidth: "0",
            borderRadius: "panel",
            bg: "colorPalette.surface",
            overflow: "hidden",
            fontSize: "24px",
            fontWeight: "bold",
            lineHeight: "1",
            color: "colorPalette.fg.muted",
            cursor: "pointer",
            WebkitTapHighlightColor: "transparent",
            transition: "transform 0.1s, opacity 0.1s",
            _active: { transform: "scale(0.92)" },
            _disabled: { cursor: "default", opacity: "0.5" },
            // いま送った (送っている) スタンプは縁取りで示す
            "&[data-sent]": {
                outlineWidth: "2px",
                outlineStyle: "solid",
                outlineColor: "colorPalette.solid",
                outlineOffset: "-2px",
                opacity: "1",
            },
            _motionReduce: {
                transition: "none",
                _active: { transform: "none" },
            },
        },
        // 画像スタンプはタイルいっぱいに、ドット絵のまま出す
        stampImage: {
            width: "full",
            height: "full",
            objectFit: "cover",
            imageRendering: "pixelated",
        },
        more: {
            fontSize: "13px",
        },
        // 何も知らせることがないあいだは高さを持たせず、トレイと送るボタンのあいだを詰める
        note: {
            fontSize: "12px",
            fontWeight: "medium",
            color: "colorPalette.fg.muted",
            "&[data-error]": { color: "fg.error" },
        },
        menu: {
            display: "flex",
            flexDirection: "column",
            borderRadius: "panel",
            bg: "colorPalette.surface",
        },
        menuRow: {
            display: "flex",
            alignItems: "center",
            gap: "3",
            paddingX: "4",
            paddingY: "3.5",
            color: "colorPalette.fg",
            textDecoration: "none",
            borderRadius: "panel",
            _focusVisible: {
                outlineWidth: "2px",
                outlineStyle: "solid",
                outlineColor: "colorPalette.focus.ring",
            },
        },
        menuIcon: {
            flexShrink: "0",
            width: "20px",
            height: "20px",
        },
        menuLabel: {
            flex: "1",
            fontSize: "15px",
            fontWeight: "bold",
        },
    },
    variants: {
        // 帯の色。UUID から選び、明るい・暗い配色のどちらでも淡い色にする
        tone: {
            pink: { band: { bg: { base: "pink.100", _dark: "pink.900" } } },
            orange: {
                band: { bg: { base: "orange.100", _dark: "orange.900" } },
            },
            amber: { band: { bg: { base: "amber.100", _dark: "amber.900" } } },
            lime: { band: { bg: { base: "lime.100", _dark: "lime.900" } } },
            teal: { band: { bg: { base: "teal.100", _dark: "teal.900" } } },
            sky: { band: { bg: { base: "sky.100", _dark: "sky.900" } } },
            indigo: {
                band: { bg: { base: "indigo.100", _dark: "indigo.900" } },
            },
            purple: {
                band: { bg: { base: "purple.100", _dark: "purple.900" } },
            },
        },
    },
});

/** スタンプでつっついた状態。送っている最中か、送り終えたか、断られたか */
export type PlayerBoopState =
    | { status: "idle" }
    | { status: "sending"; stamp: Stamp }
    | { status: "sent"; stamp: Stamp }
    | { status: "error"; stamp: Stamp; message: string };

export interface PlayerDrawerViewProps {
    player: PlayerDrawerTarget;
    /** 押すとシートが開く部品。button など押せる要素を 1 つ渡す。open で開け閉めするときは省ける */
    children?: ReactElement;
    open?: boolean;
    /** 閉じたあとにフォーカスを戻す要素。children (開く部品) が無いときに渡す */
    finalFocusEl?: () => HTMLElement | null;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
    /** 開いているのが自分自身か。自分には送れず、つっつけない */
    isSelf: boolean;
    /** いま遊んでいるサーバーの表示名。オフラインか分からなければ null */
    serverLabel: string | null;
    /** 地図 (/map) に出ているサーバーで遊んでいるか。そのときだけ「マップで見る」を出す */
    onMap: boolean;
    /** 遊んだ記録。undefined は読み込み中、null は取れなかった */
    activity: PlayerActivity | null | undefined;
    /** 持っているお店の数。undefined は読み込み中、null は取れなかった */
    shopCount: number | null | undefined;
    /** 自分の持っているスタンプ。undefined は読み込み中、null は取れなかった */
    stamps: Stamp[] | null | undefined;
    boop: PlayerBoopState;
    onBoop: (stamp: Stamp) => void;
    /** 日数とフレーズの基準時刻 (ms)。Storybook では固定して見た目をそろえる */
    referenceTime?: number;
}

type Style = ReturnType<typeof playerDrawerStyle>;

/** 名前の下の、オンラインかどうかとサーバーのバッジ */
const PresenceBadges = ({
    style,
    isSelf,
    serverLabel,
    activity,
}: Pick<PlayerDrawerViewProps, "isSelf" | "serverLabel" | "activity"> & {
    style: Style;
}) => {
    // オンライン一覧に居れば記録を待たずにオンラインとみなす
    const online = serverLabel !== null || activity?.online === true;
    return (
        <div className={style.badges}>
            {isSelf && <span className={style.badge}>あなた</span>}
            {online && (
                <span className={style.badge}>
                    <span className={style.dot} aria-hidden="true" />
                    オンライン
                </span>
            )}
            {serverLabel && <span className={style.badge}>{serverLabel}</span>}
            {/* 記録が届いてオフラインと分かったときだけ出す */}
            {!online && activity && (
                <span className={style.badge}>オフライン</span>
            )}
        </div>
    );
};

/** 「お店」「さいごに来た日」の 2 枚。届くまでは場所取りを出し、取れなかった欄は出さない */
const ActivityFacts = ({
    style,
    activity,
    shopCount,
    online,
    now,
}: {
    style: Style;
    activity: PlayerActivity | null | undefined;
    shopCount: number | null | undefined;
    online: boolean;
    now: number;
}) => {
    const lastSeen = activity
        ? formatLastSeen(activity.lastSeenAt, online || activity.online, now)
        : null;
    const showShops = shopCount !== null;
    const showLastSeen = activity === undefined || lastSeen !== null;
    if (!showShops && !showLastSeen) return null;

    return (
        <dl className={style.facts}>
            {showShops &&
                (shopCount === undefined ? (
                    // 届いたときにシートの高さを変えないよう、同じ大きさの場所取りを出す
                    <Skeleton variant="rect" className={style.fact} />
                ) : (
                    <div className={style.fact}>
                        <dt className={style.factLabel}>お店</dt>
                        <dd className={style.factValue}>
                            <span className={style.factNumber}>
                                {shopCount.toLocaleString("ja-JP")}
                            </span>
                            <span className={style.factUnit}>軒</span>
                        </dd>
                    </div>
                ))}
            {showLastSeen &&
                (lastSeen === null ? (
                    <Skeleton variant="rect" className={style.fact} />
                ) : (
                    <div className={style.fact}>
                        <dt className={style.factLabel}>さいごに来た日</dt>
                        <dd className={style.factValue}>
                            <span className={style.factNumber}>{lastSeen}</span>
                        </dd>
                    </div>
                ))}
        </dl>
    );
};

/** 送ったあと・失敗したときに、トレイの下に出す一言 */
const boopNote = (boop: PlayerBoopState, playerName: string) => {
    switch (boop.status) {
        case "sending":
            return "つっついています…";
        case "sent":
            return `${boop.stamp.emoji ?? boop.stamp.label} で ${playerName} をつっついたよ`;
        case "error":
            return boop.message;
        default:
            return "";
    }
};

/** 持っているスタンプを並べ、押すとそのスタンプで相手をつっつく */
const StampPoke = ({
    style,
    playerName,
    stamps,
    boop,
    onBoop,
}: {
    style: Style;
    playerName: string;
    stamps: Stamp[] | null | undefined;
    boop: PlayerBoopState;
    onBoop: (stamp: Stamp) => void;
}) => {
    const [expanded, setExpanded] = useState(false);
    // スタンプが取れない・1 枚も無いときは、つっつく欄ごと出さない
    if (stamps === null || stamps?.length === 0) return null;

    const hidden = stamps ? stamps.length - TRAY_STAMP_COUNT : 0;
    // 7 枚以下なら全部、それより多ければ 6 枚と「+N」。開いたあとは全部並べる
    const visible = stamps
        ? expanded || hidden <= 1
            ? stamps
            : stamps.slice(0, TRAY_STAMP_COUNT)
        : [];
    const sending = boop.status === "sending";
    const markedCode = boop.status === "idle" ? null : boop.stamp.shortCode;

    return (
        <section className={style.section} aria-label="スタンプでつっつく">
            <div className={style.sectionHeader}>
                <h3 className={style.sectionTitle}>スタンプでつっつく</h3>
                <span className={style.sectionHint}>
                    えらぶと {playerName} に届く
                </span>
            </div>
            <div className={style.tray}>
                {stamps === undefined
                    ? // 届くまでは 7 マス分の場所取り
                      Array.from(
                          { length: TRAY_STAMP_COUNT + 1 },
                          (_, index) => (
                              <Skeleton
                                  key={index}
                                  variant="rect"
                                  className={style.stamp}
                              />
                          ),
                      )
                    : visible.map((stamp) => (
                          <button
                              key={stamp.shortCode}
                              type="button"
                              className={style.stamp}
                              aria-label={`${stamp.label} でつっつく`}
                              title={stamp.label}
                              // 送っている間は二重に送らないよう、ほかのスタンプも押せなくする
                              disabled={sending}
                              data-sent={
                                  markedCode === stamp.shortCode
                                      ? ""
                                      : undefined
                              }
                              onClick={() => onBoop(stamp)}
                          >
                              <StampGlyph
                                  stamp={stamp}
                                  imageClassName={style.stampImage}
                              />
                          </button>
                      ))}
                {stamps && !expanded && hidden > 1 && (
                    <button
                        type="button"
                        className={style.stamp}
                        aria-label={`ほかのスタンプ ${hidden} 枚を見る`}
                        onClick={() => setExpanded(true)}
                    >
                        <span className={style.more}>+{hidden}</span>
                    </button>
                )}
            </div>
            {/* 送れたか・断られたかを読み上げでも知らせる */}
            <p
                className={style.note}
                aria-live="polite"
                data-error={boop.status === "error" ? "" : undefined}
            >
                {boopNote(boop, playerName)}
            </p>
        </section>
    );
};

/** シートの中身 */
const PlayerDrawerBody = ({
    player,
    isSelf,
    serverLabel,
    onMap,
    activity,
    shopCount,
    stamps,
    boop,
    onBoop,
    referenceTime,
}: Omit<
    PlayerDrawerViewProps,
    "children" | "open" | "defaultOpen" | "onOpenChange" | "finalFocusEl"
>) => {
    const style = playerDrawerStyle({ tone: pickPlayerBandTone(player.id) });
    const { avatarUrl } = useMinecraftConfig();
    // 開いた時刻で固定し、開いているあいだに日付や文言が揺れないようにする
    const [openedAt] = useState(() => referenceTime ?? Date.now());
    const online = serverLabel !== null || activity?.online === true;

    return (
        <>
            {/* 帯と顔をつかんで下へ引くと閉じる */}
            <SheetDragArea className={style.header}>
                <div className={style.band}>
                    <Drawer.Handle />
                </div>
                <div className={style.avatar}>
                    {/* 名前を見出しで読ませるため、顔は飾りにする */}
                    <img
                        src={avatarUrl(player.id, AVATAR_PIXEL_SIZE)}
                        alt=""
                        width={AVATAR_SIZE}
                        height={AVATAR_SIZE}
                    />
                </div>
            </SheetDragArea>
            <div className={style.body}>
                <div className={style.heading}>
                    {/* Drawer.Title は余白付きの見た目を持つため、Ark UI の Dialog.Title で見出しだけを結び付ける */}
                    <Dialog.Title className={style.name}>
                        {player.name}
                    </Dialog.Title>
                    {/* フレーズは オンライン一覧と同じく Chlorophyll の randomPhrase で作る */}
                    <div className={style.phrase}>
                        <PlayerPhraseCard.Root
                            playerId={player.id}
                            playerName={player.name}
                            referenceTime={openedAt}
                        >
                            <PlayerPhraseCard.Phrase />
                        </PlayerPhraseCard.Root>
                    </div>
                    <PresenceBadges
                        style={style}
                        isSelf={isSelf}
                        serverLabel={serverLabel}
                        activity={activity}
                    />
                </div>
                <ActivityFacts
                    style={style}
                    activity={activity}
                    shopCount={shopCount}
                    online={online}
                    now={openedAt}
                />
                {!isSelf && (
                    <StampPoke
                        style={style}
                        playerName={player.name}
                        stamps={stamps}
                        boop={boop}
                        onBoop={onBoop}
                    />
                )}
                {(!isSelf || onMap) && (
                    <nav className={style.menu} aria-label="この人に">
                        {onMap && (
                            <Link
                                to="/map"
                                // 地図でこの人のいる位置へ飛ぶ。ワールドは仮に入れ、地図の画面がその人のいるワールドと座標に直す
                                search={{
                                    world: "minecraft_overworld",
                                    player: player.name,
                                }}
                                className={style.menuRow}
                            >
                                <MapPin
                                    className={style.menuIcon}
                                    aria-hidden="true"
                                />
                                <span className={style.menuLabel}>
                                    マップで見る
                                </span>
                                <ChevronRight
                                    className={style.menuIcon}
                                    aria-hidden="true"
                                />
                            </Link>
                        )}
                        {!isSelf && (
                            <Link
                                to="/wallet/send"
                                // 送り先の欄に名前を入れて開く。UUID は送金ページで引き直す
                                search={{ to: player.name }}
                                className={style.menuRow}
                            >
                                <Send
                                    className={style.menuIcon}
                                    aria-hidden="true"
                                />
                                <span className={style.menuLabel}>
                                    どんぐりを送る
                                </span>
                                <ChevronRight
                                    className={style.menuIcon}
                                    aria-hidden="true"
                                />
                            </Link>
                        )}
                    </nav>
                )}
            </div>
        </>
    );
};

/**
 * プレイヤーのプロフィールを下から出すシート (見た目だけ)。
 * children を押すと開く。データの取得と送信は PlayerDrawer が行う
 */
export const PlayerDrawerView = ({
    children,
    open,
    defaultOpen,
    onOpenChange,
    finalFocusEl,
    ...bodyProps
}: PlayerDrawerViewProps) => {
    const style = playerDrawerStyle();
    const contentRef = useRef<HTMLDivElement>(null);
    return (
        // フォーカストラップ・Esc で閉じる・閉じたあとのフォーカスの戻し先は Drawer (Ark UI の Dialog) に任せる
        <Drawer.Root
            placement="bottom"
            open={open}
            defaultOpen={defaultOpen}
            onOpenChange={(details) => onOpenChange?.(details.open)}
            lazyMount
            unmountOnExit
            // 開いた直後に最初のスタンプへフォーカスが当たり、Enter で誤ってつっつかないよう、シート自体に当てる
            initialFocusEl={() => contentRef.current}
            finalFocusEl={finalFocusEl}
        >
            {children && <Drawer.Trigger asChild>{children}</Drawer.Trigger>}
            <Portal>
                <Drawer.Backdrop className={style.backdrop} />
                <Drawer.Positioner className={style.positioner}>
                    <Drawer.Content ref={contentRef} className={style.content}>
                        <PlayerDrawerBody {...bodyProps} />
                    </Drawer.Content>
                </Drawer.Positioner>
            </Portal>
        </Drawer.Root>
    );
};

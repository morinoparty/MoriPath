import { Dialog } from "@ark-ui/react/dialog";
import { Portal } from "@ark-ui/react/portal";
import {
    Drawer,
    IconButton,
    PlayerAvatar,
} from "@morinoparty/chlorophyll-react/components";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Info } from "lucide-react";
import type { ReactNode } from "react";
import { sva } from "../../../../../../styled-system/css";
import { SheetDragArea } from "../../../../../components/sheet-drag-area";
import type { PublishedPost } from "../../../../../lib/moristagram/published-post";
import { getServerLabel } from "../../../../../lib/server-labels";
import { getStationMapSearch } from "../../-functions/get-station-map-search";
import { playerNameOf } from "../../-functions/player-name";
import { describePostCoordinates } from "../../-functions/post-coordinates";
import { PostedAt } from "../posted-at";

const postInfoSheetStyle = sva({
    slots: [
        "trigger",
        "backdrop",
        "positioner",
        "content",
        "title",
        "facts",
        "fact",
        "label",
        "value",
        "main",
        "note",
        "mapLink",
        "stationLink",
        "players",
        "player",
    ],
    base: {
        // 投稿した人の行に並べる、地の色になじむ丸いボタン
        trigger: {
            flexShrink: "0",
            color: "colorPalette.fg",
        },
        // 画面の地の色を薄く敷いて、後ろの投稿を沈める (お店のシートと同じ)
        backdrop: {
            bg: "colorPalette.fg/32",
        },
        positioner: {
            alignItems: "center",
        },
        // 開閉のアニメーションと、背が高いときに中をスクロールする動きは Chlorophyll の Drawer に任せる
        content: {
            alignItems: "stretch",
            gap: "5",
            maxWidth: "md",
            paddingX: "6",
            // ホームインジケーターのある端末では、その分だけ下を空ける
            paddingBottom:
                "max(token(spacing.10), env(safe-area-inset-bottom))",
            borderTopRadius: "28px",
            color: "colorPalette.fg",
        },
        title: {
            fontSize: "18px",
            fontWeight: "bold",
            lineHeight: "1.5",
            color: "colorPalette.fg",
        },
        facts: {
            display: "flex",
            flexDirection: "column",
            gap: "4",
            margin: "0",
        },
        // 項目名を左の決まった幅に薄く、値を右に並べる。線も面も使わない
        fact: {
            display: "flex",
            gap: "3",
        },
        label: {
            flexShrink: "0",
            width: "88px",
            fontSize: "13px",
            fontWeight: "medium",
            lineHeight: "1.7",
            color: "colorPalette.fg.muted",
        },
        value: {
            display: "flex",
            flex: "1",
            flexDirection: "column",
            alignItems: "flex-start",
            minWidth: "0",
            margin: "0",
            overflowWrap: "anywhere",
        },
        main: {
            fontSize: "15px",
            fontWeight: "medium",
            lineHeight: "1.5",
            fontVariantNumeric: "tabular-nums",
            color: "colorPalette.fg",
        },
        note: {
            fontSize: "13px",
            lineHeight: "1.5",
            color: "colorPalette.fg.muted",
        },
        // 撮影した場所を /map で開くリンク。値の下に小さく添える
        mapLink: {
            fontSize: "13px",
            fontWeight: "bold",
            lineHeight: "1.5",
            color: "colorPalette.fg.accent",
            textDecoration: "none",
            _hover: { textDecoration: "underline" },
        },
        // 駅名は文字の見た目のまま、下線で /map へ飛べることを示す
        stationLink: {
            color: "inherit",
            textDecoration: "underline",
            textDecorationColor: "colorPalette.fg/40",
            textUnderlineOffset: "3px",
            _hover: { textDecorationColor: "currentColor" },
        },
        players: {
            display: "flex",
            flexDirection: "column",
            gap: "2",
            listStyle: "none",
            margin: "0",
            padding: "0",
        },
        player: {
            display: "flex",
            alignItems: "center",
            gap: "2",
            minWidth: "0",
            fontSize: "15px",
            fontWeight: "medium",
            color: "colorPalette.fg",
        },
    },
});

type PostInfoClasses = ReturnType<typeof postInfoSheetStyle>;

/** 項目名と値の 1 行 */
const Fact = ({
    classes,
    label,
    children,
}: {
    classes: PostInfoClasses;
    label: string;
    children: ReactNode;
}) => (
    <div className={classes.fact}>
        <dt className={classes.label}>{label}</dt>
        <dd className={classes.value}>{children}</dd>
    </div>
);

/** 撮った日時・場所・一緒にいた人・シェーダー・座標のうち、載っているものだけを並べる */
const PostFacts = ({
    post,
    classes,
}: {
    post: PublishedPost;
    classes: PostInfoClasses;
}) => {
    const { place, shader, companions } = post;
    // 駅の位置は AdvanceRailway にしか無いため、シートを開いたときに引く。引けるまでは文字だけ出す
    const { data: stationMapSearch } = useQuery({
        queryKey: ["moristagram", "station-map-search", post.id],
        queryFn: () => getStationMapSearch({ data: { id: post.id } }),
        enabled: place !== null,
        staleTime: Number.POSITIVE_INFINITY,
        retry: false,
    });
    // 座標は載せると選ばれたときだけ届く
    const coordinates = post.coordinates
        ? describePostCoordinates(post.server, post.coordinates)
        : null;
    return (
        <dl className={classes.facts}>
            <Fact classes={classes} label="撮った日時">
                <PostedAt className={classes.main} postedAt={post.capturedAt} />
            </Fact>
            {place && (
                <Fact classes={classes} label="場所">
                    <span className={classes.main}>
                        {stationMapSearch ? (
                            <Link
                                to="/map"
                                search={stationMapSearch}
                                className={classes.stationLink}
                            >
                                {place.stationName}
                            </Link>
                        ) : (
                            place.stationName
                        )}
                    </span>
                    {place.townLabel && (
                        <span className={classes.note}>{place.townLabel}</span>
                    )}
                </Fact>
            )}
            {companions.length > 0 && (
                <Fact classes={classes} label="一緒にいた人">
                    <ul className={classes.players}>
                        {companions.map((player) => (
                            <li key={player.id} className={classes.player}>
                                <PlayerAvatar
                                    playerId={player.id}
                                    playerName={player.name ?? ""}
                                    size="sm"
                                    decorative
                                />
                                <span>{playerNameOf(player)}</span>
                            </li>
                        ))}
                    </ul>
                </Fact>
            )}
            {shader && (
                <Fact classes={classes} label="シェーダー">
                    <span className={classes.main}>{shader.pack}</span>
                    {shader.profile && (
                        <span className={classes.note}>{shader.profile}</span>
                    )}
                </Fact>
            )}
            {coordinates && (
                <Fact classes={classes} label="座標">
                    <span className={classes.main}>{coordinates.position}</span>
                    <span className={classes.note}>
                        {coordinates.whereLabel}
                    </span>
                    {coordinates.mapSearch && (
                        <Link
                            to="/map"
                            search={coordinates.mapSearch}
                            className={classes.mapLink}
                        >
                            マップで見る
                        </Link>
                    )}
                </Fact>
            )}
            {/* 座標を記録しない投稿でも、どのサーバーで撮ったかは出す */}
            {!coordinates && (
                <Fact classes={classes} label="サーバー">
                    <span className={classes.main}>
                        {getServerLabel(post.server)}
                    </span>
                </Fact>
            )}
        </dl>
    );
};

export interface PostInfoSheetProps {
    post: PublishedPost;
    /** 最初から開いておく (Storybook で中身を見るため) */
    defaultOpen?: boolean;
}

/** 投稿の撮影情報を下から出すシート。投稿した人の行の「情報」ボタンで開く */
export const PostInfoSheet = ({ post, defaultOpen }: PostInfoSheetProps) => {
    const classes = postInfoSheetStyle();
    return (
        // フォーカストラップ・Esc で閉じる・閉じたあとのフォーカスの戻し先は Drawer (Ark UI の Dialog) に任せる
        <Drawer.Root
            placement="bottom"
            defaultOpen={defaultOpen}
            lazyMount
            unmountOnExit
        >
            <Drawer.Trigger asChild>
                <IconButton
                    className={classes.trigger}
                    size="sm"
                    shape="circle"
                    aria-label="情報"
                >
                    <Info />
                </IconButton>
            </Drawer.Trigger>
            <Portal>
                <Drawer.Backdrop className={classes.backdrop} />
                <Drawer.Positioner className={classes.positioner}>
                    <Drawer.Content className={classes.content}>
                        {/* つまみと見出しをつかんで下へ引くと閉じる */}
                        <SheetDragArea>
                            <Drawer.Handle />
                            {/* Drawer.Title は余白付きの見た目を持つため、Ark UI の Dialog.Title で見出しだけを結び付ける */}
                            <Dialog.Title className={classes.title}>
                                この一枚について
                            </Dialog.Title>
                        </SheetDragArea>
                        <PostFacts post={post} classes={classes} />
                    </Drawer.Content>
                </Drawer.Positioner>
            </Portal>
        </Drawer.Root>
    );
};

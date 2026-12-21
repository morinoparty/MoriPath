import { PlayerAvatar } from "@morinoparty/chlorophyll-react/components";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { cx, sva } from "../../../../../../styled-system/css";
import type { PostPlayer } from "../../../../../lib/moristagram/published-post";
import { playerNameOf } from "../../-functions/player-name";

const postAuthorStyle = sva({
    slots: ["root", "link", "text", "name", "note"],
    base: {
        root: {
            display: "flex",
            alignItems: "center",
            gap: "3",
            minWidth: "0",
        },
        // 撮影者の一覧へのリンクにしたとき。一覧では投稿全体を覆う詳細へのリンクより上に置く
        link: {
            position: "relative",
            zIndex: "1",
            color: "inherit",
            textDecoration: "none",
            borderRadius: "md",
            _hover: { "& [data-name]": { textDecoration: "underline" } },
            _focusVisible: {
                outlineWidth: "2px",
                outlineStyle: "solid",
                outlineColor: "colorPalette.focus.ring",
                outlineOffset: "2px",
            },
        },
        text: {
            display: "flex",
            flexDirection: "column",
            minWidth: "0",
            lineHeight: "1.5",
        },
        // 長い名前や駅の名前は 1 行に収め、となりの時刻やボタンを押し出さない
        name: {
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            fontSize: "15px",
            fontWeight: "bold",
            color: "colorPalette.fg",
        },
        note: {
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            fontSize: "12px",
            fontVariantNumeric: "tabular-nums",
            color: "colorPalette.fg.muted",
        },
    },
});

export interface PostAuthorProps {
    /** 撮影したプレイヤー */
    player: PostPlayer;
    /** 名前の下に添える 1 行 (一覧では場所、詳細では投稿した時刻)。無ければ名前だけ */
    note?: ReactNode;
    /** 撮影者の一覧へのリンクにするか。一覧と詳細ではリンクにし、自分の下書きの投稿画面ではしない */
    linked?: boolean;
}

/** 投稿した人の顔と名前。名前の下に 1 行の補足を添えられ、撮影者の一覧へのリンクにもできる */
export const PostAuthor = ({
    player,
    note,
    linked = false,
}: PostAuthorProps) => {
    const style = postAuthorStyle();
    const content = (
        <>
            <PlayerAvatar
                playerId={player.id}
                playerName={player.name ?? ""}
                size="sm"
                decorative
            />
            <div className={style.text}>
                <span className={style.name} data-name>
                    {playerNameOf(player)}
                </span>
                {note && <span className={style.note}>{note}</span>}
            </div>
        </>
    );
    if (!linked) {
        return <div className={style.root}>{content}</div>;
    }
    return (
        <Link
            to="/moristagram/players/$playerId"
            params={{ playerId: player.id }}
            className={cx(style.root, style.link)}
            // 補足 (場所や時刻) まで読み上げると行き先が分かりにくいため、名前と行き先だけを名前にする
            aria-label={`${playerNameOf(player)} の投稿を見る`}
        >
            {content}
        </Link>
    );
};

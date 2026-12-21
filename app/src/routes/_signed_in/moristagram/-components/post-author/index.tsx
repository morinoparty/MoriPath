import { PlayerAvatar } from "@morinoparty/chlorophyll-react/components";
import type { ReactNode } from "react";
import { sva } from "../../../../../../styled-system/css";
import type { PostPlayer } from "../../../../../lib/moristagram/published-post";
import { playerNameOf } from "../../-functions/player-name";

const postAuthorStyle = sva({
    slots: ["root", "text", "name", "note"],
    base: {
        root: {
            display: "flex",
            alignItems: "center",
            gap: "3",
            minWidth: "0",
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
}

/** 投稿した人の顔と名前。名前の下に 1 行の補足を添えられる */
export const PostAuthor = ({ player, note }: PostAuthorProps) => {
    const style = postAuthorStyle();
    return (
        <div className={style.root}>
            <PlayerAvatar
                playerId={player.id}
                playerName={player.name ?? ""}
                size="sm"
                decorative
            />
            <div className={style.text}>
                <span className={style.name}>{playerNameOf(player)}</span>
                {note && <span className={style.note}>{note}</span>}
            </div>
        </div>
    );
};

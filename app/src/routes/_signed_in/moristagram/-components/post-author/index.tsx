import { PlayerAvatar } from "@morinoparty/chlorophyll-react/components";
import { sva } from "../../../../../../styled-system/css";
import type { PostPlayer } from "../../../../../lib/moristagram/published-post";
import { OwnerName } from "../../../shop/-components/owner-name";
import { formatPostedAt, postedAtIso } from "../../-functions/format-posted-at";

const postAuthorStyle = sva({
    slots: ["root", "text", "name", "time"],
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
        },
        // 長い名前は 1 行に収め、時刻の行を押し出さない
        name: {
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            fontSize: "15px",
            fontWeight: "bold",
            lineHeight: "1.5",
            color: "colorPalette.fg",
        },
        time: {
            fontSize: "12px",
            lineHeight: "1.5",
            fontVariantNumeric: "tabular-nums",
            color: "colorPalette.fg.muted",
        },
    },
});

export interface PostAuthorProps {
    /** 撮影したプレイヤー */
    player: PostPlayer;
    /** 投稿した時刻 (UNIX 秒) */
    postedAt: number;
}

/** 投稿した人の顔と名前、投稿した日時 */
export const PostAuthor = ({ player, postedAt }: PostAuthorProps) => {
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
                <span className={style.name}>
                    <OwnerName owner={player} />
                </span>
                <time className={style.time} dateTime={postedAtIso(postedAt)}>
                    {formatPostedAt(postedAt)}
                </time>
            </div>
        </div>
    );
};

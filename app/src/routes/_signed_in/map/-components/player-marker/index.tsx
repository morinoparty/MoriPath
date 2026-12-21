import { PlayerMap } from "@morinoparty/chlorophyll-react/components";
import { css } from "../../../../../../styled-system/css";

const playerMarkerStyle = css({
    // 座標の位置にマーカーの中心を合わせる
    position: "absolute",
    left: 0,
    top: 0,
    transform: "translate(-50%, -50%)",
    pointerEvents: "none",
    "& > *": {
        boxShadow: "chrome",
    },
});

export interface PlayerMarkerProps {
    playerId: string;
    playerName: string;
}

/** 地図上のプレイヤー。自分もほかのプレイヤーも、顔と名前のチップで出す */
export const PlayerMarker = ({ playerId, playerName }: PlayerMarkerProps) => (
    <div className={playerMarkerStyle}>
        <PlayerMap playerId={playerId} playerName={playerName} />
    </div>
);

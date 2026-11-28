import { findServerLabel } from "../../../../lib/server-labels";
import type { OnlinePlayer } from "../../-types/online-player";
import type { PlayerPresence } from "../-types/my-page";

/**
 * ネットワーク全体のオンライン一覧から、自分のオンライン状況を求める
 *
 * @param players オンライン一覧。まだ届いていない・取得できなかったときは null
 * @param playerId 自分の UUID。分からなければ null
 * @param fallback loader で取った状況。一覧が使えないときはこれを出す
 */
export const toLivePresence = (
    players: OnlinePlayer[] | null | undefined,
    playerId: string | null,
    fallback: PlayerPresence | null,
): PlayerPresence | null => {
    if (!players || !playerId) {
        return fallback;
    }
    const self = players.find((player) => player.id === playerId);
    // getPlayerData と同じく、知らないサーバーにいるときはオフライン扱いにする
    const serverName = self ? findServerLabel(self.server) : null;
    return serverName
        ? { online: true, serverName }
        : { online: false, serverName: null };
};

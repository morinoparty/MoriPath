import { env } from "cloudflare:workers";
import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { authMiddleware } from "../../../../lib/auth-middleware";
import { postIdSchema } from "../../../../lib/moristagram/capture-token";
import { fetchStationDtos } from "../../map/-functions/advance-railway-api";
import {
    type StationMapSearch,
    stationMapSearchOf,
} from "./station-map-search";

/**
 * 投稿の「場所」の駅を /map で開くための search を返す。情報シートを開いたときだけ呼ぶ。
 * 駅の位置は AdvanceRailway にしか無いため、ここで引く。AdvanceRailway は main にしか無い。
 * 投稿済みでない・駅が無い・引けないときは null で、駅名はリンクにせず文字だけ出す
 */
export const getStationMapSearch = createServerFn()
    // RPC として直接呼べるため、ここでもサインインを確かめる
    .middleware([authMiddleware])
    .validator(z.object({ id: z.string() }))
    .handler(async ({ data: { id } }): Promise<StationMapSearch | null> => {
        if (!postIdSchema.safeParse(id).success) {
            return null;
        }
        // 投稿済みのものだけを読む。ワールドは駅を探すのにだけ使い、返さない
        const row = await env.MORISTAGRAM_DB.prepare(
            `SELECT station_id, world FROM moristagram_posts
             WHERE id = ? AND status = 'posted' AND server = 'main' AND station_id IS NOT NULL`,
        )
            .bind(id)
            .first<{ station_id: string; world: string }>();
        if (!row) {
            return null;
        }
        try {
            return stationMapSearchOf(
                await fetchStationDtos(getRequest().headers),
                { stationId: row.station_id, world: row.world },
            );
        } catch (error) {
            console.warn("駅の位置を引けません:", error);
            return null;
        }
    });

import { env } from "cloudflare:workers";
import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { authMiddleware } from "../../../../../lib/auth-middleware";
import { getPlayerUuid } from "../../../../../lib/moristagram/player-uuid";
import {
    findPost,
    type PostRow,
} from "../../../../../lib/moristagram/post-row";
import {
    discardDraft,
    publishDraft,
    type PublishedContent,
} from "../../../../../lib/moristagram/settle-draft";
import { fetchStationDtos } from "../../../map/-functions/advance-railway-api";
import { townSlugByStationSlug } from "../../../map/transit/-functions/town-stations";
import type { SettleResult } from "../-types/post-draft";
import { publishInputSchema } from "./post-input";
import { shaderPackOf } from "./shader-pack";

const rejected = (message: string): SettleResult => ({
    settled: false,
    message,
});

/** 自分の下書きに対してだけ settle を行う。本人のものでないか、もう下書きでなければ何もしない */
const settleOwnDraft = async (
    id: string,
    settle: (draft: PostRow, headers: Headers) => Promise<SettleResult>,
): Promise<SettleResult> => {
    const { headers } = getRequest();
    const playerUuid = await getPlayerUuid(headers);
    if (!playerUuid) {
        return rejected(
            "ログインを確かめられませんでした。少し待ってから、もう一度お試しください",
        );
    }
    const post = await findPost(env.MORISTAGRAM_DB, id);
    if (post?.player_uuid !== playerUuid || post.status !== "draft") {
        return { settled: true };
    }
    return settle(post, headers);
};

/** 選ばれた駅を一覧で確かめ、今の駅名と街を返す。一覧を取れないか、選べない駅なら null */
const findStation = async (
    draft: PostRow,
    stationId: string,
    headers: Headers,
): Promise<PublishedContent["station"]> => {
    // AdvanceRailway は main にしか無い
    if (draft.server !== "main") {
        return null;
    }
    try {
        const station = (await fetchStationDtos(headers)).find(
            ({ id, world }) => id === stationId && world === draft.world,
        );
        return station
            ? {
                  id: station.id,
                  name: station.name,
                  townSlug: townSlugByStationSlug[station.slug] ?? null,
              }
            : null;
    } catch (error) {
        console.warn("場所を確かめられません:", error);
        return null;
    }
};

/** 自分の下書きを投稿する */
export const publishPost = createServerFn({ method: "POST" })
    // RPC として直接呼べるため、ここでもサインインを確かめる
    .middleware([authMiddleware])
    .validator(publishInputSchema)
    .handler(({ data }) =>
        settleOwnDraft(data.id, async (draft, headers) => {
            const nearby: string[] = JSON.parse(draft.nearby);
            if (!data.companions.every((uuid) => nearby.includes(uuid))) {
                return rejected("近くにいなかった人は選べません");
            }
            const station =
                data.stationId === null
                    ? null
                    : await findStation(draft, data.stationId, headers);
            if (data.stationId !== null && !station) {
                return rejected(
                    "場所を確かめられませんでした。もう一度試すか、場所を選ばずに投稿してください",
                );
            }
            await publishDraft(env.MORISTAGRAM_DB, draft.id, {
                caption: data.caption || null,
                station,
                companions: data.companions,
                showShader: data.showShader && shaderPackOf(draft) !== null,
                showCoordinates: data.showCoordinates,
            });
            // 同時に押された別の操作が先に終わっていても、もう下書きではない
            return { settled: true };
        }),
    );

/** 自分の下書きを破棄する */
export const discardPost = createServerFn({ method: "POST" })
    // RPC として直接呼べるため、ここでもサインインを確かめる
    .middleware([authMiddleware])
    .validator(z.object({ id: z.string() }))
    .handler(({ data }) =>
        settleOwnDraft(data.id, async (draft) => {
            await discardDraft(env.MORISTAGRAM_DB, draft.id);
            return { settled: true };
        }),
    );

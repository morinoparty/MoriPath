import { env } from "cloudflare:workers";
import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { authMiddleware } from "../../../../../lib/auth-middleware";
import { areCompanionCandidates } from "../../../../../lib/moristagram/companion-candidates";
import { getPlayerUuid } from "../../../../../lib/moristagram/player-uuid";
import {
    isValidCrop,
    isWholeImage,
} from "../../../../../lib/moristagram/post-crop";
import { notifyPost } from "../../../../../lib/moristagram/post-notification";
import {
    findPost,
    type PostRow,
} from "../../../../../lib/moristagram/post-row";
import {
    discardDraft,
    publishDraft,
    type PublishedContent,
} from "../../../../../lib/moristagram/settle-draft";
import { getMcApiUrl } from "../../../../../lib/player-api";
import { lookupPlayerNames } from "../../../../../lib/player-names";
import { runInBackground } from "../../../../../lib/run-in-background";
import { fetchStationDtos } from "../../../map/-functions/advance-railway-api";
import { townSlugByStationSlug } from "../../../map/transit/-functions/town-stations";
import type { SettleResult } from "../-types/post-draft";
import { type PublishInput, publishInputSchema } from "./post-input";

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

/** 投稿を Discord に知らせる。webhook の無い環境 (Preview など) では何もしない */
const announcePost = async (
    draft: PostRow,
    { caption, previewImage }: PublishInput,
    station: PublishedContent["station"],
    origin: string,
): Promise<void> => {
    const webhookUrl = env.MORISTAGRAM_WEBHOOK_URL;
    if (!webhookUrl) {
        return;
    }
    const names = await lookupPlayerNames(getMcApiUrl(), [draft.player_uuid]);
    await notifyPost(webhookUrl, {
        postUrl: `${origin}/moristagram/${draft.id}`,
        playerName: names.get(draft.player_uuid) ?? null,
        caption: caption || null,
        stationName: station?.name ?? null,
        previewImage,
    });
};

/** 自分の下書きを投稿する */
export const publishPost = createServerFn({ method: "POST" })
    // RPC として直接呼べるため、ここでもサインインを確かめる
    .middleware([authMiddleware])
    .validator(publishInputSchema)
    .handler(({ data }) =>
        settleOwnDraft(data.id, async (draft, headers) => {
            // 選べるのは、撮影したとき近くか同じサーバーにいた人だけ
            if (!areCompanionCandidates(draft, data.companions)) {
                return rejected("同じサーバーにいなかった人は選べません");
            }
            // 切り抜きは、保存してある画像の幅と高さで確かめる (送られた値の大きさは信じない)
            if (data.crop && !isValidCrop(data.crop, draft)) {
                return rejected(
                    "切り抜きの範囲を確かめられませんでした。切り抜き直してから投稿してね。",
                );
            }
            const station =
                data.stationId === null
                    ? null
                    : await findStation(draft, data.stationId, headers);
            if (data.stationId !== null && !station) {
                return rejected(
                    "えらんだ駅が見つからず、投稿できませんでした。もう一度ためすか、場所を「選ばない」にして投稿してね。",
                );
            }
            const published = await publishDraft(env.MORISTAGRAM_DB, draft.id, {
                caption: data.caption || null,
                station,
                companions: data.companions,
                showCoordinates: data.showCoordinates,
                // 画像全体と同じ範囲は、切り抜かないものとして保存する
                crop:
                    data.crop && !isWholeImage(data.crop, draft)
                        ? data.crop
                        : null,
            });
            // 同時に 2 回押されても、知らせるのは投稿にした 1 回だけ。Discord の遅れや失敗は投稿に影響させない
            if (published) {
                const { origin } = new URL(getRequest().url);
                runInBackground(announcePost(draft, data, station, origin));
            }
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

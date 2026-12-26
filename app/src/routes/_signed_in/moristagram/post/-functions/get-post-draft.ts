import { env } from "cloudflare:workers";
import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { authMiddleware } from "../../../../../lib/auth-middleware";
import { blurhashPlaceholderUrl } from "../../../../../lib/moristagram/blurhash";
import { companionCandidatesOf } from "../../../../../lib/moristagram/companion-candidates";
import { getPlayerUuid } from "../../../../../lib/moristagram/player-uuid";
import {
    findPost,
    type PostRow,
} from "../../../../../lib/moristagram/post-row";
import { getMcApiUrl } from "../../../../../lib/player-api";
import { lookupPlayerNames } from "../../../../../lib/player-names";
import { redirectToUnavailable } from "../../../../../lib/unavailable-redirect";
import { fetchStationDtos } from "../../../map/-functions/advance-railway-api";
import type { PostDraftResult, StationCandidate } from "../-types/post-draft";
import { nearestStations } from "./nearest-stations";

/** 場所の候補。AdvanceRailway は main にしか無いので、ほかのサーバーでは空。取れなければ null */
const loadStations = async (
    post: PostRow,
    headers: Headers,
): Promise<StationCandidate[] | null> => {
    if (post.server !== "main") {
        return [];
    }
    try {
        return nearestStations(await fetchStationDtos(headers), post);
    } catch (error) {
        console.warn("場所の候補を取得できません:", error);
        return null;
    }
};

/** 投稿画面に出す、自分の下書きを取る */
export const getPostDraft = createServerFn()
    // RPC として直接呼べるため、ここでもサインインを確かめる
    .middleware([authMiddleware])
    .validator(z.object({ id: z.string() }))
    .handler(async ({ data: { id } }): Promise<PostDraftResult> => {
        const { headers } = getRequest();
        const playerUuid = await getPlayerUuid(headers);
        if (!playerUuid) {
            // 本人か確かめられないときは、つながってからこの画面に戻れる案内へ送る
            throw redirectToUnavailable(
                `/moristagram/post?${new URLSearchParams({ id })}`,
            );
        }
        const post = await findPost(env.MORISTAGRAM_DB, id);
        if (post?.player_uuid !== playerUuid) {
            // 別のアカウントで開いていると気付けるよう、いまログインしている本人の名前だけを添える
            const names = await lookupPlayerNames(getMcApiUrl(), [playerUuid]);
            return {
                kind: "not-found",
                account: {
                    id: playerUuid,
                    name: names.get(playerUuid) ?? null,
                },
            };
        }
        // 本人のものだと分かったあとは、今の状態をそのまま伝える
        if (post.status !== "draft") {
            return { kind: post.status };
        }
        // 近くにいた人と、同じサーバーにいたほかの人。どちらも本人にだけ返す
        const candidates = companionCandidatesOf(post);
        // 場所の候補と、近くにいた人の名前を並べて取る (名前が引けなくてもフォームは出す)
        const [stations, names] = await Promise.all([
            loadStations(post, headers),
            lookupPlayerNames(getMcApiUrl(), [
                playerUuid,
                ...candidates.map(({ uuid }) => uuid),
            ]),
        ]);
        return {
            kind: "draft",
            draft: {
                id,
                player: {
                    id: playerUuid,
                    name: names.get(playerUuid) ?? null,
                },
                // 画面の <img> が CORS なしで取り置いたものを canvas で使わないよう、大きさをカード専用にする
                avatarUrl: `${getMcApiUrl()}/v1/players/${playerUuid}/avatar?size=112`,
                imageUrl: `/api/moristagram/images/${id}`,
                width: post.width,
                height: post.height,
                // 一覧と同じく、blurhash の文字列は配らずに下絵にして返す
                placeholderUrl: blurhashPlaceholderUrl(
                    post.blurhash,
                    post.width,
                    post.height,
                ),
                candidates: candidates.map(({ uuid, nearby }) => ({
                    id: uuid,
                    name: names.get(uuid) ?? null,
                    nearby,
                })),
                stations,
            },
        };
    });

import { env } from "cloudflare:workers";
import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { authMiddleware } from "../../../../lib/auth-middleware";
import { normalizeTag } from "../../../../lib/moristagram/caption-tags";
import { getPlayerUuid } from "../../../../lib/moristagram/player-uuid";
import { withPostLikes } from "../../../../lib/moristagram/post-likes";
import {
    countPublishedPosts,
    listPublishedPosts,
} from "../../../../lib/moristagram/published-post";
import { getMcApiUrl } from "../../../../lib/player-api";
import { lookupPlayerNames } from "../../../../lib/player-names";
import { toDashedUuid } from "../../../../lib/uuid";
import type { FilteredPostPage } from "../-types/filtered-feed";
import { cursorSchema, PAGE_SIZE } from "./get-published-posts";

// URL から来た値は loader が正規化してから渡す。RPC として直接呼ばれたときも、正規化済みのものだけを受け付ける
const tagSchema = z.string().refine((tag) => normalizeTag(tag) === tag);
const playerIdSchema = z.string().refine((id) => toDashedUuid(id) === id);

const lookupNames = (uuids: string[]) =>
    lookupPlayerNames(getMcApiUrl(), uuids);

/**
 * そのタグの投稿を新しい順に 1 ページ分取る (設計 7.12)。
 * 一覧と同じく、投稿ごとのいいねも添える。最初のページでは、見出しに出す投稿の数も一緒に数える
 */
export const getTagPosts = createServerFn()
    // RPC として直接呼べるため、ここでもサインインを確かめる
    .middleware([authMiddleware])
    .validator(z.object({ tag: tagSchema, cursor: cursorSchema.nullable() }))
    .handler(async ({ data: { tag, cursor } }): Promise<FilteredPostPage> => {
        const db = env.MORISTAGRAM_DB;
        const filter = { kind: "tag", tag } as const;
        // 待ち時間を短くするため、ページと数と見ている人の UUID は同時に取る
        const [page, count, playerUuid] = await Promise.all([
            listPublishedPosts(db, {
                filter,
                cursor,
                limit: PAGE_SIZE,
                lookupNames,
            }),
            cursor ? null : countPublishedPosts(db, filter),
            getPlayerUuid(getRequest().headers),
        ]);
        return {
            // ページの投稿のいいねは、1 つの SQL でまとめて読む
            ...(await withPostLikes(db, page, playerUuid)),
            header: count === null ? null : { kind: "tag", tag, count },
        };
    });

/**
 * その撮影者の投稿を新しい順に 1 ページ分取る (設計 7.12)。
 * 一覧と同じく、投稿ごとのいいねも添える。
 * 最初のページでは、見出しに出す名前と投稿の数も一緒に取る。投稿が無い人でも名前は引く
 */
export const getPlayerPosts = createServerFn()
    // RPC として直接呼べるため、ここでもサインインを確かめる
    .middleware([authMiddleware])
    .validator(
        z.object({ playerId: playerIdSchema, cursor: cursorSchema.nullable() }),
    )
    .handler(
        async ({ data: { playerId, cursor } }): Promise<FilteredPostPage> => {
            const db = env.MORISTAGRAM_DB;
            const filter = { kind: "player", playerUuid: playerId } as const;
            // ページの投稿はすべてこの人のものなので、名前はページを読む前に 1 回だけ引けば足りる
            const [names, count, playerUuid] = await Promise.all([
                lookupNames([playerId]),
                cursor ? null : countPublishedPosts(db, filter),
                getPlayerUuid(getRequest().headers),
            ]);
            const page = await listPublishedPosts(db, {
                filter,
                cursor,
                limit: PAGE_SIZE,
                lookupNames: async () => names,
            });
            return {
                // ページの投稿のいいねは、1 つの SQL でまとめて読む
                ...(await withPostLikes(db, page, playerUuid)),
                header:
                    count === null
                        ? null
                        : {
                              kind: "player",
                              player: {
                                  id: playerId,
                                  name: names.get(playerId) ?? null,
                              },
                              count,
                          },
            };
        },
    );

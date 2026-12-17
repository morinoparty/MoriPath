import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { PlayerActivity } from "../../types/player-drawer";
import { getMineAuthAccessToken } from "../auth";
import { MINEAUTH_API_TIMEOUT_MS } from "../mineauth-timeout";
import { getServerUrl } from "../server-list";
import { toDashedUuid } from "../uuid";

const inputSchema = z.object({
    // UUID の形でなければ API に送らずに弾く
    id: z
        .string()
        .transform((value) => toDashedUuid(value))
        .pipe(z.string()),
});

// GET /api/v1/plugins/mineauth/players/{player} の応答 (使う項目だけ)
const activityResponseSchema = z.object({
    online: z.boolean(),
    // 遊んだ時間 (playtimeSeconds) は正確でないため使わない
    firstPlayed: z.string().nullish(),
    lastPlayed: z.string().nullish(),
    lastLogin: z.string().nullish(),
});

/** プレイヤーの遊んだ記録を取る。取れなければ null (シートでは記録の欄ごと出さない) */
export const getPlayerActivity = createServerFn()
    .validator(inputSchema)
    .handler(
        // oxlint-disable-next-line typescript/no-explicit-any -- request は createServerFn のコンテキストで型が付かない
        async ({ data, request }: any): Promise<PlayerActivity | null> => {
            const { id } = data as z.infer<typeof inputSchema>;
            try {
                const tokenResult = await getMineAuthAccessToken(
                    (request as Request).headers,
                );
                if (!tokenResult?.accessToken) return null;

                // MineAuth のプラグイン API は main サーバーにある
                const response = await fetch(
                    `${getServerUrl("main")}/api/v1/plugins/mineauth/players/${id}`,
                    {
                        headers: {
                            Authorization: `Bearer ${tokenResult.accessToken}`,
                        },
                        signal: AbortSignal.timeout(MINEAUTH_API_TIMEOUT_MS),
                    },
                );
                if (!response.ok) return null;

                const parsed = activityResponseSchema.parse(
                    await response.json(),
                );
                return {
                    online: parsed.online,
                    firstSeenAt: parsed.firstPlayed ?? null,
                    // 抜けた時刻が無ければ、入った時刻を最後に見た時刻とみなす
                    lastSeenAt: parsed.lastPlayed ?? parsed.lastLogin ?? null,
                };
            } catch (error) {
                console.warn("プレイヤーの記録を取得できません:", error);
                return null;
            }
        },
    );

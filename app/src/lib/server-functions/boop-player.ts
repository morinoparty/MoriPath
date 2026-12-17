import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
    getWalletAuth,
    isSelf,
} from "../../routes/_signed_in/wallet/send/-functions/wallet-auth";
import type { BoopResult } from "../../types/player-drawer";
import { MINEAUTH_MUTATION_TIMEOUT_MS } from "../mineauth-timeout";
import { getServerUrl } from "../server-list";
import { toDashedUuid } from "../uuid";

const inputSchema = z.object({
    // つっつく相手の UUID
    target: z
        .string()
        .transform((value) => toDashedUuid(value))
        .pipe(z.string()),
    // 送るスタンプの shortCode (例: ":sparkles:", "!moripa_pink.png")
    stamp: z.string().min(1).max(128),
});

// POST /api/v1/plugins/minestamp/boop の応答 (使う項目だけ)
const boopResponseSchema = z.object({
    stamp: z.string(),
    targetName: z.string(),
});

// 失敗時の本文は形が決まっていないため、読めたら message / error を使う
const errorBodySchema = z.object({
    message: z.string().optional(),
    error: z.string().optional(),
});

const FAILED_MESSAGE = "つっつけませんでした";

/** 持っているスタンプで、ほかのプレイヤーをつっつく (MineStamp の boop) */
export const boopPlayer = createServerFn({ method: "POST" })
    .validator(inputSchema)
    .handler(
        // oxlint-disable-next-line typescript/no-explicit-any -- request は createServerFn のコンテキストで型が付かない
        async ({ data, request }: any): Promise<BoopResult> => {
            const { target, stamp } = data as z.infer<typeof inputSchema>;
            try {
                const { accessToken, self } = await getWalletAuth(
                    (request as Request).headers,
                );
                if (isSelf(self, { id: target })) {
                    return { ok: false, message: "自分はつっつけません" };
                }

                // MineStamp は main サーバーにのみ存在する
                const response = await fetch(
                    `${getServerUrl("main")}/api/v1/plugins/minestamp/boop`,
                    {
                        method: "POST",
                        headers: {
                            Authorization: `Bearer ${accessToken}`,
                            "Content-Type": "application/json",
                        },
                        body: JSON.stringify({ stamp, target }),
                        signal: AbortSignal.timeout(
                            MINEAUTH_MUTATION_TIMEOUT_MS,
                        ),
                    },
                );
                if (!response.ok) {
                    const body = errorBodySchema.safeParse(
                        await response.json().catch(() => null),
                    );
                    const message = body.success
                        ? (body.data.message ?? body.data.error)
                        : undefined;
                    return { ok: false, message: message ?? FAILED_MESSAGE };
                }

                const parsed = boopResponseSchema.safeParse(
                    await response.json().catch(() => null),
                );
                // 2xx なら届いているので、応答が読めなくても成功として返す
                return parsed.success
                    ? {
                          ok: true,
                          stamp: parsed.data.stamp,
                          targetName: parsed.data.targetName,
                      }
                    : { ok: true, stamp, targetName: "" };
            } catch (error) {
                console.error("つっつく API への通信に失敗しました:", error);
                return { ok: false, message: FAILED_MESSAGE };
            }
        },
    );

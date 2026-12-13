import { createServerFn } from "@tanstack/react-start";
import { getMineAuthAccessToken } from "../../../../lib/auth";
import type { MyPlaytime } from "../-types/playtime";
import { fetchMyPlaytime } from "./fetch-my-playtime";

/** 自分のプレイ時間を取得する。取得できなければ null (画面側で再読み込みを促す) */
export const getMyPlaytime = createServerFn().handler(
    // oxlint-disable-next-line typescript/no-explicit-any -- request is not typed
    async ({ request }: any): Promise<MyPlaytime | null> => {
        try {
            const tokenResult = await getMineAuthAccessToken(request.headers);

            if (!tokenResult?.accessToken) {
                return null;
            }

            return await fetchMyPlaytime(tokenResult.accessToken, new Date());
        } catch (error) {
            console.warn("プレイ時間を取得できません:", error);
            return null;
        }
    },
);

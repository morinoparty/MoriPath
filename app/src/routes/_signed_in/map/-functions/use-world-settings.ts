import {
    keepPreviousData,
    queryOptions,
    useQuery,
} from "@tanstack/react-query";
import type { Vec2, WorldId } from "../-types/world-map";
import { buildWorldSettingsUrl } from "./world-map-coords";

// settings.json のうち /map で使うのはスポーン地点だけ
interface WorldSettings {
    spawn: Vec2;
}

// マーカーと同じく、squaremap が応えないときに loader を待たせ続けないよう打ち切る
const FETCH_TIMEOUT_MS = 5000;

/**
 * ワールドのスポーン地点 (settings.json) を取る問い合わせ。
 * loader が先に取り、画面の useQuery は同じキャッシュを使う。
 * SSR ではサーバーから、移動のときはブラウザから squaremap の静的ファイルを直接取る
 */
export const worldSettingsQueryOptions = (baseUrl: string, world: WorldId) =>
    queryOptions({
        queryKey: ["world-map", "settings", baseUrl, world],
        queryFn: async (): Promise<WorldSettings> => {
            const response = await fetch(
                buildWorldSettingsUrl(baseUrl, world),
                {
                    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
                },
            );
            if (!response.ok) {
                throw new Error(
                    `settings.json の取得に失敗しました (${response.status})`,
                );
            }
            const settings = (await response.json()) as Partial<WorldSettings>;
            // スポーン地点が無いワールドは原点を中心にする
            return { spawn: settings.spawn ?? { x: 0, z: 0 } };
        },
        // スポーン地点はほとんど変わらないので取り直さない
        staleTime: Number.POSITIVE_INFINITY,
    });

/** ワールドのスポーン地点を取得する (初期表示とワールド切り替え時の中心に使う) */
export const useWorldSettings = (baseUrl: string | null, world: WorldId) =>
    useQuery({
        // URL が未設定の環境では取得しない (enabled で止めるので queryFn は呼ばれない)
        ...worldSettingsQueryOptions(baseUrl ?? "", world),
        enabled: baseUrl !== null,
        // loader が取れなかったワールドへ切り替えた直後も前のスポーン地点を返し、地図を作り直さずに移動させる
        placeholderData: keepPreviousData,
    });

import { MINEAUTH_API_TIMEOUT_MS } from "../../../../lib/mineauth-timeout";
import { getServerUrl } from "../../../../lib/server-list";
import {
    type MyPlaytime,
    type PlaytimeResponse,
    playtimeResponseSchema,
} from "../-types/playtime";
import { addDays, todayInJst } from "./jst-date";
import { toWeekGrass } from "./to-week-grass";
import { toYearGrass } from "./to-year-grass";

/** 1 年のグラフに並べる日数。API の上限 (366 日) に収める */
const YEAR_DAYS = 365;
/** 1 週間のグラフに並べる日数 */
const WEEK_DAYS = 7;

async function fetchPlaytime(
    accessToken: string,
    params: { from: string; to: string; granularity: "block" | "day" },
): Promise<PlaytimeResponse> {
    // moripautils のプレイ時間は main サーバーの MineAuth から取る。server を省くと、同じデータベースを共有するサーバーの分を合わせて返す
    const url = new URL(
        `${getServerUrl("main")}/api/v1/plugins/moripautils/me/playtime`,
    );
    url.search = new URLSearchParams(params).toString();
    const response = await fetch(url, {
        headers: { Authorization: `Bearer ${accessToken}` },
        signal: AbortSignal.timeout(MINEAUTH_API_TIMEOUT_MS),
    });
    if (!response.ok) {
        throw new Error(`プレイ時間の取得に失敗しました: ${response.status}`);
    }
    return playtimeResponseSchema.parse(await response.json());
}

/** アクセストークンで、直近 1 週間 (2 時間ごと) と直近 1 年 (1 日ごと) のプレイ時間を取る */
export async function fetchMyPlaytime(
    accessToken: string,
    now: Date,
): Promise<MyPlaytime> {
    // 期間はサーバーで一度だけ JST の今日から決め、2 つの問い合わせで同じ「今日」を使う
    const to = todayInJst(now);
    const [weekResponse, yearResponse] = await Promise.all([
        fetchPlaytime(accessToken, {
            from: addDays(to, -(WEEK_DAYS - 1)),
            to,
            granularity: "block",
        }),
        fetchPlaytime(accessToken, {
            from: addDays(to, -(YEAR_DAYS - 1)),
            to,
            granularity: "day",
        }),
    ]);
    return {
        week: toWeekGrass(weekResponse),
        year: toYearGrass(yearResponse),
    };
}

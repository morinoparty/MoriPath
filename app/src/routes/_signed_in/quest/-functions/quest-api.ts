import { getMineAuthAccessToken } from "../../../../lib/auth";
import { getServerUrl } from "../../../../lib/server-list";

// デイリークエストのプラグイン (BetonQuest-daily-MineAuth-integration) は資源サーバーにだけ入っている
const QUEST_SERVER = "res";

/** 自分のデイリークエストの API の URL */
export const questApiUrl = (): string =>
    `${getServerUrl(QUEST_SERVER)}/api/v1/plugins/dailyquest/daily-quests/me`;

/** リクエストのクッキーから MineAuth のアクセストークンを取る。取れなければ null */
export const getQuestAccessToken = async (
    headers: Headers,
): Promise<string | null> => {
    const tokenResult = await getMineAuthAccessToken(headers);
    return tokenResult?.accessToken ?? null;
};

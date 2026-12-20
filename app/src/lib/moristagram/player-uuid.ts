import { readTokenSubject } from "../../routes/_signed_in/-functions/read-token-subject";
import { getMineAuthAccessToken } from "../auth";
import { toDashedUuid } from "../uuid";

/**
 * サインイン中のプレイヤーの Minecraft の UUID (MineAuth のアクセストークンの sub)。取れなければ null。
 * セッションの user.id は Minecraft の UUID ではないので、下書きの本人確認には必ずこちらを使う
 */
export const getPlayerUuid = async (
    headers: Headers,
): Promise<string | null> => {
    try {
        const tokenResult = await getMineAuthAccessToken(headers);
        const subject = tokenResult?.accessToken
            ? readTokenSubject(tokenResult.accessToken)
            : null;
        return subject ? toDashedUuid(subject) : null;
    } catch (error) {
        console.warn("プレイヤーの UUID を確かめられません:", error);
        return null;
    }
};

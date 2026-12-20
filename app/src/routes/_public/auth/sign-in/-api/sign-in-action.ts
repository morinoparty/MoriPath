import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getAuth } from "../../../../../lib/auth";
import { AuthServerUnavailableError } from "../../../../../lib/auth-server-unavailable";
import {
    AUTH_HANDLER_TIMEOUT_MS,
    withTimeout,
} from "../../../../../lib/mineauth-timeout";
import {
    toSafeRedirectPath,
    UNAVAILABLE_PATH,
} from "../../../../../lib/unavailable-redirect";

const signInInputSchema = z.object({
    /** サインイン後に戻るパス。同じオリジンのパスだけを受け付ける */
    redirect: z
        .string()
        .optional()
        .transform((value) => toSafeRedirectPath(value)),
});

/** つながらないときは、案内ページからサインインをやり直せるようにする。戻り先も引き継ぐ */
const buildUnavailableUrl = (returnPath: string | undefined) => {
    const signInPath = returnPath
        ? `/auth/sign-in?${new URLSearchParams({ redirect: returnPath })}`
        : "/auth/sign-in";
    return `${UNAVAILABLE_PATH}?${new URLSearchParams({ redirect: signInPath })}`;
};

// MineAuth の認可 URL を返す。スコープは lib/auth.ts で設定する
export const signInAction = createServerFn()
    .validator(signInInputSchema)
    .handler(async ({ data }) => {
        try {
            const auth = await getAuth();
            // discovery に失敗していると、ここで取り直しに行くため上限を設ける
            const result = await withTimeout(
                auth.api.signInSocial({
                    body: {
                        provider: "MineAuth",
                        callbackURL: data.redirect ?? "/",
                    },
                }),
                AUTH_HANDLER_TIMEOUT_MS,
                () => new AuthServerUnavailableError(),
            );
            return { redirectUrl: result.url };
        } catch (error) {
            // 例外はブラウザへの受け渡しでクラスが失われるため、案内ページの URL を値で返す
            console.error("MineAuth のサインインを始められません:", error);
            return { redirectUrl: buildUnavailableUrl(data.redirect) };
        }
    });

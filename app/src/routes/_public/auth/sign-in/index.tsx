import { Button } from "@morinoparty/chlorophyll-react/components";
import { createFileRoute, Link, useSearch } from "@tanstack/react-router";
import { z } from "zod";
import { css, sva } from "../../../../../styled-system/css";
import { toSafeRedirectPath } from "../../../../lib/unavailable-redirect";
import { handleLogin } from "./-functions/handle-login";

const searchSchema = z.object({
    /** サインイン後に戻るページ。同じオリジンのパスだけを受け付ける */
    redirect: z
        .string()
        .optional()
        .transform((value) => toSafeRedirectPath(value))
        .catch(undefined),
});

export const Route = createFileRoute("/_public/auth/sign-in/")({
    validateSearch: searchSchema,
    component: SignInPage,
});
const signInStyle = sva({
    slots: [
        "root",
        "castlePicture",
        "box",
        "contentBox",
        "title",
        "description",
        "terms",
        "termsBox",
        "termsLink",
    ],
    base: {
        // 見えている画面にちょうど収めて、ページ (window) をスクロールさせない。
        // Layout の minHeight: 100vh はモバイルで見えている高さより高く window がスクロールしてしまうため、
        // 画面に固定して Layout と同じ幅で中央に置く (乗換ページと同じ作り)
        root: {
            position: "fixed",
            inset: "0",
            maxWidth: "md",
            marginX: "auto",
            display: "flex",
            flexDirection: "column",
            gap: "0",
        },
        castlePicture: {
            width: "100%",
            // 残りの高さを画像で埋める。minHeight: 0 で画像の元の高さより縮められるようにし、下の本文を押し出さない
            flex: "1",
            minHeight: "0",
            objectFit: "cover",
            objectPosition: "top",
        },
        box: {
            display: "flex",
            flexDirection: "column",
            gap: "2rem",
            width: "100%",
            padding: "2rem",
            // 画面に固定しているので、下は上と同じ 2rem にそろえ、ホームインジケーターのある端末ではその分だけ足す
            paddingBottom: "calc(env(safe-area-inset-bottom) + 2rem)",
            minHeight: "280px",
            flexShrink: 0,
        },
        contentBox: {
            display: "flex",
            flexDirection: "column",
            gap: "0.75rem",
            width: "100%",
        },
        title: {
            fontSize: "2xl",
            fontWeight: "bold",
        },
        description: {
            fontSize: "md",
        },
        termsBox: {
            display: "flex",
            flexDirection: "column",
            gap: "1rem",
            width: "100%",
        },
        terms: {
            color: "colorPalette.fg.subtle",
            fontSize: "sm",
            textAlign: "center",
        },
        termsLink: {
            fontSize: "sm",
            textAlign: "center",
            textDecoration: "underline",
            textUnderlineOffset: "3px",
            textDecorationStyle: "dotted",
            textDecorationColor: "colorPalette.fg.subtle",
        },
    },
});

function SignInPage() {
    const style = signInStyle();
    // Storybook ではこのルートが登録されていないので、ルートを決めずに読む
    const { redirect } = useSearch({ strict: false });
    return (
        <div className={style.root}>
            <img
                // public の画像は import せず URL で参照する (Storybook のビルドでは import を解決できない)
                src="/castle-tall.png"
                alt="That is a castle that is built by Itachi"
                className={style.castlePicture}
                width={1000}
                height={600}
            />
            <div className={style.box}>
                <div className={style.contentBox}>
                    <h1 className={style.title}>もりぱすへようこそ</h1>
                    <p className={style.description}>
                        もりぱすを使うと、さまざまなもりのパーティの機能を使うことができます。
                    </p>
                </div>
                <div className={style.termsBox}>
                    <Button
                        type="submit"
                        size="lg"
                        onClick={() => handleLogin(redirect)}
                        className={css({
                            fontWeight: "medium",
                            gap: "16px",
                            height: "48px",
                        })}
                    >
                        <img src="/moripa.svg" alt="" width={20} height={24} />
                        もりぱアカウントでログイン
                    </Button>
                    <p className={style.terms}>
                        ログインすることで、
                        <Link className={style.termsLink} to="/terms">
                            利用規約
                        </Link>
                        に同意します
                    </p>
                </div>
            </div>
        </div>
    );
}

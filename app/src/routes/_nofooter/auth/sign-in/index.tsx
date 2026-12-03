import { Button } from "@morinoparty/chlorophyll-react/components";
import { createFileRoute, Link } from "@tanstack/react-router";
import { sva } from "../../../../../styled-system/css";
import { PhraseText } from "../../../../components/phrase-text";
import { handleLogin } from "./-functions/handle-login";

export const Route = createFileRoute("/_nofooter/auth/sign-in/")({
    component: SignInPage,
});

const signInStyle = sva({
    slots: [
        "root",
        "hero",
        "heroPicture",
        "heroBlur",
        "heroTint",
        "content",
        "heading",
        "title",
        "description",
        "actions",
        "login",
        "terms",
        "termsLink",
    ],
    base: {
        root: {
            display: "flex",
            flexDirection: "column",
            // モバイルのアドレスバーの出し入れで下端がずれないよう dvh で測る
            minHeight: "100dvh",
            bg: "colorPalette.bg",
        },
        // 残りの高さを城の写真で埋める
        hero: {
            position: "relative",
            flex: "1",
            minHeight: "240px",
            overflow: "hidden",
        },
        heroPicture: {
            position: "absolute",
            inset: "0",
            width: "100%",
            height: "100%",
            objectFit: "cover",
            objectPosition: "top",
        },
        // 写真の下端を少しずつぼかし、下の本文の地に溶け込ませる (マイページの全身像と同じ作り)
        heroBlur: {
            position: "absolute",
            left: "0",
            right: "0",
            bottom: "0",
            height: "160px",
            backdropFilter: "blur(14px)",
            maskImage: "linear-gradient(to bottom, transparent 0%, black 35%)",
        },
        heroTint: {
            position: "absolute",
            left: "0",
            right: "0",
            bottom: "0",
            height: "160px",
            bg: "linear-gradient(180deg, transparent 0%, {colors.colorPalette.bg} 100%)",
        },
        content: {
            display: "flex",
            flexDirection: "column",
            gap: "8",
            flexShrink: "0",
            paddingX: "6",
            paddingTop: "2",
            // ホームインジケーターのある端末では、その分だけ下を空ける
            paddingBottom:
                "max({spacing.10}, calc(env(safe-area-inset-bottom) + {spacing.4}))",
        },
        heading: {
            display: "flex",
            flexDirection: "column",
            gap: "2",
        },
        title: {
            textStyle: "2xl",
            fontWeight: "bold",
            color: "colorPalette.fg",
        },
        description: {
            color: "colorPalette.fg.muted",
        },
        actions: {
            display: "flex",
            flexDirection: "column",
            gap: "3",
        },
        // 画面で唯一の操作なので、ヒーロー向けの xl を丸いピルにして幅いっぱいに置く
        login: {
            width: "full",
            borderRadius: "full",
            gap: "3",
        },
        terms: {
            textStyle: "xs",
            textAlign: "center",
            color: "colorPalette.fg.muted",
        },
        termsLink: {
            textDecoration: "underline",
            textUnderlineOffset: "3px",
            textDecorationStyle: "dotted",
        },
    },
});

function SignInPage() {
    const style = signInStyle();
    return (
        <div className={style.root}>
            <div className={style.hero}>
                {/* public の画像は import せず URL で参照する (Storybook でも同じパスで配信される) */}
                <img
                    src="/castle-tall.png"
                    alt=""
                    className={style.heroPicture}
                    width={1000}
                    height={600}
                />
                <div className={style.heroBlur} />
                <div className={style.heroTint} />
            </div>
            <div className={style.content}>
                <div className={style.heading}>
                    <h1 className={style.title}>もりぱすへようこそ</h1>
                    <p className={style.description}>
                        <PhraseText>
                            もりぱすを使うと、さまざまなもりのパーティの機能を使うことができます。
                        </PhraseText>
                    </p>
                </div>
                <div className={style.actions}>
                    <Button
                        type="submit"
                        size="xl"
                        onClick={handleLogin}
                        className={style.login}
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

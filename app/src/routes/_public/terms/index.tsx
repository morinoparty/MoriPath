import { createFileRoute } from "@tanstack/react-router";
import Markdown, { type Components } from "react-markdown";
import { sva } from "../../../../styled-system/css";
import { SubPageBar } from "../../../components/sub-page-bar";
// 規約の本文は Markdown で持ち、GitHub の履歴や blame で変更を追えるようにする
import termsMarkdown from "./-content/terms.md?raw";

// サインイン前に読めるよう、_signed_in ではなくログイン不要の _public の下に置く
export const Route = createFileRoute("/_public/terms/")({
    head: () => ({
        meta: [{ title: "利用規約 - MoriPath" }],
    }),
    component: TermsPage,
});

const termsPageStyle = sva({
    slots: ["root", "content"],
    base: {
        root: {
            display: "flex",
            flexDirection: "column",
            gap: "6",
            minHeight: "100dvh",
            paddingX: "6",
            paddingTop: "4",
            paddingBottom:
                "max({spacing.6}, calc(env(safe-area-inset-bottom) + {spacing.2}))",
            bg: "colorPalette.bg",
            color: "colorPalette.fg",
        },
        // Markdown から出る要素へ、子孫セレクタでまとめて文字組みを当てる
        content: {
            display: "flex",
            flexDirection: "column",
            gap: "2",
            fontSize: "14px",
            lineHeight: "1.8",
            "& h2": {
                marginTop: "4",
                fontSize: "16px",
                fontWeight: "bold",
                lineHeight: "1.5",
            },
            "& ul, & ol": {
                display: "flex",
                flexDirection: "column",
                gap: "1",
                paddingLeft: "5",
            },
            "& ul": { listStyle: "disc" },
            // 条の中の項は、番号で参照できるよう数字で並べる
            "& ol": { listStyle: "decimal" },
            "& a": {
                textDecoration: "underline",
                textUnderlineOffset: "3px",
            },
            // 区切り線の後ろは、公式ではない旨の表記と制定日として小さく出す
            "& hr": {
                marginTop: "4",
                border: "none",
            },
            "& hr ~ p": {
                fontSize: "12px",
                color: "colorPalette.fg.muted",
            },
            "& hr ~ p:last-child": {
                textAlign: "right",
                color: "colorPalette.fg.subtle",
            },
        },
    },
});

// 外部サイトへのリンクは新しいタブで開き、opener を渡さず参照元も送らない
const markdownComponents: Components = {
    a: ({ href, children }) =>
        href?.startsWith("https://") ? (
            <a href={href} target="_blank" rel="noopener noreferrer">
                {children}
            </a>
        ) : (
            <a href={href}>{children}</a>
        ),
};

function TermsPage() {
    const style = termsPageStyle();
    return (
        <div className={style.root}>
            <SubPageBar title="利用規約" backTo="/auth/sign-in" />
            <div className={style.content}>
                <Markdown components={markdownComponents}>
                    {termsMarkdown}
                </Markdown>
            </div>
        </div>
    );
}

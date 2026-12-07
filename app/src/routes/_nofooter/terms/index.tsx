import { createFileRoute } from "@tanstack/react-router";
import { sva } from "../../../../styled-system/css";
import { SubPageBar } from "../../../components/sub-page-bar";

// サインイン前に読めるよう、_signed_in ではなく _nofooter の下に置く
export const Route = createFileRoute("/_nofooter/terms/")({
    head: () => ({
        meta: [{ title: "利用規約 - MoriPath" }],
    }),
    component: TermsPage,
});

/** 規約の 1 条。本文は段落、箇条書きは items に分けて持つ */
interface TermsArticle {
    title: string;
    body?: string;
    items?: readonly string[];
    /** 本文の後ろに置く外部リンク */
    link?: { label: string; href: string };
}

// 規約を定めた日。改定したらここを更新する
const ENACTED_ON = "2026年12月7日";

const articles: readonly TermsArticle[] = [
    {
        title: "第1条（適用）",
        body: "この規約は、もりのパーティ運営（以下「運営」）が提供する「もりぱす」（以下「本サービス」）の利用条件を定めるものです。本サービスを利用するすべての方（以下「利用者」）に適用されます。",
    },
    {
        title: "第2条（アカウント）",
        items: [
            "本サービスには、もりぱアカウント（MineAuth）でログインして利用します。",
            "アカウントは利用者本人が管理し、第三者に貸したり譲ったりしないでください。",
            "アカウントが不正に使われたと気づいたときは、すみやかに運営へ連絡してください。",
        ],
    },
    {
        title: "第3条（ゲーム内のどんぐりなど）",
        items: [
            "本サービスで扱うどんぐり、保護ブロックなどは、もりのパーティのゲーム内でのみ使えるものです。",
            "これらは現金や他のサービスの通貨と交換できず、払い戻しもできません。",
            "不具合や不正によって得たものは、運営の判断で取り消すことがあります。",
        ],
    },
    {
        title: "第4条（禁止事項）",
        body: "利用者は、本サービスの利用にあたり次の行為をしてはいけません。",
        items: [
            "法令やもりのパーティのルールに反する行為",
            "他の利用者や第三者への嫌がらせ、なりすまし、迷惑をかける行為",
            "本サービスやサーバーに過度な負荷をかける行為、不具合を悪用する行為",
            "本サービスへの不正アクセスや、それを試みる行為",
            "その他、運営が不適切と判断する行為",
        ],
    },
    {
        title: "第5条（利用の制限）",
        body: "運営は、利用者がこの規約に違反したと判断したときは、事前に知らせることなく本サービスの利用を制限したり、アカウントを停止したりできます。",
    },
    {
        title: "第6条（サービスの変更・停止）",
        body: "運営は、メンテナンスや障害などのため、事前に知らせることなく本サービスの内容を変更したり、提供を一時的または永続的に停止したりできます。",
    },
    {
        title: "第7条（免責）",
        body: "本サービスは有志によって運営されており、内容の正確さや継続的な提供を保証しません。本サービスの利用によって利用者に生じた損害について、運営は故意または重大な過失がある場合を除き責任を負いません。",
    },
    {
        title: "第8条（個人情報の取り扱い）",
        body: "運営は、ログインに使う Minecraft のプレイヤー名や UUID など、本サービスの提供に必要な情報を取得し、本サービスの提供と運営のためにのみ利用します。",
    },
    {
        title: "第9条（規約の変更）",
        body: "運営は、必要に応じてこの規約を変更できます。変更後の規約は本ページに掲載した時点から効力を持ち、変更後に本サービスを利用した場合は、変更に同意したものとみなします。",
    },
    {
        title: "第10条（お問い合わせ）",
        body: "本サービスに関するお問い合わせは、もりのパーティのお問い合わせページで案内している窓口からお寄せください。ご質問、ご提案、不具合の報告は Discord の各チャンネルで受け付けています。",
        link: {
            label: "お問い合わせページを開く",
            href: "https://web.morinoparty.workers.dev/inquiry",
        },
    },
];

const termsPageStyle = sva({
    slots: [
        "root",
        "lead",
        "article",
        "heading",
        "body",
        "list",
        "link",
        "note",
        "date",
    ],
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
        lead: {
            fontSize: "14px",
            lineHeight: "1.8",
        },
        article: {
            display: "flex",
            flexDirection: "column",
            gap: "2",
        },
        heading: {
            fontSize: "16px",
            fontWeight: "bold",
            lineHeight: "1.5",
        },
        body: {
            fontSize: "14px",
            lineHeight: "1.8",
        },
        list: {
            display: "flex",
            flexDirection: "column",
            gap: "1",
            paddingLeft: "5",
            listStyle: "disc",
            fontSize: "14px",
            lineHeight: "1.8",
        },
        link: {
            alignSelf: "flex-start",
            fontSize: "14px",
            textDecoration: "underline",
            textUnderlineOffset: "3px",
        },
        // Minecraft の EULA で求められる、公式ではない旨の表記
        note: {
            fontSize: "12px",
            lineHeight: "1.8",
            color: "colorPalette.fg.muted",
        },
        date: {
            fontSize: "12px",
            color: "colorPalette.fg.subtle",
            textAlign: "right",
        },
    },
});

function TermsPage() {
    const style = termsPageStyle();
    return (
        <div className={style.root}>
            <SubPageBar title="利用規約" backTo="/auth/sign-in" />
            <p className={style.lead}>
                もりぱすを利用する前に、この利用規約をお読みください。ログインした時点で、この規約に同意したものとみなします。
            </p>
            {articles.map((article) => (
                <section key={article.title} className={style.article}>
                    <h2 className={style.heading}>{article.title}</h2>
                    {article.body && (
                        <p className={style.body}>{article.body}</p>
                    )}
                    {article.link && (
                        // 外部サイトは新しいタブで開き、opener を渡さず参照元も送らない
                        <a
                            className={style.link}
                            href={article.link.href}
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            {article.link.label}
                        </a>
                    )}
                    {article.items && (
                        <ul className={style.list}>
                            {article.items.map((item) => (
                                <li key={item}>{item}</li>
                            ))}
                        </ul>
                    )}
                </section>
            ))}
            <p className={style.note}>
                本サービスは Minecraft の公式製品ではなく、Mojang Studios および
                Microsoft
                によって承認されたものでも、関係するものでもありません。
            </p>
            <p className={style.date}>{ENACTED_ON} 制定</p>
        </div>
    );
}

import { Button, Spinner } from "@morinoparty/chlorophyll-react/components";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { sva } from "../../../../../../../styled-system/css";
import { SubPageBar } from "../../../../../../components/sub-page-bar";
import type { PostPlayer } from "../../../../../../lib/moristagram/published-post";
import { PostAuthor } from "../../../-components/post-author";

const postViewStyle = sva({
    slots: [
        "root",
        "bar",
        "receiving",
        "message",
        "messageTitle",
        "messageText",
        "account",
        "actions",
    ],
    base: {
        // 写真は画面の横幅いっぱいに出すため、左右の余白は上のバーと文字の側で取る
        root: {
            display: "flex",
            flexDirection: "column",
            gap: "4",
            minHeight: "100dvh",
            paddingTop: "4",
            paddingBottom:
                "max({spacing.8}, calc(env(safe-area-inset-bottom) + {spacing.4}))",
            bg: "colorPalette.bg",
        },
        bar: {
            paddingX: "6",
        },
        // 画像を受け取っているあいだ、写真の入る場所に回転の印を置く
        receiving: {
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: "full",
            aspectRatio: "16 / 9",
            bg: "colorPalette.surface",
        },
        // 案内は面に入れず、見出しと一言を左に寄せて置く
        message: {
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-start",
            gap: "2",
            paddingTop: "8",
            paddingX: "6",
            // 受け取り中は写真の場所のすぐ下に続ける
            "&[data-state=uploading]": { paddingTop: "5" },
        },
        messageTitle: {
            fontSize: "20px",
            fontWeight: "bold",
            lineHeight: "1.5",
            color: "colorPalette.fg",
        },
        messageText: {
            fontSize: "15px",
            lineHeight: "1.7",
            color: "colorPalette.fg.muted",
        },
        account: {
            paddingTop: "2",
        },
        actions: {
            paddingTop: "4",
        },
    },
});

export type PostViewProps =
    /** mod が画像を送っている途中 */
    | { state: "uploading"; children?: undefined }
    /** 自分で破棄したか、期限が切れて投稿されなかった */
    | { state: "discarded"; children?: undefined }
    /** 下書きが無いか、別のプレイヤーのもの。いまログインしている人を添えて、アカウントの取り違えに気付けるようにする */
    | { state: "not-found"; account: PostPlayer | null; children?: undefined }
    /** 投稿フォーム */
    | { state?: undefined; children: ReactNode };

/** 一覧へ移るボタン。投稿できないときは、ここから続きを見てもらう */
const ToFeed = () => (
    <Button asChild intent="secondary">
        <Link to="/moristagram">みんなの投稿を見る</Link>
    </Button>
);

/** もりすたぐらむの投稿画面。下書きがあればフォームを、無ければ今の状態の案内を出す */
export const PostView = (props: PostViewProps) => {
    const style = postViewStyle();
    return (
        <div className={style.root}>
            <div className={style.bar}>
                <SubPageBar title="もりすたぐらむ" backTo="/" />
            </div>
            {props.state === "uploading" ? (
                <>
                    <div className={style.receiving}>
                        {/* 読み上げは下の見出しに任せる */}
                        <Spinner aria-hidden />
                    </div>
                    <output className={style.message} data-state="uploading">
                        <span className={style.messageTitle}>
                            画像を受け取っています…
                        </span>
                        <span className={style.messageText}>
                            届いたら、このまま投稿の画面になるよ。少し待ってね！
                        </span>
                    </output>
                </>
            ) : props.state === "discarded" ? (
                <div className={style.message}>
                    {/* 文の途中で折り返さないよう、2 つの文を行で分ける */}
                    <h2 className={style.messageTitle}>
                        この一枚は投稿されませんでした。
                        <br />
                        もう一度撮ってみてね！
                    </h2>
                    <div className={style.actions}>
                        <ToFeed />
                    </div>
                </div>
            ) : props.state === "not-found" ? (
                <div className={style.message}>
                    <h2 className={style.messageTitle}>
                        この一枚は見つかりませんでした
                    </h2>
                    <p className={style.messageText}>
                        撮影したときのアカウントでログインしているか、たしかめてみてね。
                    </p>
                    {props.account && (
                        <div className={style.account}>
                            <PostAuthor
                                player={props.account}
                                note="いまログインしているアカウント"
                            />
                        </div>
                    )}
                    <div className={style.actions}>
                        <ToFeed />
                    </div>
                </div>
            ) : (
                props.children
            )}
        </div>
    );
};

import { Button } from "@morinoparty/chlorophyll-react/components";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { sva } from "../../../../../../../styled-system/css";
import { SubPageBar } from "../../../../../../components/sub-page-bar";

const postViewStyle = sva({
    slots: ["root", "notice", "noticeTitle", "noticeText"],
    base: {
        root: {
            display: "flex",
            flexDirection: "column",
            gap: "5",
            minHeight: "100dvh",
            paddingX: "6",
            paddingTop: "4",
            paddingBottom:
                "max({spacing.6}, calc(env(safe-area-inset-bottom) + {spacing.2}))",
            bg: "colorPalette.bg",
        },
        notice: {
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "3",
            paddingY: "10",
            paddingX: "6",
            bg: "colorPalette.surface",
            borderRadius: "panel",
            textAlign: "center",
        },
        noticeTitle: {
            fontSize: "16px",
            fontWeight: "bold",
            color: "colorPalette.fg",
        },
        noticeText: {
            fontSize: "14px",
            lineHeight: "1.7",
            color: "colorPalette.fg.muted",
            textWrap: "balance",
        },
    },
});

// 投稿できる下書きが無いときの案内
const NOTICES = {
    posted: {
        title: "投稿しました",
        text: "このスクリーンショットは投稿済みです",
    },
    discarded: {
        title: "破棄しました",
        text: "このスクリーンショットは投稿されません",
    },
    "not-found": {
        title: "見つかりません",
        text: "撮影したアカウントでログインしているか、確かめてください。時間が経った下書きは消えています",
    },
} as const;

export type PostNotice = keyof typeof NOTICES;

export type PostViewProps =
    | { notice: PostNotice; children?: undefined }
    /** 投稿フォーム */
    | { notice?: undefined; children: ReactNode };

/** もりすたぐらむの投稿画面。下書きがあればフォームを、無ければ理由の案内を出す */
export const PostView = ({ notice, children }: PostViewProps) => {
    const style = postViewStyle();
    return (
        <div className={style.root}>
            <SubPageBar title="もりすたぐらむ" backTo="/" />
            {notice ? (
                <div className={style.notice}>
                    <h2 className={style.noticeTitle}>
                        {NOTICES[notice].title}
                    </h2>
                    <p className={style.noticeText}>{NOTICES[notice].text}</p>
                    <Button asChild intent="secondary">
                        <Link to="/">ホームへ</Link>
                    </Button>
                </div>
            ) : (
                children
            )}
        </div>
    );
};

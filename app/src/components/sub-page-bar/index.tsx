import { IconButton } from "@morinoparty/chlorophyll-react/components";
import { Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";
import { sva } from "../../../styled-system/css";

const subPageBarStyle = sva({
    slots: ["root", "title", "spacer"],
    base: {
        root: {
            display: "flex",
            alignItems: "center",
            // 戻るボタンを左右の余白に食い込ませ、アイコンの線を本文の左端にそろえる
            width: "calc(100% + {spacing.4})",
            marginX: "-2",
        },
        title: {
            flex: "1",
            minWidth: "0",
            textAlign: "center",
            fontSize: "18px",
            fontWeight: "bold",
            lineHeight: "1.5",
            color: "colorPalette.fg",
        },
        // 見出しを画面の中央に置くため、戻るボタンと同じ幅を右にも空ける。右のボタンもこの幅に置く
        spacer: {
            display: "flex",
            flexShrink: "0",
            justifyContent: "flex-end",
            width: "10",
        },
    },
});

export type SubPageBarProps = {
    /** 画面の見出し。文字のほか、顔と名前を並べたものなども置ける (撮影者の一覧) */
    title: ReactNode;
    /** 右端に置くボタン (自分の投稿のメニューなど)。戻るボタンと同じ幅に収める */
    action?: ReactNode;
} & (
    | {
          /** 戻るボタンの行き先 */
          backTo: string;
          onBack?: never;
      }
    | {
          /** 戻るボタンを押したときの動き。ページを移らずに閉じる画面 (切り抜きなど) で使う */
          onBack: () => void;
          backTo?: never;
      }
);

/** タブバーを出さない下層ページの上部バー。戻るボタンと中央の見出し、必要なら右端のボタンを置く */
export const SubPageBar = ({
    title,
    action,
    backTo,
    onBack,
}: SubPageBarProps) => {
    const style = subPageBarStyle();
    return (
        <header className={style.root}>
            {onBack ? (
                <IconButton
                    variant="ghost"
                    aria-label="もどる"
                    onClick={onBack}
                >
                    <ChevronLeft />
                </IconButton>
            ) : (
                <IconButton asChild variant="ghost" aria-label="もどる">
                    <Link to={backTo}>
                        <ChevronLeft />
                    </Link>
                </IconButton>
            )}
            <h1 className={style.title}>{title}</h1>
            <span
                className={style.spacer}
                aria-hidden={action ? undefined : true}
            >
                {action}
            </span>
        </header>
    );
};

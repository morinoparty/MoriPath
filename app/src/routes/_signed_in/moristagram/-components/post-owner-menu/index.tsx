import {
    Button,
    Dialog,
    IconButton,
    Menu,
    Portal,
} from "@morinoparty/chlorophyll-react/components";
import { Ellipsis } from "lucide-react";
import { useId, useState } from "react";
import { sva } from "../../../../../../styled-system/css";

const postOwnerMenuStyle = sva({
    slots: ["trigger", "backdrop", "error", "delete"],
    base: {
        trigger: {
            color: "colorPalette.fg",
        },
        // 情報のシートと同じく、画面の地の色を薄く敷いて後ろの投稿を沈める
        backdrop: {
            bg: "colorPalette.fg/32",
        },
        error: {
            fontSize: "13px",
            fontWeight: "medium",
            lineHeight: "1.7",
            color: "fg.error",
        },
        // 消すと戻せないため、確かめるボタンを赤のパレットで塗る
        delete: {
            colorPalette: "red",
        },
    },
});

export interface PostOwnerMenuProps {
    /** 確認の画面で「削除する」を押したとき */
    onDelete: () => void;
    /** 削除を送っている途中。閉じさせず、ボタンも押させない */
    deleting: boolean;
    /** 削除できなかったときの案内 */
    errorMessage: string | null;
    /** 最初からメニューを開いておく (Storybook で中身を見るため) */
    defaultMenuOpen?: boolean;
    /** 最初から確認の画面を開いておく (Storybook で中身を見るため) */
    defaultConfirmOpen?: boolean;
}

/**
 * 撮影者にだけ、詳細の上部バーの右に出す「…」のメニュー。
 * 「削除する」を選ぶと確認の画面を出し、そこで「削除する」を押したときだけ消す
 */
export const PostOwnerMenu = ({
    onDelete,
    deleting,
    errorMessage,
    defaultMenuOpen,
    defaultConfirmOpen = false,
}: PostOwnerMenuProps) => {
    const style = postOwnerMenuStyle();
    const [confirmOpen, setConfirmOpen] = useState(defaultConfirmOpen);
    // 誤って消さないよう、開いたときは「やめる」にフォーカスを置く
    const cancelId = useId();
    return (
        <>
            {/* 画面の右上から開くので、右端をそろえて画面外にはみ出さないようにする */}
            <Menu.Root
                defaultOpen={defaultMenuOpen}
                positioning={{ placement: "bottom-end", gutter: 4 }}
                onSelect={({ value }) => {
                    if (value === "delete") {
                        setConfirmOpen(true);
                    }
                }}
            >
                <Menu.Trigger asChild>
                    <IconButton
                        className={style.trigger}
                        variant="ghost"
                        aria-label="投稿のメニュー"
                    >
                        <Ellipsis />
                    </IconButton>
                </Menu.Trigger>
                <Menu.Positioner>
                    <Menu.Content>
                        <Menu.Item value="delete" variant="danger">
                            削除する
                        </Menu.Item>
                    </Menu.Content>
                </Menu.Positioner>
            </Menu.Root>
            <Dialog.Root
                open={confirmOpen}
                size="sm"
                role="alertdialog"
                onOpenChange={(details) => {
                    if (!details.open) {
                        setConfirmOpen(false);
                    }
                }}
                closeOnEscape={!deleting}
                closeOnInteractOutside={!deleting}
                initialFocusEl={() => document.getElementById(cancelId)}
            >
                <Portal>
                    <Dialog.Backdrop className={style.backdrop} />
                    <Dialog.Positioner>
                        <Dialog.Content>
                            <Dialog.Header>
                                <Dialog.Title>
                                    この投稿を削除しますか？
                                </Dialog.Title>
                            </Dialog.Header>
                            {errorMessage && (
                                <Dialog.Body>
                                    <p className={style.error} role="alert">
                                        {errorMessage}
                                    </p>
                                </Dialog.Body>
                            )}
                            <Dialog.Footer>
                                <Button
                                    id={cancelId}
                                    intent="secondary"
                                    size="md"
                                    disabled={deleting}
                                    onClick={() => setConfirmOpen(false)}
                                >
                                    やめる
                                </Button>
                                <Button
                                    className={style.delete}
                                    intent="primary"
                                    size="md"
                                    disabled={deleting}
                                    aria-busy={deleting || undefined}
                                    onClick={onDelete}
                                >
                                    {deleting ? "削除中…" : "削除する"}
                                </Button>
                            </Dialog.Footer>
                        </Dialog.Content>
                    </Dialog.Positioner>
                </Portal>
            </Dialog.Root>
        </>
    );
};

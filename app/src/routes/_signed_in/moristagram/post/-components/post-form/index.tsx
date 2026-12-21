import {
    Button,
    Checkbox,
    Field,
    PlayerAvatar,
    RadioGroup,
} from "@morinoparty/chlorophyll-react/components";
import { type FormEvent, type ReactNode, useId } from "react";
import { cx, sva } from "../../../../../../../styled-system/css";
import { field } from "../../../../../../../styled-system/recipes";
import { formatNumber } from "../../../../../../lib/format-number";
import { CaptionText } from "../../../-components/caption-text";
import { playerNameOf } from "../../../-functions/player-name";
import {
    countCaption,
    MAX_CAPTION_LENGTH,
    type PostFormValues,
} from "../../-functions/post-input";
import type { PostDraft } from "../../-types/post-draft";

// 場所を選ばないときのラジオボタンの値 (駅 ID は UUID なので重ならない)
const NO_STATION = "none";

const postFormStyle = sva({
    slots: [
        "root",
        "image",
        "section",
        "heading",
        "captionBox",
        "textarea",
        "captionMirror",
        "counter",
        "option",
        "optionText",
        "optionNote",
        "players",
        "player",
        "note",
        "error",
        "actions",
    ],
    base: {
        root: {
            display: "flex",
            flexDirection: "column",
            gap: "4",
        },
        // 縦横比は width / height 属性で決まるので、読み込み中も高さがずれない
        image: {
            width: "full",
            height: "auto",
            bg: "colorPalette.surface",
            borderRadius: "panel",
        },
        section: {
            display: "flex",
            flexDirection: "column",
            gap: "3",
            padding: "4",
            bg: "colorPalette.surface",
            borderRadius: "panel",
        },
        heading: {
            fontSize: "14px",
            fontWeight: "bold",
            color: "colorPalette.fg",
        },
        // 入力欄と、ハッシュタグに色を付けた同じ本文を同じマスに重ねる。
        // 高さは重ねた本文が決め、入力欄も同じ高さに伸びる (入力に合わせて伸びる)
        captionBox: {
            display: "grid",
            "& > *": { gridArea: "1 / 1" },
        },
        textarea: {
            minHeight: "24",
            // 文字は上に重ねた本文で見せる。キャレットと変換中の下線は文字の色のまま残す
            WebkitTextFillColor: "transparent",
            // 重ねた本文とずれないよう、手で縮めたりスクロールしたりさせない
            resize: "none",
            overflow: "hidden",
            whiteSpace: "pre-wrap",
            overflowWrap: "break-word",
        },
        // 入力欄と同じ余白・文字の大きさで本文を描く。押す・選ぶは下の入力欄に通す
        captionMirror: {
            minHeight: "24",
            pointerEvents: "none",
            bg: "transparent",
            borderColor: "transparent",
            whiteSpace: "pre-wrap",
            overflowWrap: "break-word",
            _disabled: { bg: "transparent" },
        },
        counter: {
            alignSelf: "flex-end",
            fontSize: "12px",
            fontVariantNumeric: "tabular-nums",
            color: "colorPalette.fg.muted",
            // 上限を超えたら数字だけエラーの色にする
            "&[data-over]": {
                color: "fg.error",
            },
        },
        option: {
            width: "full",
        },
        // 名前と補足 (距離や座標) を両端に置き、並びきらなければ補足を次の行に送る
        optionText: {
            display: "flex",
            flex: "1",
            flexWrap: "wrap",
            alignItems: "baseline",
            justifyContent: "space-between",
            columnGap: "3",
            minWidth: "0",
            overflowWrap: "anywhere",
        },
        optionNote: {
            fontSize: "12px",
            fontVariantNumeric: "tabular-nums",
            color: "colorPalette.fg.muted",
        },
        // 候補は 1 行に並べて横にスクロールさせ、人数が多くてもフォームを縦に伸ばさない
        players: {
            display: "flex",
            // Checkbox.Group は既定で縦に並べるため、横向きに直す
            flexDirection: "row",
            flexWrap: "nowrap",
            gap: "4",
            overflowX: "auto",
            overscrollBehaviorX: "contain",
            // スクロールしてもチェックの枠が切れないよう、上下に少し余白を取る
            paddingY: "1",
            scrollbarWidth: "none",
        },
        player: {
            display: "flex",
            alignItems: "center",
            gap: "2",
            flexShrink: "0",
            whiteSpace: "nowrap",
        },
        note: {
            fontSize: "14px",
            color: "colorPalette.fg.muted",
        },
        error: {
            fontSize: "14px",
            fontWeight: "medium",
            lineHeight: "1.5",
            color: "fg.error",
        },
        actions: {
            display: "flex",
            justifyContent: "space-between",
            gap: "3",
        },
    },
});

export interface PostFormProps {
    draft: PostDraft;
    values: PostFormValues;
    /** 変わった項目だけを受け取る */
    onChange: (changed: Partial<PostFormValues>) => void;
    /** 送っている途中の操作。無ければ null */
    pendingAction: "publish" | "discard" | null;
    canPublish: boolean;
    /** 投稿か破棄ができなかったときの案内 */
    errorMessage: string | null;
    onPublish: () => void;
    onDiscard: () => void;
}

interface ToggleProps {
    checked: boolean;
    disabled: boolean;
    onChange: (checked: boolean) => void;
    children: ReactNode;
}

/** 載せるかどうかを決めるチェックボックス 1 つ */
const Toggle = ({ checked, disabled, onChange, children }: ToggleProps) => {
    const style = postFormStyle();
    return (
        <Checkbox.Root
            className={style.option}
            checked={checked}
            disabled={disabled}
            onCheckedChange={(details) => onChange(details.checked === true)}
        >
            <Checkbox.Control />
            <Checkbox.Label className={style.optionText}>
                {children}
            </Checkbox.Label>
            <Checkbox.HiddenInput />
        </Checkbox.Root>
    );
};

/** 下書きを投稿にするフォーム。画像の下に、本文・場所・一緒にいた人・載せるものを並べる */
export const PostForm = ({
    draft,
    values,
    onChange,
    pendingAction,
    canPublish,
    errorMessage,
    onPublish,
    onDiscard,
}: PostFormProps) => {
    const style = postFormStyle();
    const companionsHeadingId = useId();
    const isPending = pendingAction !== null;
    const captionLength = countCaption(values.caption);
    const isCaptionOver = captionLength > MAX_CAPTION_LENGTH;

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        onPublish();
    };

    return (
        <form className={style.root} onSubmit={handleSubmit}>
            {/* 画面の準備が終わる前に押されるとブラウザが自分で送信するため、同じ下書きに戻れるようにする */}
            <input type="hidden" name="id" value={draft.id} />
            <img
                className={style.image}
                src={draft.imageUrl}
                width={draft.width}
                height={draft.height}
                alt="投稿するスクリーンショット"
            />

            <div className={style.section}>
                <Field.Root disabled={isPending} invalid={isCaptionOver}>
                    <Field.Label>本文</Field.Label>
                    <div className={style.captionBox}>
                        <Field.Textarea
                            className={style.textarea}
                            value={values.caption}
                            onChange={(event) =>
                                onChange({ caption: event.target.value })
                            }
                        />
                        {/* 読み上げは入力欄に任せ、こちらは見た目だけにする */}
                        <div
                            aria-hidden
                            className={cx(
                                field().textarea,
                                style.captionMirror,
                            )}
                            data-disabled={isPending ? "" : undefined}
                        >
                            <CaptionText text={values.caption} />
                            {/* 最後が改行のときも、入力欄と同じく空の行の高さを取る */}
                            {"\u200b"}
                        </div>
                    </div>
                    {/* 投稿するボタンが押せない理由を、入力欄と結び付けて読み上げさせる */}
                    {isCaptionOver && (
                        <Field.ErrorText>
                            {MAX_CAPTION_LENGTH}文字までです
                        </Field.ErrorText>
                    )}
                </Field.Root>
                <span
                    className={style.counter}
                    data-over={isCaptionOver ? "" : undefined}
                >
                    {captionLength} / {MAX_CAPTION_LENGTH}
                </span>
            </div>

            {draft.stations === null ? (
                <div className={style.section}>
                    <h2 className={style.heading}>場所</h2>
                    <p className={style.note}>
                        駅の情報を取得できませんでした。場所を選ばずに投稿できます
                    </p>
                </div>
            ) : (
                draft.stations.length > 0 && (
                    <RadioGroup.Root
                        className={style.section}
                        value={values.stationId ?? NO_STATION}
                        disabled={isPending}
                        onValueChange={({ value }) =>
                            onChange({
                                stationId: value === NO_STATION ? null : value,
                            })
                        }
                    >
                        <RadioGroup.Label className={style.heading}>
                            場所
                        </RadioGroup.Label>
                        <RadioGroup.Item
                            className={style.option}
                            value={NO_STATION}
                        >
                            <RadioGroup.ItemControl />
                            <RadioGroup.ItemText>選ばない</RadioGroup.ItemText>
                            <RadioGroup.ItemHiddenInput />
                        </RadioGroup.Item>
                        {draft.stations.map((station) => (
                            <RadioGroup.Item
                                key={station.id}
                                className={style.option}
                                value={station.id}
                            >
                                <RadioGroup.ItemControl />
                                <RadioGroup.ItemText
                                    className={style.optionText}
                                >
                                    <span>
                                        {station.name}
                                        {station.townLabel &&
                                            ` (${station.townLabel})`}
                                    </span>
                                    <span className={style.optionNote}>
                                        {formatNumber(
                                            Math.round(station.distance),
                                        )}{" "}
                                        ブロック
                                    </span>
                                </RadioGroup.ItemText>
                                <RadioGroup.ItemHiddenInput />
                            </RadioGroup.Item>
                        ))}
                    </RadioGroup.Root>
                )
            )}

            {draft.candidates.length > 0 && (
                <div className={style.section}>
                    <h2 id={companionsHeadingId} className={style.heading}>
                        一緒にいた人
                    </h2>
                    {/* 近くにいた人 (最初から選んである) を先に、同じサーバーにいたほかの人をあとに並べる */}
                    <Checkbox.Group
                        className={style.players}
                        aria-labelledby={companionsHeadingId}
                        value={values.companions}
                        disabled={isPending}
                        onValueChange={(companions) => onChange({ companions })}
                    >
                        {draft.candidates.map((player) => (
                            <Checkbox.Root
                                key={player.id}
                                value={player.id}
                                className={style.player}
                            >
                                <Checkbox.Control />
                                <Checkbox.Label className={style.player}>
                                    <PlayerAvatar
                                        playerId={player.id}
                                        playerName={player.name ?? ""}
                                        size="sm"
                                        decorative
                                    />
                                    <span>{playerNameOf(player)}</span>
                                </Checkbox.Label>
                                <Checkbox.HiddenInput />
                            </Checkbox.Root>
                        ))}
                    </Checkbox.Group>
                </div>
            )}

            {/* シェーダーは選べず、使っていれば載る。座標は載せるのが既定で、外したいときだけ切る */}
            <div className={style.section}>
                <Toggle
                    checked={values.showCoordinates}
                    disabled={isPending}
                    onChange={(showCoordinates) =>
                        onChange({ showCoordinates })
                    }
                >
                    <span>座標を記録する</span>
                </Toggle>
            </div>

            {errorMessage && (
                <p className={style.error} role="alert">
                    {errorMessage}
                </p>
            )}
            <div className={style.actions}>
                {/* Button の type は既定で submit なので、破棄と一緒に投稿が送られないよう必ず button にする */}
                <Button
                    type="button"
                    intent="secondary"
                    disabled={isPending}
                    aria-busy={pendingAction === "discard" || undefined}
                    onClick={onDiscard}
                >
                    {pendingAction === "discard" ? "破棄中…" : "破棄する"}
                </Button>
                <Button
                    type="submit"
                    intent="primary"
                    disabled={isPending || !canPublish}
                    aria-busy={pendingAction === "publish" || undefined}
                >
                    {pendingAction === "publish" ? "投稿中…" : "投稿する"}
                </Button>
            </div>
        </form>
    );
};

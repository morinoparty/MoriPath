import {
    Button,
    Checkbox,
    Field,
    PlayerAvatar,
    RadioGroup,
    Switch,
} from "@morinoparty/chlorophyll-react/components";
import { Crop } from "lucide-react";
import { type FormEvent, useId, useState } from "react";
import { cx, sva } from "../../../../../../../styled-system/css";
import { field } from "../../../../../../../styled-system/recipes";
import { formatNumber } from "../../../../../../lib/format-number";
import { canCropImage } from "../../../../../../lib/moristagram/post-crop";
import { BlurhashImage } from "../../../-components/blurhash-image";
import { CaptionText } from "../../../-components/caption-text";
import { feedImageAspectOf } from "../../../-functions/image-aspect";
import { playerNameOf } from "../../../-functions/player-name";
import {
    countCaption,
    MAX_CAPTION_LENGTH,
    type PostFormValues,
} from "../../-functions/post-input";
import type { PostDraft } from "../../-types/post-draft";
import { CropEditor } from "../crop-editor";

// 場所を選ばないときのラジオボタンの値 (駅 ID は UUID なので重ならない)
const NO_STATION = "none";

const postFormStyle = sva({
    slots: [
        "root",
        "photo",
        "cropHint",
        "fields",
        "section",
        "heading",
        "label",
        "captionBox",
        "textarea",
        "captionMirror",
        "counter",
        "stations",
        "option",
        "optionText",
        "optionTown",
        "optionDistance",
        "players",
        "player",
        "face",
        "badge",
        "playerName",
        "note",
        "switchLabel",
        "submit",
        "error",
        "actions",
        "publish",
    ],
    base: {
        // 写真は画面の横幅いっぱいに出し、入力欄は左右に余白を取って下に並べる
        root: {
            display: "flex",
            flexDirection: "column",
            gap: "4",
        },
        // 写真のどこを押しても切り抜き画面を開く
        photo: {
            position: "relative",
            display: "block",
            width: "full",
            padding: "0",
            border: "none",
            bg: "transparent",
            cursor: "pointer",
            _focusVisible: {
                outlineStyle: "solid",
                outlineWidth: "2px",
                outlineColor: "colorPalette.focus.ring",
                outlineOffset: "-2px",
            },
            _disabled: { cursor: "default" },
        },
        // 切り抜けることを示す、写真の右下の小さな丸
        cropHint: {
            position: "absolute",
            right: "3",
            bottom: "3",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: "8",
            height: "8",
            borderRadius: "full",
            bg: "colorPalette.surface",
            backdropFilter: "blur(6px)",
            color: "colorPalette.fg",
            "& svg": { width: "18px", height: "18px" },
        },
        // 項目は面で囲まず、間隔だけで分ける
        fields: {
            display: "flex",
            flexDirection: "column",
            gap: "8",
            paddingTop: "5",
            paddingX: "6",
        },
        section: {
            display: "flex",
            flexDirection: "column",
            gap: "2",
        },
        heading: {
            fontSize: "15px",
            fontWeight: "bold",
            lineHeight: "1.5",
            color: "colorPalette.fg",
        },
        // 入力欄の意味は置いてある文字で伝わるため、見出しは読み上げだけにする
        label: {
            srOnly: true,
        },
        // 入力欄と、ハッシュタグに色を付けた同じ本文を同じマスに重ねる。
        // 高さは重ねた本文が決め、入力欄も同じ高さに伸びる (入力に合わせて伸びる)
        captionBox: {
            display: "grid",
            "& > *": { gridArea: "1 / 1" },
        },
        textarea: {
            minHeight: "104px",
            // キャレットも本文と同じ色にする
            color: "gray.12",
            // 文字は上に重ねた本文で見せる。キャレットと変換中の下線は文字の色のまま残す
            WebkitTextFillColor: "transparent",
            // 置いてある文字 (placeholder) は本文が無いときだけなので、入力欄の側で見せる
            _placeholder: { WebkitTextFillColor: "currentColor" },
            // 重ねた本文とずれないよう、手で縮めたりスクロールしたりさせない
            resize: "none",
            overflow: "hidden",
            whiteSpace: "pre-wrap",
            overflowWrap: "break-word",
        },
        // 入力欄と同じ余白・文字の大きさで本文を描く。押す・選ぶは下の入力欄に通す
        captionMirror: {
            minHeight: "104px",
            pointerEvents: "none",
            color: "gray.12",
            bg: "transparent",
            borderColor: "transparent",
            whiteSpace: "pre-wrap",
            overflowWrap: "break-word",
            _disabled: { bg: "transparent" },
        },
        counter: {
            alignSelf: "flex-end",
            fontSize: "12px",
            fontWeight: "medium",
            fontVariantNumeric: "tabular-nums",
            color: "colorPalette.fg.muted",
            // 上限を超えたら数字だけエラーの色にする
            "&[data-over]": {
                color: "fg.error",
            },
        },
        // 駅は行の高さだけで並べ、見出しの下にだけ少し間を空ける
        stations: {
            gap: "0",
            "& > [data-part=label]": { marginBottom: "1" },
        },
        // 1 行ずつ押しやすい高さを取り、線や面では区切らない
        option: {
            width: "full",
            minHeight: "11",
            gap: "2",
        },
        // 駅の名前と街を左に、距離を右端に置く。並びきらなければ距離を次の行に送る
        optionText: {
            display: "flex",
            flex: "1",
            flexWrap: "wrap",
            alignItems: "baseline",
            columnGap: "2",
            minWidth: "0",
            fontSize: "14px",
            overflowWrap: "anywhere",
        },
        optionTown: {
            fontSize: "13px",
            color: "colorPalette.fg.muted",
        },
        optionDistance: {
            marginLeft: "auto",
            fontSize: "13px",
            fontVariantNumeric: "tabular-nums",
            color: "colorPalette.fg.muted",
        },
        // 候補は顔を 1 行に並べて横にスクロールさせ、人数が多くてもフォームを縦に伸ばさない。
        // 右端は画面の端まで伸ばし、続きがあることを途中で切れた顔で見せる
        players: {
            display: "flex",
            // Checkbox.Group は既定で縦に並べるため、横向きに直す
            flexDirection: "row",
            flexWrap: "nowrap",
            alignItems: "flex-start",
            gap: "3",
            marginRight: "-6",
            paddingRight: "6",
            // チェックのフォーカスの枠が切れないよう、上下に少し余白を取る
            paddingY: "0.5",
            overflowX: "auto",
            overscrollBehaviorX: "contain",
            scrollbarWidth: "none",
        },
        // 顔の右下にチェックを重ね、名前を下に置く
        player: {
            flexDirection: "column",
            flexShrink: "0",
            gap: "1.5",
            width: "16",
        },
        face: {
            position: "relative",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: "52px",
            height: "52px",
        },
        // 顔の角に重ねる小さなチェック。地の色の縁で顔から切り離して見せる
        badge: {
            position: "absolute",
            top: "38px",
            left: "38px",
            borderWidth: "2px",
            borderColor: "colorPalette.bg",
        },
        // 選んだ人の名前だけを濃くする
        playerName: {
            width: "full",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            textAlign: "center",
            fontSize: "12px",
            fontWeight: "medium",
            lineHeight: "1.5",
            color: "colorPalette.fg.muted",
            _checked: { color: "colorPalette.fg" },
        },
        note: {
            fontSize: "14px",
            lineHeight: "1.7",
            color: "colorPalette.fg.muted",
        },
        switchLabel: {
            fontSize: "14px",
        },
        submit: {
            display: "flex",
            flexDirection: "column",
            gap: "3",
        },
        error: {
            fontSize: "14px",
            fontWeight: "medium",
            lineHeight: "1.7",
            color: "fg.error",
        },
        actions: {
            display: "flex",
            gap: "3",
        },
        // 投稿するを広く取り、破棄するは文字の幅だけにする
        publish: {
            flex: "1",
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

/** 下書きを投稿にするフォーム。横幅いっぱいの写真の下に、本文・場所・一緒にいた人・座標を記録するかを並べる */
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
    const [cropOpen, setCropOpen] = useState(false);
    // 短い辺が 720px に満たない画像は、どの比率でも切り抜けないので、切り抜きを出さない
    const canCrop = canCropImage(draft);

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        onPublish();
    };

    return (
        <form className={style.root} onSubmit={handleSubmit}>
            {/* 画面の準備が終わる前に押されるとブラウザが自分で送信するため、同じ下書きに戻れるようにする */}
            <input type="hidden" name="id" value={draft.id} />
            {/* 一覧と同じ縦横比と切り抜きで見せ、投稿したときの見え方をそのまま確かめられるようにする */}
            {canCrop ? (
                <button
                    type="button"
                    className={style.photo}
                    aria-label="写真を切り抜く"
                    disabled={isPending}
                    onClick={() => setCropOpen(true)}
                >
                    <BlurhashImage
                        src={draft.imageUrl}
                        width={draft.width}
                        height={draft.height}
                        placeholderUrl={draft.placeholderUrl}
                        alt="投稿するスクリーンショット"
                        aspectRatio={feedImageAspectOf({
                            ...draft,
                            crop: values.crop,
                        })}
                        crop={values.crop}
                    />
                    <span className={style.cropHint} aria-hidden>
                        <Crop />
                    </span>
                </button>
            ) : (
                <BlurhashImage
                    src={draft.imageUrl}
                    width={draft.width}
                    height={draft.height}
                    placeholderUrl={draft.placeholderUrl}
                    alt="投稿するスクリーンショット"
                    aspectRatio={feedImageAspectOf(draft)}
                />
            )}
            {canCrop && (
                <CropEditor
                    open={cropOpen}
                    image={{
                        src: draft.imageUrl,
                        width: draft.width,
                        height: draft.height,
                        placeholderUrl: draft.placeholderUrl,
                    }}
                    crop={values.crop}
                    onApply={(crop) => {
                        onChange({ crop });
                        setCropOpen(false);
                    }}
                    onClose={() => setCropOpen(false)}
                />
            )}
            <div className={style.fields}>
                <div className={style.section}>
                    <Field.Root disabled={isPending} invalid={isCaptionOver}>
                        <Field.Label className={style.label}>本文</Field.Label>
                        <div className={style.captionBox}>
                            <Field.Textarea
                                className={style.textarea}
                                value={values.caption}
                                placeholder="この一枚について書いてみよう"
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
                            駅の情報を読み込めませんでした。場所なしで投稿できるよ！
                        </p>
                    </div>
                ) : (
                    // 駅の無いサーバー (資源サーバーなど) では、場所の項目ごと出さない
                    draft.stations.length > 0 && (
                        <RadioGroup.Root
                            className={style.stations}
                            value={values.stationId ?? NO_STATION}
                            disabled={isPending}
                            onValueChange={({ value }) =>
                                onChange({
                                    stationId:
                                        value === NO_STATION ? null : value,
                                })
                            }
                        >
                            <RadioGroup.Label className={style.heading}>
                                場所
                            </RadioGroup.Label>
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
                                        <span>{station.name}</span>
                                        {station.townLabel && (
                                            <span className={style.optionTown}>
                                                {station.townLabel}
                                            </span>
                                        )}
                                        <span className={style.optionDistance}>
                                            {formatNumber(
                                                Math.round(station.distance),
                                            )}{" "}
                                            ブロック
                                        </span>
                                    </RadioGroup.ItemText>
                                    <RadioGroup.ItemHiddenInput />
                                </RadioGroup.Item>
                            ))}
                            {/* 近い駅から順に並べ、選ばないは最後に置く */}
                            <RadioGroup.Item
                                className={style.option}
                                value={NO_STATION}
                            >
                                <RadioGroup.ItemControl />
                                <RadioGroup.ItemText
                                    className={style.optionText}
                                >
                                    選ばない
                                </RadioGroup.ItemText>
                                <RadioGroup.ItemHiddenInput />
                            </RadioGroup.Item>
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
                            size="sm"
                            aria-labelledby={companionsHeadingId}
                            value={values.companions}
                            disabled={isPending}
                            onValueChange={(companions) =>
                                onChange({ companions })
                            }
                        >
                            {draft.candidates.map((player) => (
                                <Checkbox.Root
                                    key={player.id}
                                    value={player.id}
                                    className={style.player}
                                >
                                    <span className={style.face}>
                                        <PlayerAvatar
                                            playerId={player.id}
                                            playerName={player.name ?? ""}
                                            decorative
                                        />
                                        <Checkbox.Control
                                            className={style.badge}
                                        />
                                    </span>
                                    <Checkbox.Label
                                        className={style.playerName}
                                    >
                                        {playerNameOf(player)}
                                    </Checkbox.Label>
                                    <Checkbox.HiddenInput />
                                </Checkbox.Root>
                            ))}
                        </Checkbox.Group>
                    </div>
                )}
                {/* シェーダーは選べず、使っていれば載る。座標は載せるのが既定で、外したいときだけ切る */}
                <Switch.Root
                    checked={values.showCoordinates}
                    disabled={isPending}
                    onCheckedChange={(details) =>
                        onChange({ showCoordinates: details.checked })
                    }
                >
                    <Switch.Control>
                        <Switch.Thumb />
                    </Switch.Control>
                    <Switch.Label className={style.switchLabel}>
                        座標を記録する
                    </Switch.Label>
                    <Switch.HiddenInput />
                </Switch.Root>
                <div className={style.submit}>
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
                            {pendingAction === "discard"
                                ? "破棄中…"
                                : "破棄する"}
                        </Button>
                        <Button
                            className={style.publish}
                            type="submit"
                            intent="primary"
                            disabled={isPending || !canPublish}
                            aria-busy={pendingAction === "publish" || undefined}
                        >
                            {pendingAction === "publish"
                                ? "投稿中…"
                                : "投稿する"}
                        </Button>
                    </div>
                </div>
            </div>
        </form>
    );
};

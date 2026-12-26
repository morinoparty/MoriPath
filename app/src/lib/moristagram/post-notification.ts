// もりすたぐらむの新しい投稿を Discord の webhook に知らせる。
// 規約 (第6条 3) により、撮影場所の座標と一緒にいた人の名前は本サービスの外に載せないため、ここでは受け取らない

/** 投稿と一緒に受け取る、通知用の画像 (JPEG の data URL) の先頭。/9j/ は JPEG の署名 (FF D8 FF) */
export const PREVIEW_IMAGE_PREFIX = "data:image/jpeg;base64,/9j/";

// Discord が遅くても、裏の処理を長く残さない
const WEBHOOK_TIMEOUT_MS = 10_000;

/** Discord に出す送り主の名前 */
const SENDER_NAME = "もりぱす / もりすたぐらむ";

// Discord はアイコンを丸く切り抜くため、余白のある maskable のロゴを使う
const SENDER_ICON_PATH = "/icons/icon-maskable-512.png";

// Discord の部品の種類 (Components V2)。embed の枠を出さずに画像を大きく見せ、ボタンも置ける
const COMPONENT = {
    actionRow: 1,
    button: 2,
    text: 10,
    mediaGallery: 12,
} as const;
const LINK_BUTTON_STYLE = 5;
const IS_COMPONENTS_V2 = 1 << 15;

const IMAGE_FILENAME = "moristagram.jpg";

/** 通知に載せる内容 */
export interface PostNotification {
    /** 投稿の詳細の URL */
    postUrl: string;
    /** 投稿した人の名前。引けなかったときは null */
    playerName: string | null;
    caption: string | null;
    stationName: string | null;
    /** 写真と本文を 1 枚に描いたカード (JPEG の data URL)。ブラウザで作れなかったときは無い */
    previewImage?: string;
}

/** 本文が Discord の装飾やリンクとして解釈されないようにする */
const escapeMarkdown = (text: string): string =>
    text.replace(/[\\*_~`|>#[\]()<-]/g, "\\$&");

const jpegBlobOf = (dataUrl: string): Blob => {
    const base64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
    return new Blob(
        [Uint8Array.from(atob(base64), (char) => char.charCodeAt(0))],
        { type: "image/jpeg" },
    );
};

/** お知らせの文と、投稿の内容。カードの画像があればそれを見せ、無ければ本文と場所を文字で伝える */
const buildBody = ({
    playerName,
    caption,
    stationName,
    previewImage,
}: PostNotification) => {
    const heading = playerName
        ? `**${escapeMarkdown(playerName)}** さんから、もりすたぐらむにあたらしい投稿がありました！`
        : "もりすたぐらむにあたらしい投稿がありました！";
    if (previewImage) {
        return [
            { type: COMPONENT.text, content: heading },
            {
                type: COMPONENT.mediaGallery,
                items: [{ media: { url: `attachment://${IMAGE_FILENAME}` } }],
            },
        ];
    }
    const content = [
        heading,
        caption && escapeMarkdown(caption),
        // -# は小さな文字
        stationName && `-# 📍 ${escapeMarkdown(stationName)}`,
    ]
        .filter(Boolean)
        .join("\n");
    return [{ type: COMPONENT.text, content }];
};

/** 投稿の画面へ移るボタン */
const buildLink = (postUrl: string) => ({
    type: COMPONENT.actionRow,
    components: [
        {
            type: COMPONENT.button,
            style: LINK_BUTTON_STYLE,
            label: "もりすたぐらむで見る",
            emoji: { name: "🌳" },
            url: postUrl,
        },
    ],
});

/** webhook に送る本文を作る */
export const buildNotificationForm = (
    notification: PostNotification,
): FormData => {
    const { postUrl, previewImage } = notification;
    const form = new FormData();
    form.set(
        "payload_json",
        JSON.stringify({
            username: SENDER_NAME,
            avatar_url: new URL(SENDER_ICON_PATH, postUrl).href,
            flags: IS_COMPONENTS_V2,
            components: [...buildBody(notification), buildLink(postUrl)],
            // 本文に @everyone などが書かれていても、誰にも通知を飛ばさない
            allowed_mentions: { parse: [] },
        }),
    );
    if (previewImage) {
        // 画像の URL はサインインした人にしか返らないため、画像そのものを添付する
        form.set("files[0]", jpegBlobOf(previewImage), IMAGE_FILENAME);
    }
    return form;
};

/** Discord に知らせる。失敗したら投げる (webhook の URL は秘密なので、エラーに含めない) */
export const notifyPost = async (
    webhookUrl: string,
    notification: PostNotification,
): Promise<void> => {
    const url = new URL(webhookUrl);
    // これが無いと、Discord は components を読まない
    url.searchParams.set("with_components", "true");
    const response = await fetch(url, {
        method: "POST",
        body: buildNotificationForm(notification),
        signal: AbortSignal.timeout(WEBHOOK_TIMEOUT_MS),
    });
    if (!response.ok) {
        throw new Error(
            `Discord の webhook が ${response.status} を返しました`,
        );
    }
};

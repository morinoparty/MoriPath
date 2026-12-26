import { splitCaption } from "../../../../../lib/moristagram/caption-tags";
import type { PostDraft } from "../-types/post-draft";
import type { PostFormValues } from "./post-input";

// Discord の通知に載せる、写真と投稿者・本文・場所を 1 枚にまとめた、絵はがき風のカードを描く。
// 端末の表示モードで見た目が変わらないよう、色はトークンを読まずにアプリの地の色とロゴの色で固定する
const COLORS = {
    bg: "#ebf3f1",
    fg: "#054a1c",
    muted: "#5b7f69",
    // 投稿の画面と同じく、本文は黒、ハッシュタグは緑にする
    caption: "#202020",
    tag: "#12873f",
};
// アプリの本文と同じ書体
const FONT_FAMILY = "Satoshi, GenJyuuGothicLP, 'Noto Sans JP', sans-serif";
const JPEG_QUALITY = 0.9;

const CARD_WIDTH = 1200;
const PADDING = 40;
const GAP = 32;
const RADIUS = 36;
const AVATAR_SIZE = 112;
// 文字を右に置くときは、狭い幅に名前と並べるため小さくする
const SIDE_AVATAR_SIZE = 88;

// 右下にいつも置く、ロゴと名前
const LOGO_SRC = "/icons/icon-192.png";
const LOGO_SIZE = 52;
const BRAND_NAME = "もりすたぐらむ";
const BRAND_GAP = 8;

/** ロゴの上に押す切手。投稿ごとにどれか 1 つを選ぶ。maxHeight は、絵が粗くならない高さの上限 */
const STAMPS = [
    { src: "/morinoparty-kitte.png", maxHeight: 240 },
    { src: "/morinoparty-stamp.png", maxHeight: 176 },
];
// 文字を下に置くときの高さと、右に置いて文字が多いときに縮める下限
const BOTTOM_STAMP_HEIGHT = 128;
const SIDE_STAMP_MIN_HEIGHT = 100;

// これより縦に長い写真は、文字を下ではなく右に置く (下に置くと、カードが縦長になって小さく表示される)
const SIDE_LAYOUT_MAX_RATIO = 1.2;
const SIDE_PHOTO_HEIGHT = 720;

interface TextStyle {
    font: string;
    color: string;
    lineHeight: number;
}
const textStyle = (
    weight: number,
    size: number,
    color: string,
    lineHeight: number,
): TextStyle => ({
    font: `${weight} ${size}px ${FONT_FAMILY}`,
    color,
    lineHeight,
});
// 名前は、1 行に収まるまでこの範囲で小さくする
const NAME_MAX_SIZE = 40;
const NAME_MIN_SIZE = 26;
const nameStyle = (size: number) => textStyle(700, size, COLORS.fg, size * 1.4);
const STYLES = {
    name: nameStyle(NAME_MAX_SIZE),
    caption: textStyle(500, 32, COLORS.caption, 48),
    place: textStyle(500, 26, COLORS.muted, 44),
    brand: textStyle(700, 26, COLORS.muted, 36),
};

/** 続けて描く文字。ハッシュタグだけ色を変える */
interface TextRun {
    text: string;
    isTag: boolean;
}

interface TextLine {
    runs: TextRun[];
    style: TextStyle;
}

const loadImage = async (src: string): Promise<HTMLImageElement> => {
    const image = new Image();
    // 別のオリジンの画像 (顔) も、描いたあとに書き出せるようにする
    image.crossOrigin = "anonymous";
    image.src = src;
    await image.decode();
    return image;
};

/** 折り返してよい単位に分ける。ハッシュタグは途中で切らず、句読点や閉じ括弧は行頭に来ないよう前の語に付ける */
const segmentsOf = (text: string): TextRun[] => {
    const words = new Intl.Segmenter("ja", { granularity: "word" });
    const segments: TextRun[] = [];
    for (const token of splitCaption(text)) {
        if (token.type === "tag") {
            segments.push({ text: token.value, isTag: true });
            continue;
        }
        for (const { segment } of words.segment(token.value)) {
            const last = segments.at(-1);
            if (last && /^[、。，．！？!?）」』】…]/.test(segment)) {
                last.text += segment;
            } else {
                segments.push({ text: segment, isTag: false });
            }
        }
    }
    return segments;
};

/** 幅に収まるよう折り返す。1 つの単位だけで幅を超えるときは、文字ごとに折り返す */
const wrapText = (
    context: CanvasRenderingContext2D,
    text: string,
    style: TextStyle,
    maxWidth: number,
): TextLine[] => {
    context.font = style.font;
    const fits = (value: string) =>
        context.measureText(value.trimEnd()).width <= maxWidth;
    const lines: TextLine[] = [];
    for (const paragraph of text.split("\n")) {
        let lineText = "";
        let runs: TextRun[] = [];
        for (const segment of segmentsOf(paragraph)) {
            const pieces = fits(segment.text)
                ? [segment.text]
                : [...segment.text];
            for (const piece of pieces) {
                if (lineText && !fits(lineText + piece)) {
                    lines.push({ runs, style });
                    lineText = "";
                    runs = [];
                }
                // 折り返した行の頭に、空白を残さない
                const added =
                    lineText || lines.length === 0 ? piece : piece.trimStart();
                lineText += added;
                runs.push({ text: added, isTag: segment.isTag });
            }
        }
        lines.push({ runs, style });
    }
    return lines;
};

/** 名前を 1 行に収める。いちばん小さくしても収まらなければ折り返す */
const fitName = (
    context: CanvasRenderingContext2D,
    name: string,
    maxWidth: number,
): TextLine[] => {
    let size = NAME_MAX_SIZE;
    let lines = wrapText(context, name, nameStyle(size), maxWidth);
    while (lines.length > 1 && size > NAME_MIN_SIZE) {
        size -= 2;
        lines = wrapText(context, name, nameStyle(size), maxWidth);
    }
    return lines;
};

const heightOf = (lines: TextLine[]): number =>
    lines.reduce((total, { style }) => total + style.lineHeight, 0);

const drawLines = (
    context: CanvasRenderingContext2D,
    lines: TextLine[],
    x: number,
    top: number,
) => {
    context.textBaseline = "middle";
    let y = top;
    for (const { runs, style } of lines) {
        context.font = style.font;
        let runX = x;
        for (const { text, isTag } of runs) {
            context.fillStyle = isTag ? COLORS.tag : style.color;
            context.fillText(text, runX, y + style.lineHeight / 2);
            runX += context.measureText(text).width;
        }
        y += style.lineHeight;
    }
};

const drawRounded = (
    context: CanvasRenderingContext2D,
    [x, y, width, height]: [number, number, number, number],
    radius: number,
    draw: () => void,
) => {
    context.save();
    context.beginPath();
    context.roundRect(x, y, width, height, radius);
    context.clip();
    draw();
    context.restore();
};

/**
 * カードを JPEG の data URL にする。
 * Discord は AVIF を表示できず、切り抜きで隠した部分も外に出したくないため、写真は見せる範囲だけを描く。
 * 作れなくても投稿は続けられるよう、失敗したら undefined を返す
 */
export const createPostCard = async (
    draft: Pick<
        PostDraft,
        "imageUrl" | "width" | "height" | "player" | "avatarUrl" | "stations"
    >,
    { crop, caption, stationId }: PostFormValues,
): Promise<string | undefined> => {
    try {
        const stamp = STAMPS[Math.floor(Math.random() * STAMPS.length)];
        const name = draft.player.name ?? "だれかの写真";
        const station = draft.stations?.find(({ id }) => id === stationId);
        const place = station ? `${station.name}にて` : "";
        const [photo, logo, stampImage, avatar] = await Promise.all([
            loadImage(draft.imageUrl),
            loadImage(LOGO_SRC),
            loadImage(stamp.src),
            // 顔が取れなくても、写真は載せる
            loadImage(draft.avatarUrl).catch(() => null),
            // 使う文字の分のフォントを先に読む。読めなければ端末の書体で描く
            ...Object.values(STYLES).map(({ font }) =>
                document.fonts
                    .load(font, `${name}${caption}${place}${BRAND_NAME}`)
                    .catch(() => null),
            ),
        ] as const);
        const source = crop ?? {
            x: 0,
            y: 0,
            width: draft.width,
            height: draft.height,
        };
        const ratio = source.width / source.height;

        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");
        if (!context) {
            return undefined;
        }

        const isSide = ratio < SIDE_LAYOUT_MAX_RATIO;
        const photoWidth = Math.round(
            isSide ? SIDE_PHOTO_HEIGHT * ratio : CARD_WIDTH - PADDING * 2,
        );
        const photoHeight = Math.round(photoWidth / ratio);
        const infoX = isSide ? PADDING + photoWidth + GAP : PADDING;
        const infoWidth = CARD_WIDTH - PADDING - infoX;
        const avatarSize = isSide ? SIDE_AVATAR_SIZE : AVATAR_SIZE;
        const nameX = infoX + avatarSize + (isSide ? GAP / 2 : GAP);

        context.font = STYLES.brand.font;
        const brandWidth =
            LOGO_SIZE + BRAND_GAP + context.measureText(BRAND_NAME).width;
        const brandHeight = BRAND_GAP + LOGO_SIZE;

        // 名前はいつも顔の右。本文と場所は、写真の下なら名前の下、写真の右なら顔の下から幅いっぱいに置く
        const nameWidth =
            CARD_WIDTH - PADDING - nameX - (isSide ? 0 : brandWidth + GAP);
        const bodyX = isSide ? infoX : nameX;
        const bodyWidth = isSide ? infoWidth : nameWidth;
        const nameLines = fitName(context, name, nameWidth);
        const bodyLines = [
            ...(caption.trim()
                ? wrapText(context, caption.trim(), STYLES.caption, bodyWidth)
                : []),
            ...(place ? wrapText(context, place, STYLES.place, bodyWidth) : []),
        ];
        const nameHeight = heightOf(nameLines);
        const bodyHeight = heightOf(bodyLines);

        const sideBodyTop = Math.max(avatarSize, nameHeight) + GAP / 2;
        const sideBodyBottom = sideBodyTop + bodyHeight + GAP;
        const stampHeight = isSide
            ? Math.min(
                  Math.max(
                      photoHeight - sideBodyBottom - brandHeight,
                      SIDE_STAMP_MIN_HEIGHT,
                  ),
                  stamp.maxHeight,
              )
            : BOTTOM_STAMP_HEIGHT;
        const markHeight = stampHeight + brandHeight;
        // 写真の下に置くときの、顔と文字のまとまりの高さ
        const profileHeight = Math.max(avatarSize, nameHeight + bodyHeight);
        const infoHeight = isSide
            ? Math.max(photoHeight, sideBodyBottom + markHeight)
            : Math.max(profileHeight, markHeight);
        const infoY = isSide ? PADDING : PADDING + photoHeight + GAP;
        const photoY = isSide
            ? PADDING + (infoHeight - photoHeight) / 2
            : PADDING;
        const avatarY = isSide
            ? infoY
            : infoY + (infoHeight - profileHeight) / 2;
        const nameY = isSide
            ? infoY + Math.max(0, avatarSize - nameHeight) / 2
            : infoY + (infoHeight - nameHeight - bodyHeight) / 2;
        const bodyY = isSide ? infoY + sideBodyTop : nameY + nameHeight;

        // 大きさを変えると描いたものは消えるため、測り終えてから決める
        canvas.width = CARD_WIDTH;
        canvas.height = infoY + infoHeight + PADDING;
        context.fillStyle = COLORS.bg;
        context.fillRect(0, 0, canvas.width, canvas.height);

        drawRounded(
            context,
            [PADDING, photoY, photoWidth, photoHeight],
            RADIUS,
            () =>
                context.drawImage(
                    photo,
                    source.x,
                    source.y,
                    source.width,
                    source.height,
                    PADDING,
                    photoY,
                    photoWidth,
                    photoHeight,
                ),
        );
        if (avatar) {
            drawRounded(
                context,
                [infoX, avatarY, avatarSize, avatarSize],
                avatarSize / 4,
                () => {
                    // ドット絵なので、ぼかさずに拡大する
                    context.imageSmoothingEnabled = false;
                    context.drawImage(
                        avatar,
                        infoX,
                        avatarY,
                        avatarSize,
                        avatarSize,
                    );
                },
            );
        }
        drawLines(context, nameLines, nameX, nameY);
        drawLines(context, bodyLines, bodyX, bodyY);

        // 切手とロゴを、右下にそろえて縦に並べる
        const right = CARD_WIDTH - PADDING;
        const bottom = infoY + infoHeight;
        const stampWidth =
            (stampHeight * stampImage.naturalWidth) / stampImage.naturalHeight;
        context.drawImage(
            stampImage,
            right - stampWidth,
            bottom - markHeight,
            stampWidth,
            stampHeight,
        );
        context.drawImage(
            logo,
            right - brandWidth,
            bottom - LOGO_SIZE,
            LOGO_SIZE,
            LOGO_SIZE,
        );
        drawLines(
            context,
            [
                {
                    runs: [{ text: BRAND_NAME, isTag: false }],
                    style: STYLES.brand,
                },
            ],
            right - brandWidth + LOGO_SIZE + BRAND_GAP,
            bottom - (LOGO_SIZE + STYLES.brand.lineHeight) / 2,
        );
        return canvas.toDataURL("image/jpeg", JPEG_QUALITY);
    } catch (error) {
        console.warn("通知用のカードを作れません:", error);
        return undefined;
    }
};

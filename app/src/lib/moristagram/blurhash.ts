// blurhash の文字の並び (83 進数の各桁)
export const BLURHASH_ALPHABET =
    "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz#$%*+,-.:;=?@[]^_{|}~";

/** 83 進数の文字列を数にする。知らない文字があれば null */
const decode83 = (text: string): number | null => {
    let value = 0;
    for (const char of text) {
        const digit = BLURHASH_ALPHABET.indexOf(char);
        if (digit === -1) {
            return null;
        }
        value = value * 83 + digit;
    }
    return value;
};

/** 先頭の文字が表す、横と縦の成分の数 */
const componentCountOf = (
    sizeFlag: number,
): { componentsX: number; componentsY: number } => ({
    componentsX: (sizeFlag % 9) + 1,
    componentsY: Math.floor(sizeFlag / 9) + 1,
});

/** 0〜255 の sRGB の値を、計算に使う線形の明るさ (0〜1) にする */
const srgbToLinear = (value: number): number => {
    const ratio = value / 255;
    return ratio <= 0.04045 ? ratio / 12.92 : ((ratio + 0.055) / 1.055) ** 2.4;
};

/** 線形の明るさを、0〜255 の sRGB の値に戻す */
const linearToSrgb = (value: number): number => {
    const ratio = Math.max(0, Math.min(1, value));
    return ratio <= 0.0031308
        ? Math.trunc(ratio * 12.92 * 255 + 0.5)
        : Math.trunc((1.055 * ratio ** (1 / 2.4) - 0.055) * 255 + 0.5);
};

/** 符号を残したまま累乗する */
const signPow = (value: number, exponent: number): number =>
    Math.sign(value) * Math.abs(value) ** exponent;

/** blurhash の形か。先頭の文字が表す成分の数と、全体の長さが合うことまで見る (計算し直しはしない) */
export const isBlurhash = (value: string): boolean => {
    const digits = [...value].map((char) => BLURHASH_ALPHABET.indexOf(char));
    if (digits.length === 0 || digits.includes(-1)) {
        return false;
    }
    const { componentsX, componentsY } = componentCountOf(digits[0]);
    return (
        componentsY <= 9 && digits.length === 4 + 2 * componentsX * componentsY
    );
};

/** 平均の色 (DC 成分) の 24 bit の値。blurhash の形でなければ null */
const averageColorValueOf = (blurhash: string): number | null =>
    isBlurhash(blurhash) ? decode83(blurhash.slice(2, 6)) : null;

/**
 * blurhash を width × height の RGBA の画素にする (woltapp/blurhash の decode と同じ計算)。
 * blurhash の形でなければ null
 */
export const decodeBlurhash = (
    blurhash: string,
    width: number,
    height: number,
): Uint8ClampedArray<ArrayBuffer> | null => {
    const average = averageColorValueOf(blurhash);
    const sizeFlag = decode83(blurhash.slice(0, 1));
    const quantisedMaximum = decode83(blurhash.slice(1, 2));
    if (average === null || sizeFlag === null || quantisedMaximum === null) {
        return null;
    }
    const { componentsX, componentsY } = componentCountOf(sizeFlag);
    // AC 成分 (平均からの揺れ) の大きさの上限
    const maximum = (quantisedMaximum + 1) / 166;

    // 成分ごとの線形の色。先頭は平均の色、続きは 2 文字ずつの揺れ
    const colors: [number, number, number][] = [
        [
            srgbToLinear(average >> 16),
            srgbToLinear((average >> 8) & 255),
            srgbToLinear(average & 255),
        ],
    ];
    for (let index = 1; index < componentsX * componentsY; index++) {
        const value = decode83(blurhash.slice(4 + index * 2, 6 + index * 2));
        if (value === null) {
            return null;
        }
        colors.push([
            signPow((Math.floor(value / (19 * 19)) - 9) / 9, 2) * maximum,
            signPow(((Math.floor(value / 19) % 19) - 9) / 9, 2) * maximum,
            signPow(((value % 19) - 9) / 9, 2) * maximum,
        ]);
    }

    const pixels = new Uint8ClampedArray(width * height * 4);
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            let red = 0;
            let green = 0;
            let blue = 0;
            // 各成分の余弦波を重ねて、その画素の色にする
            for (let j = 0; j < componentsY; j++) {
                for (let i = 0; i < componentsX; i++) {
                    const basis =
                        Math.cos((Math.PI * x * i) / width) *
                        Math.cos((Math.PI * y * j) / height);
                    const [r, g, b] = colors[i + j * componentsX];
                    red += r * basis;
                    green += g * basis;
                    blue += b * basis;
                }
            }
            const offset = (x + y * width) * 4;
            pixels[offset] = linearToSrgb(red);
            pixels[offset + 1] = linearToSrgb(green);
            pixels[offset + 2] = linearToSrgb(blue);
            pixels[offset + 3] = 255;
        }
    }
    return pixels;
};

// 下絵の長い辺の画素数。ぼかした絵なので小さく作り、CSS で枠いっぱいに引き伸ばす。
// 1 枚あたり 200 byte ほどに収め、一覧の 1 ページ分 (12 件) を HTML に入れても重くしない
const PLACEHOLDER_LONG_EDGE = 8;

/** 画像と同じ縦横比の、長い辺が PLACEHOLDER_LONG_EDGE の大きさ (どちらも 1 以上) */
const placeholderSizeOf = (
    width: number,
    height: number,
): { width: number; height: number } => {
    const shortEdge = (long: number, short: number) =>
        Math.max(1, Math.round((PLACEHOLDER_LONG_EDGE * short) / long));
    return width >= height
        ? { width: PLACEHOLDER_LONG_EDGE, height: shortEdge(width, height) }
        : { width: shortEdge(height, width), height: PLACEHOLDER_LONG_EDGE };
};

// BMP の 2 つの見出し (BITMAPFILEHEADER 14 byte と BITMAPINFOHEADER 40 byte) の大きさ
const BMP_HEADER_BYTES = 14 + 40;

/**
 * RGBA の画素を、24 bit の BMP にする。
 * PNG と違って圧縮も CRC も要らず、どのブラウザでも img や CSS の背景として読める
 */
const encodeBmp = (
    pixels: Uint8ClampedArray,
    width: number,
    height: number,
): Uint8Array => {
    // 1 行は 4 byte の倍数にそろえる決まり
    const rowBytes = Math.ceil((width * 3) / 4) * 4;
    const bytes = new Uint8Array(BMP_HEADER_BYTES + rowBytes * height);
    const view = new DataView(bytes.buffer);
    // BITMAPFILEHEADER: "BM"・ファイルの大きさ・画素の始まる位置
    bytes.set([0x42, 0x4d], 0);
    view.setUint32(2, bytes.length, true);
    view.setUint32(10, BMP_HEADER_BYTES, true);
    // BITMAPINFOHEADER: 幅・高さ (正の値は下の行から並べる)・1 面・24 bit・無圧縮
    view.setUint32(14, 40, true);
    view.setInt32(18, width, true);
    view.setInt32(22, height, true);
    view.setUint16(26, 1, true);
    view.setUint16(28, 24, true);
    view.setUint32(34, rowBytes * height, true);
    for (let y = 0; y < height; y++) {
        // BMP は下の行から並べるため、上下を入れ替えて書く
        const rowStart = BMP_HEADER_BYTES + (height - 1 - y) * rowBytes;
        for (let x = 0; x < width; x++) {
            const source = (x + y * width) * 4;
            const target = rowStart + x * 3;
            // 色は青・緑・赤の順
            bytes[target] = pixels[source + 2];
            bytes[target + 1] = pixels[source + 1];
            bytes[target + 2] = pixels[source];
        }
    }
    return bytes;
};

/**
 * 画像が届くまで敷く下絵を、blurhash から data URL (小さな BMP) にする。blurhash の形でなければ null。
 * サーバーで作って値として配ることで、最初の HTML からぼかしを出し、ブラウザで計算し直さない
 */
export const blurhashPlaceholderUrl = (
    blurhash: string,
    imageWidth: number,
    imageHeight: number,
): string | null => {
    const { width, height } = placeholderSizeOf(imageWidth, imageHeight);
    const pixels = decodeBlurhash(blurhash, width, height);
    if (!pixels) {
        return null;
    }
    const bytes = encodeBmp(pixels, width, height);
    return `data:image/bmp;base64,${btoa(String.fromCharCode(...bytes))}`;
};

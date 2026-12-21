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
 * blurhash の平均の色を CSS の色にする。blurhash の形でなければ null。
 * 浮動小数の計算をしない (文字から整数を読むだけな) ので、サーバーとブラウザで必ず同じ値になる
 */
export const blurhashAverageColor = (blurhash: string): string | null => {
    const value = averageColorValueOf(blurhash);
    if (value === null) {
        return null;
    }
    const red = value >> 16;
    const green = (value >> 8) & 255;
    const blue = value & 255;
    return `rgb(${red} ${green} ${blue})`;
};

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

import type { CSSProperties } from "react";
import { cx, sva } from "../../../../../../styled-system/css";
import type { PostCrop } from "../../../../../lib/moristagram/post-crop";

const blurhashImageStyle = sva({
    slots: ["root", "image"],
    base: {
        root: {
            overflow: "hidden",
            width: "full",
            // 下絵が無い (blurhash を読めない) ときの地の色
            bg: "colorPalette.surface.emphasized",
            // 下絵は画像と同じ縦横比の小さな BMP。画像と同じく枠を覆うように引き伸ばし、中央で切り抜く
            backgroundSize: "cover",
            backgroundPosition: "center",
            backgroundRepeat: "no-repeat",
        },
        // 画像が届くまでは何も描かれないので、枠の背景の下絵が見える
        image: {
            display: "block",
            width: "full",
            height: "full",
            objectFit: "cover",
        },
    },
    variants: {
        // 切り抜いた範囲を見せるとき。枠の大きさ (cqw / cqh) から、範囲が枠を覆う大きさと位置を決める
        cropped: {
            true: {
                root: {
                    position: "relative",
                    containerType: "size",
                },
                // 大きさと位置は範囲ごとに違うので、style で渡す。下絵は画像と同じ箱に敷き、同じ位置合わせで描く
                image: {
                    position: "absolute",
                    top: "50%",
                    left: "50%",
                    height: "auto",
                    maxWidth: "none",
                    objectFit: "fill",
                    backgroundSize: "100% 100%",
                    backgroundRepeat: "no-repeat",
                },
            },
        },
    },
});

/**
 * 切り抜いた範囲で枠を覆うように、画像全体を置く style。
 * 範囲の中心を枠の中心に合わせ、範囲が枠の幅と高さのどちらにも足りる倍率で広げる (object-fit: cover と同じ考え方)。
 * 枠の比率が範囲と違っても (石積みの最後の 1 枚など)、範囲の内側だけが見える
 */
const croppedImageStyle = (
    crop: PostCrop,
    image: { width: number; height: number },
): CSSProperties => ({
    // 画像の幅 = 元の幅 × max(枠の幅 / 範囲の幅, 枠の高さ / 範囲の高さ)。高さは width と height の属性の比率で決まる
    width: `max(${(100 * image.width) / crop.width}cqw, ${(100 * image.width) / crop.height}cqh)`,
    // 範囲の中心までの距離を、画像自身の大きさに対する割合でずらす
    transform: `translate(${(-100 * (crop.x + crop.width / 2)) / image.width}%, ${(-100 * (crop.y + crop.height / 2)) / image.height}%)`,
});

export interface BlurhashImageProps {
    src: string;
    /** 画像の本来の幅と高さ (px) */
    width: number;
    height: number;
    /** 画像が届くまで敷く下絵の data URL (サーバーで blurhash から作ったもの)。無ければ面の色だけ */
    placeholderUrl: string | null;
    alt: string;
    /** 枠の縦横比 (幅 / 高さ)。省略すると画像と同じ。違うときは中央で切り抜く */
    aspectRatio?: number;
    /** 見せる範囲 (元の画像の px)。あれば、その範囲の中央で枠を覆う。無ければ画像全体 */
    crop?: PostCrop | null;
    className?: string;
}

/**
 * 画像が届くまで blurhash のぼかしを出す画像。
 * 下絵はサーバーで作った data URL を背景に敷くだけなので、最初の HTML からぼかしが見え、ブラウザで計算しない。
 * 切り抜いた投稿では、画像全体を CSS で動かして範囲だけを見せる (配信する画像は切り抜かない)
 */
export const BlurhashImage = ({
    src,
    width,
    height,
    placeholderUrl,
    alt,
    aspectRatio = width / height,
    crop,
    className,
}: BlurhashImageProps) => {
    const style = blurhashImageStyle({ cropped: Boolean(crop) });
    const placeholder = placeholderUrl ? `url("${placeholderUrl}")` : undefined;
    return (
        <div
            className={cx(style.root, className)}
            style={{
                aspectRatio: String(aspectRatio),
                // 切り抜いたときは、下絵を画像の箱に敷いて同じ位置合わせで描く
                backgroundImage: crop ? undefined : placeholder,
            }}
        >
            <img
                className={style.image}
                src={src}
                width={width}
                height={height}
                alt={alt}
                style={
                    crop
                        ? {
                              ...croppedImageStyle(crop, { width, height }),
                              backgroundImage: placeholder,
                          }
                        : undefined
                }
                // 縮小していない画像なので、画面に近づいてから読む。待つあいだは下絵が見えている
                loading="lazy"
                decoding="async"
            />
        </div>
    );
};

import { cx, sva } from "../../../../../../styled-system/css";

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
    className?: string;
}

/**
 * 画像が届くまで blurhash のぼかしを出す画像。
 * 下絵はサーバーで作った data URL を背景に敷くだけなので、最初の HTML からぼかしが見え、ブラウザで計算しない
 */
export const BlurhashImage = ({
    src,
    width,
    height,
    placeholderUrl,
    alt,
    aspectRatio = width / height,
    className,
}: BlurhashImageProps) => {
    const style = blurhashImageStyle();
    return (
        <div
            className={cx(style.root, className)}
            style={{
                aspectRatio: String(aspectRatio),
                backgroundImage: placeholderUrl
                    ? `url("${placeholderUrl}")`
                    : undefined,
            }}
        >
            <img
                className={style.image}
                src={src}
                width={width}
                height={height}
                alt={alt}
                // 縮小していない画像なので、画面に近づいてから読む。待つあいだは下絵が見えている
                loading="lazy"
                decoding="async"
            />
        </div>
    );
};

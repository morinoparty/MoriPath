import { useEffect, useRef } from "react";
import { cx, sva } from "../../../../../../styled-system/css";
import {
    blurhashAverageColor,
    decodeBlurhash,
} from "../../../../../lib/moristagram/blurhash";

// blurhash を描く画素数。ぼかした絵なので、小さく描いて枠いっぱいに引き伸ばす
const PLACEHOLDER_SIZE = 32;

const blurhashImageStyle = sva({
    slots: ["root", "placeholder", "image"],
    base: {
        root: {
            position: "relative",
            overflow: "hidden",
            width: "full",
            // blurhash を読めないときの地の色
            bg: "colorPalette.surface.emphasized",
        },
        placeholder: {
            position: "absolute",
            inset: "0",
            width: "full",
            height: "full",
        },
        // 画像が届くまでは透明なので、下の blurhash が見える
        image: {
            position: "relative",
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
    blurhash: string;
    alt: string;
    /** 枠の縦横比 (幅 / 高さ)。省略すると画像と同じ。違うときは中央で切り抜く */
    aspectRatio?: number;
    className?: string;
}

/**
 * 画像が届くまで blurhash のぼかしを出す画像。
 * サーバーで描く時点では平均の色だけを敷き、ブラウザで canvas にぼかしを描く
 */
export const BlurhashImage = ({
    src,
    width,
    height,
    blurhash,
    alt,
    aspectRatio = width / height,
    className,
}: BlurhashImageProps) => {
    const style = blurhashImageStyle();
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const context = canvasRef.current?.getContext("2d");
        const pixels = decodeBlurhash(
            blurhash,
            PLACEHOLDER_SIZE,
            PLACEHOLDER_SIZE,
        );
        if (!context || !pixels) {
            return;
        }
        context.putImageData(
            new ImageData(pixels, PLACEHOLDER_SIZE, PLACEHOLDER_SIZE),
            0,
            0,
        );
    }, [blurhash]);

    return (
        <div
            className={cx(style.root, className)}
            style={{
                aspectRatio: String(aspectRatio),
                // 平均の色は整数を読むだけなので、サーバーとブラウザで食い違わない
                backgroundColor: blurhashAverageColor(blurhash) ?? undefined,
            }}
        >
            <canvas
                ref={canvasRef}
                className={style.placeholder}
                width={PLACEHOLDER_SIZE}
                height={PLACEHOLDER_SIZE}
                aria-hidden
            />
            <img
                className={style.image}
                src={src}
                width={width}
                height={height}
                alt={alt}
                // 縮小していない画像なので、画面に近づいてから読む
                loading="lazy"
                decoding="async"
            />
        </div>
    );
};

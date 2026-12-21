import { Dialog } from "@ark-ui/react/dialog";
import { Portal } from "@ark-ui/react/portal";
import { Slider } from "@ark-ui/react/slider";
import { Button } from "@morinoparty/chlorophyll-react/components";
import { ZoomIn, ZoomOut } from "lucide-react";
import {
    type KeyboardEvent,
    type PointerEvent,
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
} from "react";
import { sva } from "../../../../../../../styled-system/css";
import { SubPageBar } from "../../../../../../components/sub-page-bar";
import {
    clampCropView,
    CROP_PRESETS,
    type CropPresetId,
    cropPresetOf,
    cropRectOf,
    cropSizeOf,
    type CropView,
    type ImageSize,
    initialCropView,
    isCropPresetAvailable,
    isWholeImage,
    maxCropZoomOf,
    type PostCrop,
} from "../../../../../../lib/moristagram/post-crop";

const cropEditorStyle = sva({
    slots: [
        "positioner",
        "content",
        "bar",
        "canvas",
        "image",
        "frame",
        "thirds",
        "controls",
        "presets",
        "legend",
        "chip",
        "zoom",
        "zoomIcon",
        "slider",
        "control",
        "track",
        "range",
        "thumb",
        "spacer",
        "actions",
        "apply",
    ],
    base: {
        // PC でも画面幅いっぱいに広げず、本文と同じ幅で中央に寄せる。外側は暗くする
        positioner: {
            position: "fixed",
            inset: "0",
            zIndex: "modal",
            display: "flex",
            justifyContent: "center",
            bg: "colorPalette.fg/32",
        },
        // 画面全体を覆う切り抜きの画面。上から見出し・写真・比率と倍率・ボタンの順に並べる
        content: {
            display: "flex",
            flexDirection: "column",
            gap: "4",
            width: "full",
            maxWidth: "md",
            height: "100dvh",
            paddingTop: "4",
            // ホームインジケーターのある端末では、その分だけ下を空ける
            paddingBottom:
                "max(token(spacing.10), env(safe-area-inset-bottom))",
            bg: "colorPalette.bg",
            outline: "none",
        },
        bar: {
            paddingX: "6",
        },
        // 写真を動かす面。指でのスクロールや拡大をブラウザに任せず、写真の移動と拡大に使う
        canvas: {
            position: "relative",
            flex: "1",
            minHeight: "0",
            overflow: "hidden",
            touchAction: "none",
            userSelect: "none",
            cursor: "grab",
            _active: { cursor: "grabbing" },
            _focusVisible: {
                outlineStyle: "solid",
                outlineWidth: "2px",
                outlineColor: "colorPalette.focus.ring",
                outlineOffset: "-2px",
            },
        },
        // 写真全体を左上に置き、transform で大きさと位置を決める
        image: {
            position: "absolute",
            top: "0",
            left: "0",
            maxWidth: "none",
            transformOrigin: "0 0",
            pointerEvents: "none",
            backgroundSize: "100% 100%",
            backgroundRepeat: "no-repeat",
        },
        // 切り抜く範囲の枠。外側は地の色で塗りつぶし、範囲の中だけを見せる
        frame: {
            position: "absolute",
            borderWidth: "2px",
            borderStyle: "solid",
            borderColor: "bg.panel",
            boxShadow: "0 0 0 100vmax {colors.colorPalette.bg}",
            pointerEvents: "none",
        },
        // 範囲を縦横 3 つに分ける線
        thirds: {
            position: "absolute",
            bg: "bg.panel",
        },
        controls: {
            display: "flex",
            flexDirection: "column",
            gap: "5",
            paddingX: "6",
        },
        presets: {
            display: "flex",
            gap: "2",
            minWidth: "0",
            margin: "0",
            padding: "0",
            border: "none",
        },
        legend: {
            srOnly: true,
        },
        // お店の絞り込みと同じ形のチップ。選べない比率は薄くして押させない
        chip: {
            display: "inline-flex",
            flex: "1",
            alignItems: "center",
            justifyContent: "center",
            minWidth: "0",
            height: "34px",
            paddingX: "3.5",
            borderRadius: "full",
            border: "none",
            bg: "colorPalette.surface",
            color: "colorPalette.fg.muted",
            fontSize: "13px",
            fontWeight: "medium",
            lineHeight: "1.4",
            whiteSpace: "nowrap",
            cursor: "pointer",
            transition: "background 0.15s",
            _hover: { bg: "colorPalette.surface.hover" },
            _focusVisible: {
                outlineStyle: "solid",
                outlineWidth: "2px",
                outlineColor: "colorPalette.focus.ring",
                outlineOffset: "2px",
            },
            _pressed: {
                bg: "colorPalette.solid",
                color: "colorPalette.contrast",
                fontWeight: "bold",
                _hover: { bg: "colorPalette.solid" },
            },
            _disabled: {
                opacity: "0.4",
                cursor: "not-allowed",
                _hover: { bg: "colorPalette.surface" },
            },
        },
        zoom: {
            display: "flex",
            alignItems: "center",
            gap: "3",
            color: "colorPalette.fg.muted",
            // 拡大できない (元の画像が小さい) ときは、目盛りごと薄くする
            "&[data-disabled]": { opacity: "0.4" },
        },
        zoomIcon: {
            flexShrink: "0",
            width: "5",
            height: "5",
        },
        slider: {
            flex: "1",
            minWidth: "0",
        },
        control: {
            position: "relative",
            display: "flex",
            alignItems: "center",
            height: "5",
        },
        // 拡大していない側は、塗った側より薄い同じ色で見せる
        track: {
            flex: "1",
            height: "4px",
            borderRadius: "full",
            overflow: "hidden",
            bg: "colorPalette.border.emphasized/45",
        },
        range: {
            height: "full",
            bg: "colorPalette.solid",
        },
        thumb: {
            width: "5",
            height: "5",
            borderRadius: "full",
            borderWidth: "1px",
            borderStyle: "solid",
            borderColor: "colorPalette.border.emphasized",
            bg: "bg.panel",
            boxShadow: "0 1px 4px rgba(0, 0, 0, 0.15)",
            cursor: "grab",
            _focusVisible: {
                outlineStyle: "solid",
                outlineWidth: "2px",
                outlineColor: "colorPalette.focus.ring",
                outlineOffset: "2px",
            },
            _disabled: { cursor: "default" },
        },
        // 背の高い画面では写真の面を広げ、低い画面ではここから縮める
        spacer: {
            flex: "0 1 64px",
            minHeight: "0",
        },
        actions: {
            display: "flex",
            gap: "3",
            paddingX: "6",
        },
        apply: {
            flex: "1",
        },
    },
});

// 写真の面の端から範囲の枠までの、最小の余白 (px)。左右は本文と同じ 24px にそろえる
const FRAME_INSET_X = 24;
const FRAME_INSET_Y = 16;
// 矢印キー 1 回で写真を動かす量 (画面の px)
const KEY_PAN_PX = 16;
// +/- キー 1 回で拡大・縮小する割合
const KEY_ZOOM_FACTOR = 1.1;
// ホイールの 1 単位あたりの拡大の強さ
const WHEEL_ZOOM_SPEED = 1 / 300;

interface Size {
    width: number;
    height: number;
}

interface Point {
    x: number;
    y: number;
}

/** 写真の面の大きさに合わせた、範囲の枠の大きさ。比率を保ったまま、余白の内側に収まるいちばん大きな枠にする */
const frameSizeOf = (canvas: Size, presetId: CropPresetId): Size => {
    const preset = cropPresetOf(presetId);
    const ratio = preset.width / preset.height;
    const maxWidth = Math.max(0, canvas.width - FRAME_INSET_X * 2);
    const maxHeight = Math.max(0, canvas.height - FRAME_INSET_Y * 2);
    const width = Math.min(maxWidth, maxHeight * ratio);
    return { width, height: width / ratio };
};

/** 画面の 1 px が元の画像の何 px か。枠の幅に範囲の幅が収まる倍率の逆数 */
const sourcePxPerScreenPx = (
    view: CropView,
    image: ImageSize,
    canvas: Size,
): number => {
    const frame = frameSizeOf(canvas, view.presetId);
    return frame.width > 0 ? cropSizeOf(view, image).width / frame.width : 0;
};

/** 写真を画面上で動かし、拡大する。動かした量は画面の px、拡大は今の倍率に掛ける割合 */
const movedView = (
    view: CropView,
    image: ImageSize,
    canvas: Size,
    move: { dx: number; dy: number; zoomBy?: number },
): CropView => {
    const perPx = sourcePxPerScreenPx(view, image, canvas);
    return clampCropView(
        {
            ...view,
            zoom: view.zoom * (move.zoomBy ?? 1),
            // 写真を右へ動かすと、範囲は写真の左へ寄る
            centerX: view.centerX - move.dx * perPx,
            centerY: view.centerY - move.dy * perPx,
        },
        image,
    );
};

const distanceOf = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const middleOf = (a: Point, b: Point): Point => ({
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
});

export interface CropEditorImage {
    src: string;
    /** 元の画像の幅と高さ (px) */
    width: number;
    height: number;
    placeholderUrl: string | null;
}

export interface CropEditorProps {
    open: boolean;
    image: CropEditorImage;
    /** 今の範囲。切り抜いていなければ null */
    crop: PostCrop | null;
    /** 「完了」か「元に戻す」を押したとき。画像全体にするときは null */
    onApply: (crop: PostCrop | null) => void;
    /** 戻るボタンや Esc で、変えた内容を捨てて閉じるとき */
    onClose: () => void;
}

/**
 * 投稿する写真の切り抜き画面 (設計 7.7)。画面全体を覆い、写真を動かす・拡大して範囲を決める。
 * 写真はドラッグで動かし、ピンチ・スライダー・ホイールで拡大する。範囲の短い辺は元の画像で 720px より小さくできない
 */
export const CropEditor = ({
    open,
    image,
    crop,
    onApply,
    onClose,
}: CropEditorProps) => {
    const style = cropEditorStyle();
    return (
        <Dialog.Root
            open={open}
            onOpenChange={(details) => {
                if (!details.open) {
                    onClose();
                }
            }}
            // 開くたびに今の範囲から始めるため、閉じたら中身を捨てる
            lazyMount
            unmountOnExit
        >
            <Portal>
                <Dialog.Positioner className={style.positioner}>
                    <Dialog.Content
                        className={style.content}
                        aria-label="写真を切り抜く"
                    >
                        <CropEditorBody
                            image={image}
                            crop={crop}
                            onApply={onApply}
                            onClose={onClose}
                        />
                    </Dialog.Content>
                </Dialog.Positioner>
            </Portal>
        </Dialog.Root>
    );
};

const CropEditorBody = ({
    image,
    crop,
    onApply,
    onClose,
}: Omit<CropEditorProps, "open">) => {
    const style = cropEditorStyle();
    const imageSize = { width: image.width, height: image.height };
    const [view, setView] = useState(() => initialCropView(imageSize, crop));
    const canvasRef = useRef<HTMLDivElement>(null);
    const [canvas, setCanvas] = useState<Size>({ width: 0, height: 0 });
    // 画面に触れている指 (またはマウス) の位置
    const pointers = useRef(new Map<number, Point>());

    // 写真の面の大きさを測り、画面の回転や大きさの変化に合わせて枠を描き直す
    useLayoutEffect(() => {
        const element = canvasRef.current;
        if (!element) {
            return;
        }
        const measure = () =>
            setCanvas({
                width: element.clientWidth,
                height: element.clientHeight,
            });
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    // ホイールで拡大する。ページのスクロールを止めるため、passive にせず自分で登録する
    useEffect(() => {
        const element = canvasRef.current;
        if (!element) {
            return;
        }
        const handleWheel = (event: WheelEvent) => {
            event.preventDefault();
            setView((current) =>
                movedView(current, imageSize, canvas, {
                    dx: 0,
                    dy: 0,
                    zoomBy: Math.exp(-event.deltaY * WHEEL_ZOOM_SPEED),
                }),
            );
        };
        element.addEventListener("wheel", handleWheel, { passive: false });
        return () => element.removeEventListener("wheel", handleWheel);
    });

    const move = (change: { dx: number; dy: number; zoomBy?: number }) =>
        setView((current) => movedView(current, imageSize, canvas, change));

    const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        pointers.current.set(event.pointerId, {
            x: event.clientX,
            y: event.clientY,
        });
    };

    const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
        const previous = pointers.current.get(event.pointerId);
        if (!previous) {
            return;
        }
        const next = { x: event.clientX, y: event.clientY };
        // 2 本目の指があれば、2 本の指の間の距離で拡大し、真ん中の動きで写真を動かす
        const other = [...pointers.current.entries()].find(
            ([id]) => id !== event.pointerId,
        )?.[1];
        pointers.current.set(event.pointerId, next);
        if (other) {
            const before = middleOf(previous, other);
            const after = middleOf(next, other);
            const distance = distanceOf(previous, other);
            move({
                dx: after.x - before.x,
                dy: after.y - before.y,
                zoomBy: distance > 0 ? distanceOf(next, other) / distance : 1,
            });
            return;
        }
        move({ dx: next.x - previous.x, dy: next.y - previous.y });
    };

    const handlePointerEnd = (event: PointerEvent<HTMLDivElement>) => {
        pointers.current.delete(event.pointerId);
    };

    // キーボードでも、矢印キーで写真を動かし、+ と - で拡大できるようにする
    const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        const changes: Record<string, Parameters<typeof move>[0]> = {
            ArrowLeft: { dx: -KEY_PAN_PX, dy: 0 },
            ArrowRight: { dx: KEY_PAN_PX, dy: 0 },
            ArrowUp: { dx: 0, dy: -KEY_PAN_PX },
            ArrowDown: { dx: 0, dy: KEY_PAN_PX },
            "+": { dx: 0, dy: 0, zoomBy: KEY_ZOOM_FACTOR },
            "=": { dx: 0, dy: 0, zoomBy: KEY_ZOOM_FACTOR },
            "-": { dx: 0, dy: 0, zoomBy: 1 / KEY_ZOOM_FACTOR },
        };
        const change = changes[event.key];
        if (change) {
            event.preventDefault();
            move(change);
        }
    };

    const preset = cropPresetOf(view.presetId);
    const maxZoom = Math.max(1, maxCropZoomOf(preset, imageSize));
    const frame = frameSizeOf(canvas, view.presetId);
    const frameLeft = (canvas.width - frame.width) / 2;
    const frameTop = (canvas.height - frame.height) / 2;
    // 画面の px あたりの元の画像の px の逆数で、写真を縮めて描く
    const perPx = sourcePxPerScreenPx(view, imageSize, canvas);
    const scale = perPx > 0 ? 1 / perPx : 0;
    // 範囲の中心を枠の中心に合わせる
    const imageLeft = frameLeft + frame.width / 2 - view.centerX * scale;
    const imageTop = frameTop + frame.height / 2 - view.centerY * scale;

    const apply = () => {
        const rect = cropRectOf(view, imageSize);
        onApply(isWholeImage(rect, imageSize) ? null : rect);
    };

    return (
        <>
            <div className={style.bar}>
                <SubPageBar title="切り抜く" onBack={onClose} />
            </div>
            {/* 写真を動かす面。指・マウス・キーボードのどれでも操作できる。
                合う役割 (role) が無いため、操作の仕方を名前で伝える */}
            {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- 写真を動かす独自の操作面 */}
            <div
                ref={canvasRef}
                className={style.canvas}
                role="application"
                aria-roledescription="切り抜く範囲"
                aria-label="写真をドラッグか矢印キーで動かし、ピンチか + と - で拡大する"
                // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- 矢印キーで写真を動かすためにフォーカスを受ける
                tabIndex={0}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerEnd}
                onPointerCancel={handlePointerEnd}
                onKeyDown={handleKeyDown}
            >
                {scale > 0 && (
                    <>
                        <img
                            className={style.image}
                            src={image.src}
                            width={image.width}
                            height={image.height}
                            alt=""
                            draggable={false}
                            style={{
                                transform: `translate(${imageLeft}px, ${imageTop}px) scale(${scale})`,
                                backgroundImage: image.placeholderUrl
                                    ? `url("${image.placeholderUrl}")`
                                    : undefined,
                            }}
                        />
                        <div
                            className={style.frame}
                            style={{
                                left: frameLeft,
                                top: frameTop,
                                width: frame.width,
                                height: frame.height,
                            }}
                        >
                            {[1, 2].map((part) => (
                                <span
                                    key={`v${part}`}
                                    className={style.thirds}
                                    style={{
                                        left: `${(100 * part) / 3}%`,
                                        top: 0,
                                        width: 1,
                                        height: "100%",
                                    }}
                                />
                            ))}
                            {[1, 2].map((part) => (
                                <span
                                    key={`h${part}`}
                                    className={style.thirds}
                                    style={{
                                        top: `${(100 * part) / 3}%`,
                                        left: 0,
                                        height: 1,
                                        width: "100%",
                                    }}
                                />
                            ))}
                        </div>
                    </>
                )}
            </div>
            <div className={style.controls}>
                <fieldset className={style.presets}>
                    <legend className={style.legend}>比率</legend>
                    {CROP_PRESETS.map((option) => (
                        <button
                            key={option.id}
                            type="button"
                            className={style.chip}
                            aria-pressed={option.id === view.presetId}
                            // 短い辺が 720px に届かない比率は選べない
                            disabled={!isCropPresetAvailable(option, imageSize)}
                            onClick={() =>
                                setView((current) =>
                                    clampCropView(
                                        {
                                            ...current,
                                            presetId: option.id,
                                            zoom: 1,
                                        },
                                        imageSize,
                                    ),
                                )
                            }
                        >
                            {option.id}
                        </button>
                    ))}
                </fieldset>
                <div
                    className={style.zoom}
                    data-disabled={maxZoom <= 1 ? "" : undefined}
                >
                    <ZoomOut className={style.zoomIcon} aria-hidden />
                    <Slider.Root
                        className={style.slider}
                        min={1}
                        max={maxZoom}
                        step={0.01}
                        value={[view.zoom]}
                        disabled={maxZoom <= 1}
                        thumbAlignment="contain"
                        thumbSize={{ width: 20, height: 20 }}
                        aria-label={["拡大"]}
                        getAriaValueText={({ value }) =>
                            `${Math.round(value * 100)}%`
                        }
                        onValueChange={({ value: [zoom] }) =>
                            setView((current) =>
                                clampCropView({ ...current, zoom }, imageSize),
                            )
                        }
                    >
                        <Slider.Control className={style.control}>
                            <Slider.Track className={style.track}>
                                <Slider.Range className={style.range} />
                            </Slider.Track>
                            <Slider.Thumb index={0} className={style.thumb}>
                                <Slider.HiddenInput />
                            </Slider.Thumb>
                        </Slider.Control>
                    </Slider.Root>
                    <ZoomIn className={style.zoomIcon} aria-hidden />
                </div>
            </div>
            <div className={style.spacer} />
            <div className={style.actions}>
                {/* 切り抜きをやめ、画像全体に戻して閉じる */}
                <Button intent="secondary" onClick={() => onApply(null)}>
                    元に戻す
                </Button>
                <Button
                    className={style.apply}
                    intent="primary"
                    onClick={apply}
                >
                    完了
                </Button>
            </div>
        </>
    );
};

import {
    SkinViewer,
    useMinecraftConfig,
} from "@morinoparty/chlorophyll-react/components";
import { CatchBoundary } from "@tanstack/react-router";
import { MapPin } from "lucide-react";
import { sva } from "../../../../../../styled-system/css";
import { TOWN_ASSETS_ORIGIN } from "../../../map/transit/-functions/town-stations";
import { usePrefersReducedMotion } from "../../../my-page/-functions/use-prefers-reduced-motion";
import {
    RECEPTIONIST_SKIN_URL,
    receptionistLine,
    resolveReceptionistPose,
    toReceptionistScene,
} from "../../-functions/receptionist-scene";
import type { QuestBoard } from "../../-types/quest";

// 背景に敷くサーバーのスクリーンショット (moripa-assets)。木組みの家が並ぶ、きつねめの街並みを使う
const WORLD_IMAGE_URL = `${TOWN_ASSETS_ORIGIN}/city/kitsuneme/kitsuneme.webp`;

// ポートレートの高さ (ステータスバー分の safe-area を除く)。マイページと同じく画面の幅いっぱいに敷く
const HERO_BASE_HEIGHT = 420;

// 3D スキンの canvas の大きさ。横幅は手を振る・両腕を上げる腕が切れない広さにする。
// 高さはポートレートより大きく取り、脚はポートレートの下端で切って腰から上を大きく見せる
const SKIN_WIDTH = 400;
const SKIN_HEIGHT = 578;
// canvas の上端 (ポートレートの上端から、safe-area を除く)
const SKIN_TOP = 50;
// カメラの寄り具合。上げた腕が頭の上で切れず、腰から上がポートレートに大きく収まる値にする
const SKIN_ZOOM = 0.78;

// 写真の下端を下の地につなぐ帯の高さ
const FADE_HEIGHT = 184;

const receptionistGuideStyle = sva({
    slots: [
        "root",
        "hero",
        "world",
        "wash",
        "skin",
        "skinCanvas",
        "fadeBlur",
        "fadeTint",
        "content",
        "name",
        "badges",
        "badge",
        "badgeIcon",
        "guide",
        "message",
        "steps",
        "step",
        "stepNumber",
    ],
    base: {
        root: {
            display: "flex",
            flexDirection: "column",
        },
        hero: {
            // ステータスバーの下まで全面に敷く
            position: "relative",
            height: `calc(${HERO_BASE_HEIGHT}px + env(safe-area-inset-top))`,
            overflow: "hidden",
        },
        world: {
            // ぼかしで端が透けないよう、左右と下に 20px はみ出させてから切り取る
            position: "absolute",
            left: "-20px",
            bottom: "-20px",
            width: "calc(100% + 40px)",
            // リセットの max-width: 100% で右端が 20px 欠けるため外す
            maxWidth: "none",
            // 写真の上は空が広いため、縦に大きく広げて下端にそろえ、家並みを受付嬢の後ろに持ち上げる
            height: "calc(150% + 40px)",
            objectFit: "cover",
            objectPosition: "54% 100%",
            // 夕方の写真で暗いため明るくする。木の色が残るよう、彩度は落とさない
            filter: "blur(4px) brightness(1.3)",
        },
        wash: {
            // 背景を地の色でごく薄く覆い、手前の受付嬢を浮かせる。
            // 濃くすると木の茶色が地の色と混ざって灰色になるため、薄めにする
            position: "absolute",
            inset: "0",
            bg: "color-mix(in srgb, {colors.colorPalette.bg} 20%, transparent)",
        },
        skin: {
            position: "absolute",
            top: `calc(${SKIN_TOP}px + env(safe-area-inset-top))`,
            left: `calc(50% - ${SKIN_WIDTH / 2}px)`,
            width: `${SKIN_WIDTH}px`,
            height: `${SKIN_HEIGHT}px`,
        },
        skinCanvas: {
            // 背景の面を消して、ぼかした背景の上に受付嬢だけを出す
            bg: "transparent",
            borderRadius: "0",
            // OrbitControls が inline で touch-action: none を付けるため、縦スクロールを取り戻す
            touchAction: "pan-y !important",
        },
        fadeBlur: {
            // 下端を、下に行くほど強くぼかす。上の 30% はぼかさず、受付嬢の顔と胴体をくっきり残す
            position: "absolute",
            left: "0",
            right: "0",
            bottom: "0",
            height: `${FADE_HEIGHT}px`,
            backdropFilter: "blur(6px)",
            maskImage:
                "linear-gradient(to bottom, transparent 30%, black 100%)",
        },
        fadeTint: {
            // 同じ範囲を、下に行くほど濃い地の色 (bg.secondary) で覆い、下の本文の地につなげる。
            // 地の色が濃いので、途中は薄めにして写真を残す
            position: "absolute",
            left: "0",
            right: "0",
            bottom: "0",
            height: `${FADE_HEIGHT}px`,
            bg: "linear-gradient(180deg, color-mix(in srgb, {colors.colorPalette.bg.secondary} 0%, transparent) 0%, color-mix(in srgb, {colors.colorPalette.bg.secondary} 20%, transparent) 45%, color-mix(in srgb, {colors.colorPalette.bg.secondary} 65%, transparent) 80%, {colors.colorPalette.bg.secondary} 100%)",
        },
        content: {
            // 名前と場所のピルを下端に寄せる
            position: "absolute",
            left: "0",
            right: "0",
            bottom: "0",
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-start",
            gap: "3",
            paddingX: "6",
            paddingBottom: "4",
        },
        name: {
            fontSize: "40px",
            fontWeight: "bold",
            lineHeight: "1.05",
            color: "colorPalette.fg.secondary",
        },
        badges: {
            display: "flex",
            flexWrap: "wrap",
            gap: "6px",
        },
        // マイページのオンライン状況のピルと同じ形。濃い地の上でも読めるよう、地の色の面に載せる
        badge: {
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            paddingX: "10px",
            paddingY: "1",
            borderRadius: "full",
            bg: "colorPalette.bg",
            color: "colorPalette.fg",
            fontSize: "12px",
            fontWeight: "medium",
            lineHeight: "1.5",
        },
        badgeIcon: {
            width: "3.5",
            height: "3.5",
        },
        guide: {
            // せりふと手順。ポートレートの下、濃い地の上に白抜きで出す
            display: "flex",
            flexDirection: "column",
            gap: "3",
            paddingX: "6",
            paddingTop: "3",
        },
        message: {
            fontSize: "18px",
            fontWeight: "bold",
            lineHeight: "1.6",
            color: "colorPalette.fg.secondary",
        },
        // ゲーム内でたどる順に、番号を付けて 1 行ずつ並べる
        steps: {
            display: "flex",
            flexDirection: "column",
            gap: "2.5",
            listStyle: "none",
        },
        step: {
            display: "flex",
            alignItems: "center",
            gap: "3",
            fontSize: "16px",
            fontWeight: "bold",
            lineHeight: "1.5",
            color: "colorPalette.fg.secondary",
        },
        stepNumber: {
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: "0",
            width: "26px",
            height: "26px",
            borderRadius: "full",
            bg: "colorPalette.solid",
            color: "colorPalette.contrast",
            fontSize: "13px",
            fontWeight: "bold",
            fontVariantNumeric: "tabular-nums",
        },
    },
});

export interface ReceptionistGuideProps {
    /** その日のクエストの状況 */
    board: QuestBoard;
}

/**
 * ゲーム内の受付嬢が、クエストの状況に合わせて次にすることを案内する。
 * マイページと同じく画面の幅いっぱいのポートレートに受付嬢を出し、その下にせりふと手順を並べる。
 * 受注・報告はゲーム内の受付嬢だけで行うため、Web では行き先と手順を伝える
 */
export const ReceptionistGuide = ({ board }: ReceptionistGuideProps) => {
    const style = receptionistGuideStyle();
    const scene = toReceptionistScene(board);
    const line = receptionistLine(scene, board);
    // アイテムのモデル・テクスチャを解決できないと SkinViewer が例外を投げるため、そのときは持たせない
    const minecraftConfig = useMinecraftConfig();
    const canHoldItem = Boolean(
        minecraftConfig.resolveModel && minecraftConfig.resolveTexture,
    );
    const reducedMotion = usePrefersReducedMotion();
    const pose = resolveReceptionistPose(scene, { reducedMotion, canHoldItem });

    return (
        <section className={style.root} aria-label="受付嬢からの案内">
            <div className={style.hero}>
                <img
                    src={WORLD_IMAGE_URL}
                    alt=""
                    className={style.world}
                    decoding="async"
                />
                <div className={style.wash} />
                <div className={style.skin}>
                    {/* WebGL を作れない環境では effect 内で例外になるため、背景とせりふだけを出す */}
                    <CatchBoundary
                        getResetKey={() => RECEPTIONIST_SKIN_URL}
                        errorComponent={() => null}
                    >
                        {/* 15 秒おきの取り直しで作り直さないよう、場面で key を変えずに props だけ差し替える */}
                        <SkinViewer
                            skinUrl={RECEPTIONIST_SKIN_URL}
                            width={SKIN_WIDTH}
                            height={SKIN_HEIGHT}
                            // スクロールの邪魔をしないよう、回転も操作もしない
                            autoRotate={false}
                            interactive={false}
                            yaw={pose.yaw}
                            pitch={pose.pitch}
                            zoom={SKIN_ZOOM}
                            animation={pose.animation}
                            pose={pose.joints}
                            rightHandItem={pose.rightHandItem}
                            className={style.skinCanvas}
                            aria-hidden
                        />
                    </CatchBoundary>
                </div>
                <div className={style.fadeBlur} />
                <div className={style.fadeTint} />
                <div className={style.content}>
                    <p className={style.name}>受付嬢</p>
                    <div className={style.badges}>
                        {/* 受付嬢がいる場所 */}
                        <span className={style.badge}>
                            <MapPin className={style.badgeIcon} aria-hidden />
                            資源サーバーの受付
                        </span>
                    </div>
                </div>
            </div>
            <div className={style.guide}>
                <p className={style.message}>{line.message}</p>
                {line.steps.length > 0 && (
                    <ol className={style.steps}>
                        {line.steps.map((step, index) => (
                            <li key={step} className={style.step}>
                                <span className={style.stepNumber} aria-hidden>
                                    {index + 1}
                                </span>
                                {step}
                            </li>
                        ))}
                    </ol>
                )}
            </div>
        </section>
    );
};

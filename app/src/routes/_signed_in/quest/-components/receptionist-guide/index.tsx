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

// ヒーローの高さ。受付嬢は腰から上を見せ、下端の帯にせりふを重ねる
const HERO_HEIGHT = 340;

// 3D スキンの canvas の大きさ。横幅は手を振る・両腕を上げる腕が切れない広さにする。
// 高さはヒーローより大きく取り、脚はヒーローの下端で切って腰から上を大きく見せる
const SKIN_WIDTH = 360;
const SKIN_HEIGHT = 520;
// canvas の上端 (ヒーローの上端から)
const SKIN_TOP = -25;
// カメラの寄り具合。上げた腕が頭の上で切れず、腰から上がヒーローに大きく収まる値にする
const SKIN_ZOOM = 0.78;

const receptionistGuideStyle = sva({
    slots: [
        "root",
        "hero",
        "world",
        "wash",
        "skin",
        "skinCanvas",
        "bandBlur",
        "bandTint",
        "content",
        "badges",
        "badge",
        "badgeIcon",
        "message",
        "steps",
        "step",
        "stepNumber",
    ],
    base: {
        root: {
            display: "flex",
            flexDirection: "column",
            gap: "3",
        },
        hero: {
            position: "relative",
            height: `${HERO_HEIGHT}px`,
            overflow: "hidden",
            borderRadius: "panel",
            bg: "colorPalette.surface",
        },
        world: {
            // ぼかしで端が透けないよう、左右と下に 20px はみ出させてから切り取る
            position: "absolute",
            left: "-20px",
            bottom: "-20px",
            width: "calc(100% + 40px)",
            // 写真の上は空が広いため、縦に少し広げて下へずらし、花の飾られた家並みを受付嬢の後ろに持ち上げる
            height: "calc(130% + 40px)",
            objectFit: "cover",
            objectPosition: "45% 80%",
            // 夕方の写真で暗いため明るくする。木の色が残るよう、彩度は落とさない
            filter: "blur(4px) brightness(1.4)",
        },
        wash: {
            // 背景を地の色で薄く覆い、手前の受付嬢とせりふを読みやすくする。
            // 濃くすると木の茶色が地の色と混ざって灰色になるため、薄めにする
            position: "absolute",
            inset: "0",
            bg: "color-mix(in srgb, {colors.colorPalette.bg} 30%, transparent)",
        },
        skin: {
            position: "absolute",
            top: `${SKIN_TOP}px`,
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
        bandBlur: {
            // 下端を、下に行くほど強くぼかす (マスクで上端のぼかしを消す)
            position: "absolute",
            left: "0",
            right: "0",
            bottom: "0",
            height: "180px",
            backdropFilter: "blur(14px)",
            maskImage: "linear-gradient(to bottom, transparent 0%, black 35%)",
        },
        bandTint: {
            // 同じ範囲を、下に行くほど濃い面の色で覆い、せりふを読みやすくする
            position: "absolute",
            left: "0",
            right: "0",
            bottom: "0",
            height: "180px",
            bg: "linear-gradient(180deg, color-mix(in srgb, {colors.colorPalette.surface} 0%, transparent) 0%, color-mix(in srgb, {colors.colorPalette.surface} 70%, transparent) 35%, {colors.colorPalette.surface} 75%)",
        },
        content: {
            // 名前のピルとせりふを下端に寄せる
            position: "absolute",
            left: "0",
            right: "0",
            bottom: "0",
            display: "flex",
            flexDirection: "column",
            gap: "2",
            paddingX: "5",
            paddingBottom: "5",
        },
        badges: {
            display: "flex",
            flexWrap: "wrap",
            gap: "6px",
        },
        // マイページのオンライン状況のピルと同じ形
        badge: {
            display: "inline-flex",
            alignItems: "center",
            gap: "1",
            paddingX: "10px",
            paddingY: "1",
            borderRadius: "full",
            bg: "colorPalette.bg.subtle",
            color: "colorPalette.fg",
            textStyle: "sm",
            fontWeight: "bold",
        },
        badgeIcon: {
            width: "3.5",
            height: "3.5",
        },
        message: {
            textStyle: "lg",
            fontWeight: "bold",
            lineHeight: "1.5",
            color: "colorPalette.fg",
        },
        // ゲーム内でたどる順に、番号を付けて並べる
        steps: {
            display: "flex",
            flexDirection: "column",
            gap: "1",
            padding: "2",
            listStyle: "none",
            bg: "colorPalette.surface",
            borderRadius: "panel",
            counterReset: "step",
        },
        step: {
            display: "flex",
            alignItems: "center",
            gap: "3",
            paddingX: "2",
            paddingY: "2",
            textStyle: "md",
            fontWeight: "bold",
            color: "colorPalette.fg",
        },
        stepNumber: {
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: "0",
            width: "7",
            height: "7",
            borderRadius: "full",
            bg: "colorPalette.solid",
            color: "colorPalette.contrast",
            textStyle: "sm",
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
 * ゲーム内の受付嬢が、クエストの状況に合わせて次にすることを案内するヒーロー。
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
                <div className={style.bandBlur} />
                <div className={style.bandTint} />
                <div className={style.content}>
                    <div className={style.badges}>
                        <span className={style.badge}>受付嬢</span>
                        {/* 受付嬢がいる場所 */}
                        <span className={style.badge}>
                            <MapPin className={style.badgeIcon} aria-hidden />
                            資源サーバー
                        </span>
                    </div>
                    <p className={style.message}>{line.message}</p>
                </div>
            </div>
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
        </section>
    );
};

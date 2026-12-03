import {
    SkinViewer,
    useMinecraftConfig,
} from "@morinoparty/chlorophyll-react/components";
import { CatchBoundary } from "@tanstack/react-router";
import { sva } from "../../../../../../styled-system/css";
import { usePrefersReducedMotion } from "../../../my-page/-functions/use-prefers-reduced-motion";
import {
    RECEPTIONIST_SKIN_URL,
    receptionistLine,
    resolveReceptionistPose,
    toReceptionistScene,
} from "../../-functions/receptionist-scene";
import type { QuestBoard } from "../../-types/quest";

const receptionistGuideStyle = sva({
    slots: ["root", "skin", "viewer", "body", "name", "message", "steps"],
    base: {
        // ページの地より一段明るい面。枠線と影は付けない
        root: {
            display: "flex",
            alignItems: "center",
            gap: "2",
            paddingY: "3",
            paddingLeft: "2",
            paddingRight: "4",
            bg: "colorPalette.surface",
            borderRadius: "panel",
        },
        // スキンが描けないときも、せりふの位置がずれないよう幅を取っておく
        skin: {
            flexShrink: "0",
            display: "flex",
            justifyContent: "center",
        },
        viewer: {
            // カードの面をそのまま見せるため、SkinViewer 既定の背景を消す
            bg: "transparent",
            // OrbitControls が inline で touch-action: none を付けるため、縦スクロールを取り戻す
            touchAction: "pan-y !important",
        },
        body: {
            display: "flex",
            flexDirection: "column",
            gap: "2",
            minWidth: "0",
            flex: "1",
        },
        name: {
            textStyle: "xs",
            fontWeight: "bold",
            color: "colorPalette.fg.muted",
        },
        message: {
            textStyle: "sm",
            fontWeight: "bold",
            lineHeight: "1.6",
            color: "colorPalette.fg",
        },
        // 手順は番号付きで、ゲーム内でたどる順に並べる
        steps: {
            display: "flex",
            flexDirection: "column",
            gap: "1",
            paddingLeft: "5",
            listStyle: "decimal",
            textStyle: "sm",
            color: "colorPalette.fg.muted",
        },
    },
});

// カードを縦に伸ばしすぎず、全身が収まるキャンバスの大きさ
const SKIN_WIDTH = 96;
const SKIN_HEIGHT = 176;

export interface ReceptionistGuideProps {
    /** その日のクエストの状況 */
    board: QuestBoard;
}

/**
 * ゲーム内の受付嬢が、クエストの状況に合わせて次にすることを案内するカード。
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
            <div
                className={style.skin}
                style={{ width: SKIN_WIDTH, minHeight: SKIN_HEIGHT }}
            >
                {/* WebGL を作れない環境では effect 内で例外になるため、せりふだけを出す */}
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
                        animation={pose.animation}
                        pose={pose.joints}
                        zoom={pose.zoom}
                        rightHandItem={pose.rightHandItem}
                        className={style.viewer}
                        aria-hidden
                    />
                </CatchBoundary>
            </div>
            <div className={style.body}>
                <p className={style.name}>受付嬢</p>
                <p className={style.message}>{line.message}</p>
                {line.steps.length > 0 && (
                    <ol className={style.steps}>
                        {line.steps.map((step) => (
                            <li key={step}>{step}</li>
                        ))}
                    </ol>
                )}
            </div>
        </section>
    );
};

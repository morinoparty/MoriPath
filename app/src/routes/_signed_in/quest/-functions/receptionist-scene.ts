// クエストのページの受付嬢の場面・ポーズ・せりふ (DOM に触れない純粋関数)
import type { SkinViewerPose } from "@morinoparty/chlorophyll-react/components";
import type { QuestBoard } from "../-types/quest";
import type {
    ReceptionistLine,
    ReceptionistPose,
    ReceptionistScene,
} from "../-types/receptionist";

/** ゲーム内の受付嬢 (資源サーバーの NPC) のスキン。混在コンテンツにならないよう https で引く */
export const RECEPTIONIST_SKIN_URL =
    "https://textures.minecraft.net/texture/96d07a8f3e76ed18bfac7fea765b0ebc969318dfeb63004024117845fe2f44be";

/** 報告待ちのときに差し出す報酬 (Minecraft のアイテム ID) */
export const RECEPTIONIST_REWARD_ITEM = "emerald";

/**
 * その日のクエストの状況から、受付嬢が案内する場面を決める。
 * 報告待ちが 1 件でもあれば、進めている途中のクエストより先に報告を促す
 */
export const toReceptionistScene = (board: QuestBoard): ReceptionistScene => {
    // 受けた記録はあってもクエストが 1 件も無いときは、受け直しを促す
    if (!board.ordered || board.quests.length === 0) {
        return "unordered";
    }
    if (board.quests.some((quest) => quest.status === "reportable")) {
        return "reportable";
    }
    if (board.quests.every((quest) => quest.status === "completed")) {
        return "allCompleted";
    }
    return "active";
};

// 手を振るアニメーションを止めたときの姿勢。マイページの手を振るポーズと同じく、左腕を上げた形で止める
const WAVE_STILL: SkinViewerPose = { leftArm: { x: -127, z: 15 } };

// 首を少しかしげて、見る人の方を向く
const HEAD_TILT: SkinViewerPose = { head: { y: 8, z: 8 } };

// 報酬を胸の高さで差し出す右腕と、見る人の方へ向ける頭の角度
const OFFER_REWARD: SkinViewerPose = {
    rightArm: { x: -65, z: 10 },
    head: { y: 8 },
};

// 両腕を上げて喜ぶ。右腕は z が負、左腕は z が正で体の外へ開く
const CHEER: SkinViewerPose = {
    rightArm: { x: -160, z: -20 },
    leftArm: { x: -160, z: 20 },
    head: { x: -10 },
};

const RECEPTIONIST_POSES: Record<ReceptionistScene, ReceptionistPose> = {
    // 手を振って、受付へ呼び込む
    unordered: {
        yaw: 0,
        pitch: 4,
        animation: "wave",
        reducedMotionJoints: WAVE_STILL,
    },
    // 進めているあいだは、首をかしげて見守る
    active: {
        yaw: -20,
        pitch: 6,
        animation: "idle",
        joints: HEAD_TILT,
    },
    // 報告待ちのクエストがあるときは、報酬を差し出して待つ。腕が顔に重ならないよう左側面寄りから見る
    reportable: {
        yaw: 20,
        pitch: 6,
        animation: "idle",
        joints: OFFER_REWARD,
        rightHandItem: RECEPTIONIST_REWARD_ITEM,
    },
    // すべて終えたら、両腕を上げて喜ぶ。上げた腕が枠からはみ出さないよう引いて写す
    allCompleted: {
        yaw: 0,
        pitch: 4,
        animation: "idle",
        joints: CHEER,
        zoom: 0.75,
    },
};

/**
 * 場面ごとの受付嬢のポーズを求める。
 * - 動きを減らす設定では動かさない。アニメーションでしか作れない姿勢 (手を振る) は、代わりの関節の角度で止める
 * - アイテムのアセットを解決できないときは、アイテムを持たずに同じポーズをとる
 */
export const resolveReceptionistPose = (
    scene: ReceptionistScene,
    {
        reducedMotion,
        canHoldItem,
    }: { reducedMotion: boolean; canHoldItem: boolean },
): ReceptionistPose => {
    const pose = RECEPTIONIST_POSES[scene];
    return {
        ...pose,
        animation: reducedMotion ? "none" : pose.animation,
        joints: reducedMotion
            ? (pose.reducedMotionJoints ?? pose.joints)
            : pose.joints,
        rightHandItem: canHoldItem ? pose.rightHandItem : undefined,
    };
};

// クエストを受ける手順。難易度の呼び方はゲーム内の受付嬢の選択肢に合わせる
const ORDER_STEPS = [
    "資源サーバーへ移動する",
    "受付嬢に話しかける",
    "難易度を選んでクエストを受ける",
] as const;

// 報酬を受け取る手順
const REPORT_STEPS = [
    "資源サーバーへ移動する",
    "受付嬢に話しかけて報告する",
] as const;

/** 場面ごとの受付嬢のせりふ。報告待ちの件数はせりふに入れる */
export const receptionistLine = (
    scene: ReceptionistScene,
    board: QuestBoard,
): ReceptionistLine => {
    switch (scene) {
        case "unordered":
            return {
                message:
                    "きょうのクエストはまだ受けていないみたい。資源サーバーの受付で待っていますね！",
                steps: ORDER_STEPS,
            };
        case "active":
            return {
                message:
                    "がんばってくださいね。達成したら、資源サーバーの受付まで報告に来てください！",
                steps: [],
            };
        case "reportable": {
            const reportableCount = board.quests.filter(
                (quest) => quest.status === "reportable",
            ).length;
            return {
                message: `達成したクエストが ${reportableCount} 件あります！ 報告して報酬を受け取ってください`,
                steps: REPORT_STEPS,
            };
        }
        case "allCompleted":
            return {
                message:
                    "きょうのクエストはすべて完了です。おつかれさまでした！ また明日も来てくださいね",
                steps: [],
            };
    }
};

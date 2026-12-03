import type {
    SkinViewerAnimation,
    SkinViewerPose,
} from "@morinoparty/chlorophyll-react/components";

/** クエストのページで受付嬢が案内する場面。その日のクエストの状況から 1 つに決める */
export type ReceptionistScene =
    /** まだその日のクエストを受けていない */
    | "unordered"
    /** 受けたクエストを進めているところ */
    | "active"
    /** 達成して、受付嬢への報告を待っているクエストがある */
    | "reportable"
    /** その日のクエストの報酬をすべて受け取った */
    | "allCompleted";

/** 受付嬢のスキンのとり方 (SkinViewer に渡す値) */
export interface ReceptionistPose {
    /** カメラの水平角 (度)。負の値で受付嬢の右側面が見える */
    yaw: number;
    /** カメラの垂直角 (度)。正の値で少し見下ろす */
    pitch: number;
    /** 再生するアニメーション */
    animation: SkinViewerAnimation;
    /** アニメーションの上から指定する関節の角度 (度) */
    joints?: SkinViewerPose;
    /** 動きを減らす設定で、止めたアニメーションの代わりにとる関節の角度 (度)。joints より優先する */
    reducedMotionJoints?: SkinViewerPose;
    /** 右手に持たせるアイテムの ID。アイテムのアセットを解決できないときは持たせない */
    rightHandItem?: string;
    /** カメラの寄り具合。腕を上げるポーズは引いて枠に収める */
    zoom?: number;
}

/** 受付嬢のせりふと、その場面でプレイヤーにしてほしいこと */
export interface ReceptionistLine {
    /** 受付嬢のせりふ */
    message: string;
    /** 次にすることの手順。無ければ空 */
    steps: readonly string[];
}

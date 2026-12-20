/** 場所の候補 (近くの駅) */
export interface StationCandidate {
    /** AdvanceRailway の駅 ID */
    id: string;
    name: string;
    /** 街の駅なら街の名前。それ以外は null */
    townLabel: string | null;
    /** 撮影した場所からの水平距離 (ブロック) */
    distance: number;
}

/** 近くにいたプレイヤー */
export interface NearbyPlayer {
    /** Minecraft の UUID */
    id: string;
    /** プレイヤー名。画面で mc-api から引くため、サーバーからは null で届く */
    name: string | null;
}

/** 投稿フォームに出す下書き。本人にだけ返す */
export interface PostDraft {
    id: string;
    imageUrl: string;
    width: number;
    height: number;
    nearby: NearbyPlayer[];
    /** 場所の候補。取れなかったときは null、駅の無い場所で撮ったときは空 */
    stations: StationCandidate[] | null;
    /** 使っていたシェーダーの名前。載せられるものが無ければ null */
    shaderPack: string | null;
    position: { x: number; y: number; z: number };
}

/** 投稿画面を開いたときの結果。他人のものや破棄したものは、無いものと区別しない */
export type PostDraftResult =
    | { kind: "draft"; draft: PostDraft }
    | { kind: "posted" }
    | { kind: "not-found" };

/**
 * 投稿か破棄の結果。
 * settled は、この操作か先に終わった別の操作で、もう下書きではないこと。画面は今の状態を読み直す
 */
export type SettleResult =
    | { settled: true }
    | { settled: false; message: string };

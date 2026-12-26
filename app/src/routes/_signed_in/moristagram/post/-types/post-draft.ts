import type { PostPlayer } from "../../../../../lib/moristagram/published-post";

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

/** 一緒にいた人の候補 (撮影したとき同じサーバーにいたプレイヤー) */
export interface CandidatePlayer {
    /** Minecraft の UUID */
    id: string;
    /** プレイヤー名。サーバーで mc-api から引く。引けなかったときは null */
    name: string | null;
    /** 近くにいた人か。近くにいた人は最初から選んでおく */
    nearby: boolean;
}

/** 投稿フォームに出す下書き。本人にだけ返す */
export interface PostDraft {
    id: string;
    /** 投稿する本人。通知用のカードに描く */
    player: PostPlayer;
    /** 本人の顔の画像の URL */
    avatarUrl: string;
    imageUrl: string;
    width: number;
    height: number;
    /** 画像が届くまでの下絵 (blurhash をサーバーで描いた data URL)。作れなければ null */
    placeholderUrl: string | null;
    /** 一緒にいた人の候補。近くにいた人を先に、同じサーバーにいたほかの人をあとに並べる */
    candidates: CandidatePlayer[];
    /** 場所の候補。取れなかったときは null、駅の無い場所で撮ったときは空 */
    stations: StationCandidate[] | null;
}

/**
 * 投稿画面を開いたときの結果。
 * 受け取り中・破棄済みは撮った本人にだけ伝え、他人のものは無いものと区別しない
 */
export type PostDraftResult =
    | { kind: "draft"; draft: PostDraft }
    /** mod が画像を送っている途中。届けば draft になる */
    | { kind: "uploading" }
    | { kind: "posted" }
    /** 自分で破棄したか、期限が切れて投稿されなかった */
    | { kind: "discarded" }
    /** 下書きが無いか、別のプレイヤーのもの。いまログインしている人 (本人) を添える */
    | { kind: "not-found"; account: PostPlayer };

/**
 * 投稿か破棄の結果。
 * settled は、この操作か先に終わった別の操作で、もう下書きではないこと。画面は今の状態を読み直す
 */
export type SettleResult =
    | { settled: true }
    | { settled: false; message: string };

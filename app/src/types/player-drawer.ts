/** プレイヤーのシートを開く相手。UUID と名前だけで開ける */
export interface PlayerDrawerTarget {
    /** Minecraft の UUID (ハイフンの有無は問わない) */
    id: string;
    /** プレイヤー名 (MCID) */
    name: string;
}

/** シートに出す、その人の遊んだ記録 (MineAuth の Get Player Activity) */
export interface PlayerActivity {
    /** いまどこかのサーバーにいるか */
    online: boolean;
    /** はじめて遊んだ時刻 (ISO 8601)。分からなければ null */
    firstSeenAt: string | null;
    /** 最後に遊んだ時刻 (ISO 8601)。分からなければ null */
    lastSeenAt: string | null;
}

/** スタンプでつっついた結果。断られたときは画面に出す文言を返す */
export type BoopResult =
    | { ok: true; stamp: string; targetName: string }
    | { ok: false; message: string };

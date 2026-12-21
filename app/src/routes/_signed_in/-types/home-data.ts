import type { DiaryEntry } from "./diary";

/**
 * ホームの loader が返すデータ。
 * すべてそろえてから返し、最初の HTML から値を出す (取れなかった値は null)
 */
export interface HomeData {
    /** Minecraft の UUID (アクセストークンの sub)。取得できなければ null */
    playerId: string | null;
    /** どんぐり (Vault 残高)。取得できなければ null */
    balance: number | null;
    /** 残りの保護ブロック数。取得できなければ null */
    claimBlocks: number | null;
    /** 連続投票日数。取得できなければ null */
    voteStreak: number | null;
    /** ダイアリーの記録 (タームの順)。取得できなければ null */
    diaryEntries: DiaryEntry[] | null;
}

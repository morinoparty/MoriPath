import { imageKeyOf, nowInSeconds } from "./post-row";

// 投稿されなかった下書きを残しておく時間
const DRAFT_LIFETIME_SECONDS = 24 * 60 * 60;

// 1 回の定期処理で消す件数。R2 の delete が 1 回に受け付ける上限に合わせ、残りは次の回に消す
const DELETE_LIMIT = 1000;

/**
 * 作成から 24 時間を過ぎた、投稿されていない下書きを消す (1 時間ごとの定期処理)。
 * 先に discarded にして投稿できなくし、画像、行の順に消すので、途中で失敗しても次の回に続きから行える
 */
export const deleteExpiredDrafts = async (
    db: D1Database,
    bucket: R2Bucket,
): Promise<void> => {
    const expiredBefore = nowInSeconds() - DRAFT_LIFETIME_SECONDS;
    await db
        .prepare(
            "UPDATE moristagram_posts SET status = 'discarded' WHERE status IN ('uploading', 'draft') AND created_at < ?",
        )
        .bind(expiredBefore)
        .run();
    const { results } = await db
        .prepare(
            "SELECT id FROM moristagram_posts WHERE status = 'discarded' AND created_at < ? LIMIT ?",
        )
        .bind(expiredBefore, DELETE_LIMIT)
        .all<{ id: string }>();
    if (results.length === 0) {
        return;
    }
    const ids = results.map((row) => row.id);
    await bucket.delete(ids.map(imageKeyOf));
    // D1 は 1 文に渡せる値の数に上限があるため、ID は JSON の配列 1 つで渡す
    await db
        .prepare(
            "DELETE FROM moristagram_posts WHERE id IN (SELECT value FROM json_each(?))",
        )
        .bind(JSON.stringify(ids))
        .run();
    console.info(`期限を過ぎた下書きを ${ids.length} 件消しました`);
};

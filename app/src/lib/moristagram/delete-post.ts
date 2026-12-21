import { imageKeyOf } from "./post-row";

/**
 * 撮影者が自分の投稿を消す (設計 7.10)。消したら true を返す。
 * 無い・投稿済みでない・別のプレイヤーのもの、のどれでも何も消さずに false を返し、理由を区別しない。
 * R2 の画像、D1 の行の順に消す。一緒にいた人といいねの行は、投稿の行と一緒に消える (ON DELETE CASCADE)。
 * 画像を消したあとに行を消せなくても、行が残るので、もう一度消せる
 */
export const deleteOwnPost = async (
    db: D1Database,
    bucket: R2Bucket,
    { id, playerUuid }: { id: string; playerUuid: string },
): Promise<boolean> => {
    const own = await db
        .prepare(
            "SELECT id FROM moristagram_posts WHERE id = ? AND player_uuid = ? AND status = 'posted'",
        )
        .bind(id, playerUuid)
        .first<{ id: string }>();
    if (!own) {
        return false;
    }
    await bucket.delete(imageKeyOf(id));
    // 読んでから消すまでのあいだに変わっていても、撮影者の投稿済みの行だけを消す
    const { meta } = await db
        .prepare(
            "DELETE FROM moristagram_posts WHERE id = ? AND player_uuid = ? AND status = 'posted'",
        )
        .bind(id, playerUuid)
        .run();
    return meta.changes > 0;
};

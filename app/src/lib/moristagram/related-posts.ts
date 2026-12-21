import { blurhashPlaceholderUrl } from "./blurhash";
import { cropFromColumns, type PostCrop } from "./post-crop";

// 詳細の「ほかの写真」(設計 7.11)。
// 駅 ID・街・ワールド・座標は選ぶのに使うだけで、返すのは画像を並べるのに要る値だけにする

/** 「ほかの写真」の 1 枚 */
export interface RelatedPost {
    /** 投稿の ID。押すとその投稿の詳細に移る */
    id: string;
    imageUrl: string;
    width: number;
    height: number;
    /** 画像が届くまで敷く下絵 (blurhash から作った data URL)。読めなければ null */
    placeholderUrl: string | null;
    /** 見せる範囲。null なら画像全体 */
    crop: PostCrop | null;
}

/** 並べる枚数。3 列 × 5 段 */
export const RELATED_POST_LIMIT = 15;

/** 近くで撮ったとみなす、x と z の水平距離 (ブロック) */
export const NEARBY_RADIUS_BLOCKS = 256;

// 並べるのに読む列。返してよい値 (設計 7.6) のうち、画像を描くのに要るものだけ
const RELATED_COLUMNS = `id, width, height, blurhash,
    crop_x, crop_y, crop_width, crop_height`;

/** RELATED_COLUMNS で読んだ 1 行 */
interface RelatedRow {
    id: string;
    width: number;
    height: number;
    blurhash: string;
    crop_x: number | null;
    crop_y: number | null;
    crop_width: number | null;
    crop_height: number | null;
}

/** 今の投稿のうち、選ぶのに使う値。どれも返さない */
interface CurrentPostRow {
    player_uuid: string;
    station_id: string | null;
    town_slug: string | null;
    show_coordinates: number;
    server: string;
    world: string;
    x: number;
    z: number;
}

/**
 * 候補の組を前から順に見て、今の投稿を除き、同じ投稿を 2 回数えずに limit 件まで取る。
 * 前の組 (同じ撮影者など) ほど優先され、足りなければ次の組から足す
 */
export const pickRelatedRows = <T extends { id: string }>(
    sources: readonly (readonly T[])[],
    { excludeId, limit }: { excludeId: string; limit: number },
): T[] => {
    const picked = new Map<string, T>();
    for (const rows of sources) {
        for (const row of rows) {
            if (picked.size >= limit) {
                return [...picked.values()];
            }
            if (row.id !== excludeId && !picked.has(row.id)) {
                picked.set(row.id, row);
            }
        }
    }
    return [...picked.values()];
};

/** 並びをランダムに入れ替えた新しい配列 (Fisher–Yates)。random は 0 以上 1 未満を返す */
export const shuffled = <T>(
    items: readonly T[],
    random: () => number = Math.random,
): T[] => {
    const result = [...items];
    for (let index = result.length - 1; index > 0; index -= 1) {
        const other = Math.floor(random() * (index + 1));
        [result[index], result[other]] = [result[other], result[index]];
    }
    return result;
};

/**
 * 文字列から決まる乱数 (0 以上 1 未満)。FNV-1a で種を作り、mulberry32 で続ける。
 * 同じ文字列なら、いつ・どこで呼んでも同じ並びになる
 */
export const seededRandom = (seed: string): (() => number) => {
    let state = 0x811c9dc5;
    for (let index = 0; index < seed.length; index += 1) {
        state = Math.imul(state ^ seed.charCodeAt(index), 0x01000193);
    }
    return () => {
        state = (state + 0x6d2b79f5) | 0;
        let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
        mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed);
        return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
    };
};

const toRelatedPost = (row: RelatedRow): RelatedPost => ({
    id: row.id,
    imageUrl: `/api/moristagram/images/${row.id}`,
    width: row.width,
    height: row.height,
    placeholderUrl: blurhashPlaceholderUrl(row.blurhash, row.width, row.height),
    crop: cropFromColumns(row),
});

/**
 * id の投稿の「ほかの写真」を選ぶ。次の順に、limit 件に足りるまで足す。
 * 1. 同じ撮影者 2. 同じ駅 3. 同じ街 4. 近くで撮った投稿 5. 全員の新しい投稿。
 * 4 は今の投稿と相手の両方が座標を載せているときだけで、今の投稿が載せていなければ飛ばす。
 * 選んだ投稿は random で並べ替える。既定では今の投稿の ID から決まる順にし、
 * 詳細を開き直したり、戻るで戻ったときに裏で読み直したりしても、並びが変わらないようにする。
 * 今の投稿が投稿済みでなければ空にする
 */
export const findRelatedPosts = async (
    db: D1Database,
    id: string,
    {
        limit = RELATED_POST_LIMIT,
        random = seededRandom(id),
    }: { limit?: number; random?: () => number } = {},
): Promise<RelatedPost[]> => {
    const current = await db
        .prepare(
            `SELECT player_uuid, station_id, town_slug, show_coordinates, server, world, x, z
             FROM moristagram_posts WHERE id = ? AND status = 'posted'`,
        )
        .bind(id)
        .first<CurrentPostRow>();
    if (!current) {
        return [];
    }
    // 各組とも、今の投稿を除いて limit 件まで読めば、重なりを除いても足りる
    const newest = "ORDER BY posted_at DESC, id DESC LIMIT ?";
    const statements = [
        db
            .prepare(
                `SELECT ${RELATED_COLUMNS} FROM moristagram_posts
                 WHERE status = 'posted' AND id != ? AND player_uuid = ? ${newest}`,
            )
            .bind(id, current.player_uuid, limit),
    ];
    if (current.station_id !== null) {
        statements.push(
            db
                .prepare(
                    `SELECT ${RELATED_COLUMNS} FROM moristagram_posts
                     WHERE status = 'posted' AND id != ? AND station_id = ? ${newest}`,
                )
                .bind(id, current.station_id, limit),
        );
    }
    if (current.town_slug !== null) {
        statements.push(
            db
                .prepare(
                    `SELECT ${RELATED_COLUMNS} FROM moristagram_posts
                     WHERE status = 'posted' AND id != ? AND town_slug = ? ${newest}`,
                )
                .bind(id, current.town_slug, limit),
        );
    }
    // 載せないと選んだ撮影場所を、並んだ写真から推し量らせないため、今の投稿が載せているときだけ探す
    if (current.show_coordinates === 1) {
        const r = NEARBY_RADIUS_BLOCKS;
        statements.push(
            db
                .prepare(
                    `SELECT ${RELATED_COLUMNS} FROM moristagram_posts
                     WHERE status = 'posted' AND id != ? AND show_coordinates = 1
                       AND server = ? AND world = ?
                       AND x BETWEEN ? AND ? AND z BETWEEN ? AND ?
                       AND (x - ?) * (x - ?) + (z - ?) * (z - ?) <= ?
                     ORDER BY (x - ?) * (x - ?) + (z - ?) * (z - ?), posted_at DESC, id DESC
                     LIMIT ?`,
                )
                .bind(
                    id,
                    current.server,
                    current.world,
                    current.x - r,
                    current.x + r,
                    current.z - r,
                    current.z + r,
                    current.x,
                    current.x,
                    current.z,
                    current.z,
                    r * r,
                    current.x,
                    current.x,
                    current.z,
                    current.z,
                    limit,
                ),
        );
    }
    // 足りない分は、全員の新しい投稿で埋める。前の組と重なるのは、それまでに選んだ件数までなので、
    // limit 件読めば、投稿が足りる限り limit 件に届く
    statements.push(
        db
            .prepare(
                `SELECT ${RELATED_COLUMNS} FROM moristagram_posts
                 WHERE status = 'posted' AND id != ? ${newest}`,
            )
            .bind(id, limit),
    );
    const results = await db.batch(statements);
    const rows = pickRelatedRows(
        results.map((result) => result.results as RelatedRow[]),
        { excludeId: id, limit },
    );
    return shuffled(rows, random).map(toRelatedPost);
};

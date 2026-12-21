import { towns } from "../../routes/_signed_in/map/transit/-functions/town-stations";
import type { TownSlug } from "../../routes/_signed_in/map/transit/-types/town";

// 投稿は撮影者以外にも見せるため、返してよい値 (設計 7.6) だけをここで選ぶ。
// nearby・画像の SHA-256 と大きさ・mod と Minecraft のバージョン・駅 ID・作成時刻は読まない。
// シェーダーと座標は、撮影者が載せると選んだときだけ読む

/** 投稿に出てくるプレイヤー */
export interface PostPlayer {
    /** Minecraft の UUID */
    id: string;
    /** プレイヤー名。画面で mc-api から引くため、サーバーからは null で届く */
    name: string | null;
}

/** 一覧と詳細で共通の、投稿 1 件の公開してよい値 */
export interface PublishedPostSummary {
    /** 投稿の ID (撮影トークンの jti) */
    id: string;
    /** 撮影したプレイヤー */
    player: PostPlayer;
    /** 投稿した時刻 (UNIX 秒) */
    postedAt: number;
    /** 画像の URL。サインイン中の全員が見られる */
    imageUrl: string;
    width: number;
    height: number;
    blurhash: string;
    /** 本文。書かれていなければ null */
    caption: string | null;
    /** 投稿時に選ばれた駅。選ばれていなければ null */
    place: {
        stationName: string;
        /** 街の駅なら街の名前。それ以外は null */
        townLabel: string | null;
    } | null;
}

/** 詳細の画面に出す、投稿 1 件の公開してよい値 */
export interface PublishedPost extends PublishedPostSummary {
    /** 撮影したゲームサーバー (main / res / lobby) */
    server: string;
    /** 一緒にいた人。投稿時に選ばれた順 */
    companions: PostPlayer[];
    /** 載せると選ばれたときだけのシェーダー */
    shader: { pack: string; profile: string | null } | null;
    /** 載せると選ばれたときだけの撮影場所 */
    coordinates: { world: string; x: number; y: number; z: number } | null;
}

/** 一覧の続きの位置。前のページの最後の投稿 */
export interface PublishedPostCursor {
    postedAt: number;
    id: string;
}

/** 一覧の 1 ページ */
export interface PublishedPostPage {
    /** 新しい順の投稿 */
    posts: PublishedPostSummary[];
    /** 続きがあるときの次の位置。最後のページなら null */
    nextCursor: PublishedPostCursor | null;
}

// 一覧で読む列。撮影者だけが知ってよい列はここに書かない
const SUMMARY_COLUMNS = `id, player_uuid, posted_at, width, height, blurhash,
    caption, station_name, town_slug`;

// 詳細で足して読む列。載せないと選ばれた値は SQL の時点で null にし、アプリまで届かせない
const DETAIL_COLUMNS = `${SUMMARY_COLUMNS}, server,
    CASE WHEN show_shader = 1 THEN shader_pack END AS shader_pack,
    CASE WHEN show_shader = 1 THEN shader_profile END AS shader_profile,
    CASE WHEN show_coordinates = 1 THEN world END AS world,
    CASE WHEN show_coordinates = 1 THEN x END AS x,
    CASE WHEN show_coordinates = 1 THEN y END AS y,
    CASE WHEN show_coordinates = 1 THEN z END AS z`;

/** SUMMARY_COLUMNS で読んだ 1 行 */
interface SummaryRow {
    id: string;
    player_uuid: string;
    posted_at: number;
    width: number;
    height: number;
    blurhash: string;
    caption: string | null;
    station_name: string | null;
    town_slug: string | null;
}

/** DETAIL_COLUMNS で読んだ 1 行 */
interface DetailRow extends SummaryRow {
    server: string;
    shader_pack: string | null;
    shader_profile: string | null;
    world: string | null;
    x: number | null;
    y: number | null;
    z: number | null;
}

/** 保存された街の slug の表示名。知らない slug なら null */
const townLabelOf = (slug: string | null): string | null =>
    slug !== null && Object.hasOwn(towns, slug)
        ? towns[slug as TownSlug].label
        : null;

/** 1 行を、公開してよい値だけの形にする。返す値はここで 1 つずつ選ぶ */
const toSummary = (row: SummaryRow): PublishedPostSummary => ({
    id: row.id,
    player: { id: row.player_uuid, name: null },
    postedAt: row.posted_at,
    imageUrl: `/api/moristagram/images/${row.id}`,
    width: row.width,
    height: row.height,
    blurhash: row.blurhash,
    caption: row.caption,
    place:
        row.station_name === null
            ? null
            : {
                  stationName: row.station_name,
                  townLabel: townLabelOf(row.town_slug),
              },
});

const toDetail = (row: DetailRow, companions: PostPlayer[]): PublishedPost => ({
    ...toSummary(row),
    server: row.server,
    companions,
    // 投稿の時点で、名前の無いシェーダーは載せられないようにしている
    shader: row.shader_pack
        ? { pack: row.shader_pack, profile: row.shader_profile }
        : null,
    coordinates:
        row.world !== null && row.x !== null && row.y !== null && row.z !== null
            ? { world: row.world, x: row.x, y: row.y, z: row.z }
            : null,
});

/**
 * 投稿済みのものを新しい順に limit 件読む。cursor があれば、その投稿より古いものから読む。
 * 同じ秒の投稿は ID の降順に並べ、ページの境目で抜けや重なりが出ないようにする
 */
export const listPublishedPosts = async (
    db: D1Database,
    { cursor, limit }: { cursor: PublishedPostCursor | null; limit: number },
): Promise<PublishedPostPage> => {
    // 続きがあるかを知るため、1 件多く読む
    const statement = cursor
        ? db
              .prepare(
                  `SELECT ${SUMMARY_COLUMNS} FROM moristagram_posts
                   WHERE status = 'posted' AND (posted_at, id) < (?, ?)
                   ORDER BY posted_at DESC, id DESC LIMIT ?`,
              )
              .bind(cursor.postedAt, cursor.id, limit + 1)
        : db
              .prepare(
                  `SELECT ${SUMMARY_COLUMNS} FROM moristagram_posts
                   WHERE status = 'posted'
                   ORDER BY posted_at DESC, id DESC LIMIT ?`,
              )
              .bind(limit + 1);
    const { results } = await statement.all<SummaryRow>();
    const posts = results.slice(0, limit).map(toSummary);
    const last = posts.at(-1);
    return {
        posts,
        nextCursor:
            results.length > limit && last
                ? { postedAt: last.postedAt, id: last.id }
                : null,
    };
};

/**
 * 投稿済みの id を 1 件読む。無い・下書き・破棄したものは、どれも同じ null にする。
 * 一緒にいた人も、投稿済みのときだけ読む
 */
export const findPublishedPost = async (
    db: D1Database,
    id: string,
): Promise<PublishedPost | null> => {
    const [posts, players] = await db.batch([
        db
            .prepare(
                `SELECT ${DETAIL_COLUMNS} FROM moristagram_posts
                 WHERE id = ? AND status = 'posted'`,
            )
            .bind(id),
        db
            .prepare(
                `SELECT players.player_uuid FROM moristagram_post_players AS players
                 JOIN moristagram_posts AS posts ON posts.id = players.post_id
                 WHERE players.post_id = ? AND posts.status = 'posted'
                 ORDER BY players.rowid`,
            )
            .bind(id),
    ]);
    const row = (posts.results as DetailRow[])[0];
    if (!row) {
        return null;
    }
    const companions = (players.results as { player_uuid: string }[]).map(
        ({ player_uuid }) => ({ id: player_uuid, name: null }),
    );
    return toDetail(row, companions);
};

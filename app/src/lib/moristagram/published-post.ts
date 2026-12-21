import { towns } from "../../routes/_signed_in/map/transit/-functions/town-stations";
import type { TownSlug } from "../../routes/_signed_in/map/transit/-types/town";
import { blurhashPlaceholderUrl } from "./blurhash";
import { cropFromColumns, type PostCrop } from "./post-crop";

// 投稿は撮影者以外にも見せるため、返してよい値 (設計 7.6) だけをここで選ぶ。
// nearby・画像の SHA-256 と大きさ・mod と Minecraft のバージョン・駅 ID・作成時刻は読まない。
// シェーダーと座標は、撮影者が載せると選んだときだけ読む

/** 投稿に出てくるプレイヤー */
export interface PostPlayer {
    /** Minecraft の UUID */
    id: string;
    /** プレイヤー名。サーバーで mc-api から引く。引けなかった (登録されていない・応答が無い) ときは null */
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
    /**
     * 画像が届くまで敷く下絵。blurhash からサーバーで作った小さな BMP の data URL で、
     * 最初の HTML からぼかしを出せる。blurhash を読めなければ null
     */
    placeholderUrl: string | null;
    /** 見せる範囲 (切り抜き)。元の画像の px。null なら画像全体 */
    crop: PostCrop | null;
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
    /** 撮った時刻 (UNIX 秒)。mod が撮影したときに発行したトークンの時刻 */
    capturedAt: number;
    /** 撮影したゲームサーバー (main / res / lobby) */
    server: string;
    /** 一緒にいた人。投稿時に選ばれた順 */
    companions: PostPlayer[];
    /** 使っていたシェーダー。使っていない・名前が分からないときは null */
    shader: { pack: string; profile: string | null } | null;
    /** 載せると選ばれたときだけの撮影場所 */
    coordinates: { world: string; x: number; y: number; z: number } | null;
}

/** 一覧の続きの位置。前のページの最後の投稿 */
export interface PublishedPostCursor {
    postedAt: number;
    id: string;
}

/**
 * UUID の名前を引く関数。名前の分かった UUID だけを返す。
 * サーバーでは mc-api を引く関数を渡し、テストでは決まった名前を返す関数を渡す
 */
export type PlayerNameLookup = (
    uuids: string[],
) => Promise<ReadonlyMap<string, string>>;

/** 名前を引かないときの既定。どの人も名前なし (null) にする */
const noNames: PlayerNameLookup = async () => new Map();

/** 一覧の 1 ページ */
export interface PublishedPostPage {
    /** 新しい順の投稿 */
    posts: PublishedPostSummary[];
    /** 続きがあるときの次の位置。最後のページなら null */
    nextCursor: PublishedPostCursor | null;
}

// 一覧で読む列。撮影者だけが知ってよい列はここに書かない
const SUMMARY_COLUMNS = `id, player_uuid, posted_at, width, height, blurhash,
    crop_x, crop_y, crop_width, crop_height, caption, station_name, town_slug`;

// 詳細で足して読む列。載せないと選ばれた値は SQL の時点で null にし、アプリまで届かせない。
// シェーダーは載せるかを選べないため、使っていれば show_shader に関係なく返す (前に外すと選んだ投稿も同じ)
const DETAIL_COLUMNS = `${SUMMARY_COLUMNS}, captured_at, server,
    CASE WHEN shader_state = 'on' THEN shader_pack END AS shader_pack,
    CASE WHEN shader_state = 'on' THEN shader_profile END AS shader_profile,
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
    crop_x: number | null;
    crop_y: number | null;
    crop_width: number | null;
    crop_height: number | null;
    caption: string | null;
    station_name: string | null;
    town_slug: string | null;
}

/** DETAIL_COLUMNS で読んだ 1 行 */
interface DetailRow extends SummaryRow {
    captured_at: number;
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

/** UUID の人を、引いた名前と合わせる。名前の分からない人は null */
const toPlayer = (
    uuid: string,
    names: ReadonlyMap<string, string>,
): PostPlayer => ({ id: uuid, name: names.get(uuid) ?? null });

/** 1 行を、公開してよい値だけの形にする。返す値はここで 1 つずつ選ぶ */
const toSummary = (
    row: SummaryRow,
    names: ReadonlyMap<string, string>,
): PublishedPostSummary => ({
    id: row.id,
    player: toPlayer(row.player_uuid, names),
    postedAt: row.posted_at,
    imageUrl: `/api/moristagram/images/${row.id}`,
    width: row.width,
    height: row.height,
    // blurhash の文字列そのものは配らず、すぐ描ける下絵にして返す
    placeholderUrl: blurhashPlaceholderUrl(row.blurhash, row.width, row.height),
    crop: cropFromColumns(row),
    caption: row.caption,
    place:
        row.station_name === null
            ? null
            : {
                  stationName: row.station_name,
                  townLabel: townLabelOf(row.town_slug),
              },
});

const toDetail = (
    row: DetailRow,
    companionUuids: string[],
    names: ReadonlyMap<string, string>,
): PublishedPost => ({
    ...toSummary(row, names),
    capturedAt: row.captured_at,
    server: row.server,
    companions: companionUuids.map((uuid) => toPlayer(uuid, names)),
    // 名前の分からないシェーダーは出さない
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
 * 同じ秒の投稿は ID の降順に並べ、ページの境目で抜けや重なりが出ないようにする。
 * 投稿した人の名前は lookupNames で引き、最初の HTML から名前を出す
 */
export const listPublishedPosts = async (
    db: D1Database,
    {
        cursor,
        limit,
        lookupNames = noNames,
    }: {
        cursor: PublishedPostCursor | null;
        limit: number;
        lookupNames?: PlayerNameLookup;
    },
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
    const rows = results.slice(0, limit);
    // ページの全員を 1 回で引く
    const names = await lookupNames([
        ...new Set(rows.map((row) => row.player_uuid)),
    ]);
    const posts = rows.map((row) => toSummary(row, names));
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
 * 一緒にいた人も、投稿済みのときだけ読む。投稿した人と一緒にいた人の名前は lookupNames でまとめて引く
 */
export const findPublishedPost = async (
    db: D1Database,
    id: string,
    { lookupNames = noNames }: { lookupNames?: PlayerNameLookup } = {},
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
    const companionUuids = (players.results as { player_uuid: string }[]).map(
        ({ player_uuid }) => player_uuid,
    );
    // 見せてよい人 (撮影者と、選ばれた一緒にいた人) だけを引き、nearby の残りは問い合わせにも出さない
    const names = await lookupNames([
        ...new Set([row.player_uuid, ...companionUuids]),
    ]);
    return toDetail(row, companionUuids, names);
};

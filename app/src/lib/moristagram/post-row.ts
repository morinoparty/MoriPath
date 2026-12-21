/** 下書きと投稿の状態。uploading → draft → posted / discarded の順にだけ進む */
export type PostStatus = "uploading" | "draft" | "posted" | "discarded";

/** D1 の moristagram_posts の 1 行 (読み出しに使う列だけ) */
export interface PostRow {
    id: string;
    status: PostStatus;
    player_uuid: string;
    server: string;
    world: string;
    x: number;
    y: number;
    z: number;
    /** 近くにいたプレイヤーの UUID (JSON の配列)。本人以外には返さない */
    nearby: string;
    /** 同じサーバーにいたほかのプレイヤーの UUID (JSON の配列、nearby を含む)。本人以外には返さない */
    online: string;
    width: number;
    height: number;
    /** 画像の blurhash。そのまま配らず、下絵の data URL にして返す */
    blurhash: string;
    image_sha256: string;
    shader_state: "on" | "off" | "unknown";
    shader_pack: string | null;
}

/** id の行を読む。無ければ null */
export const findPost = (db: D1Database, id: string): Promise<PostRow | null> =>
    db
        .prepare("SELECT * FROM moristagram_posts WHERE id = ?")
        .bind(id)
        .first<PostRow>();

/** 画像を置く R2 のキー */
export const imageKeyOf = (id: string): string => `moristagram/${id}.avif`;

/** D1 に入れる今の時刻 (UNIX 秒) */
export const nowInSeconds = (): number => Math.floor(Date.now() / 1000);

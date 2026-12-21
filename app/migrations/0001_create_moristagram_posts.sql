-- もりスタグラムの下書きと投稿。同じ行の status を進めて、下書きから投稿にする
CREATE TABLE moristagram_posts (
    -- 撮影トークンの jti
    id TEXT PRIMARY KEY,
    status TEXT NOT NULL CHECK (status IN ('uploading', 'draft', 'posted', 'discarded')),
    -- 撮影トークンの値
    player_uuid TEXT NOT NULL,
    server TEXT NOT NULL,
    world TEXT NOT NULL,
    x INTEGER NOT NULL,
    y INTEGER NOT NULL,
    z INTEGER NOT NULL,
    captured_at INTEGER NOT NULL,
    -- 近くにいたプレイヤーの UUID (JSON の配列)。本人以外には返さない
    nearby TEXT NOT NULL,
    -- 画像の情報。画像そのものは R2 の moristagram/<id>.avif に置く
    width INTEGER NOT NULL,
    height INTEGER NOT NULL,
    image_bytes INTEGER NOT NULL,
    image_sha256 TEXT NOT NULL,
    blurhash TEXT NOT NULL,
    -- 撮影した環境 (mod の自己申告)
    shader_state TEXT NOT NULL CHECK (shader_state IN ('on', 'off', 'unknown')),
    shader_pack TEXT,
    shader_profile TEXT,
    mod_version TEXT NOT NULL,
    minecraft_version TEXT NOT NULL,
    -- 投稿時の入力。未選択なら null
    caption TEXT,
    station_id TEXT,
    station_name TEXT,
    town_slug TEXT,
    show_shader INTEGER NOT NULL DEFAULT 0,
    show_coordinates INTEGER NOT NULL DEFAULT 0,
    -- UNIX 秒
    created_at INTEGER NOT NULL,
    posted_at INTEGER
);

-- 定期処理が、期限を過ぎた下書きを探すため
CREATE INDEX moristagram_posts_status_created_at ON moristagram_posts (status, created_at);

-- 投稿時に選ばれた、一緒にいた人
CREATE TABLE moristagram_post_players (
    post_id TEXT NOT NULL REFERENCES moristagram_posts (id) ON DELETE CASCADE,
    player_uuid TEXT NOT NULL,
    PRIMARY KEY (post_id, player_uuid)
);

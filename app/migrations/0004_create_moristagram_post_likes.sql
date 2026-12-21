-- もりすたぐらむのいいね。1 人が 1 つの投稿に付けられるのは 1 つだけ。
-- 誰がいいねしたか (player_uuid) は本人以外に返さず、数だけを見せる。
-- 投稿を消すと、その投稿のいいねも一緒に消える
CREATE TABLE moristagram_post_likes (
    post_id TEXT NOT NULL REFERENCES moristagram_posts (id) ON DELETE CASCADE,
    -- いいねしたプレイヤーの Minecraft の UUID (MineAuth のアクセストークンの sub)
    player_uuid TEXT NOT NULL,
    -- UNIX 秒
    created_at INTEGER NOT NULL,
    PRIMARY KEY (post_id, player_uuid)
);

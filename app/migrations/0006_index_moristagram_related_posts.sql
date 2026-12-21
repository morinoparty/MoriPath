-- 詳細の「ほかの写真」は、同じ撮影者・同じ駅・同じ街・近くの投稿を、投稿のたびに読む。
-- 投稿が増えても、毎回すべての行を読まずに、条件に合う行だけを新しい順に読めるようにする
CREATE INDEX moristagram_posts_player_posted_at ON moristagram_posts (player_uuid, status, posted_at);
CREATE INDEX moristagram_posts_station_posted_at ON moristagram_posts (station_id, status, posted_at);
CREATE INDEX moristagram_posts_town_posted_at ON moristagram_posts (town_slug, status, posted_at);
-- 近くの投稿は、同じサーバーとワールドの中で x の範囲から絞る
CREATE INDEX moristagram_posts_server_world_x ON moristagram_posts (server, world, x);

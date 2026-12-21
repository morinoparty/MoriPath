-- もりすたぐらむの一覧は、投稿を新しい順 (posted_at, id の降順) に数件ずつ読む。
-- 投稿が増えても、毎回すべての行を並べ替えずに、続きの位置から必要な件数だけを読めるようにする
CREATE INDEX moristagram_posts_status_posted_at ON moristagram_posts (status, posted_at, id);

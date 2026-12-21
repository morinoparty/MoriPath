-- もりすたぐらむの本文から取り出したハッシュタグ (設計 7.12)。
-- 投稿するときに、状態を posted にするのと同じ batch で足すため、posted の投稿には必ず行がある。
-- タグは正規化したもの (NFKC・小文字・先頭の # を除く)。同じ投稿の同じタグは 1 行だけ。
-- 投稿を消すと、その投稿のタグも一緒に消える
CREATE TABLE moristagram_post_tags (
    post_id TEXT NOT NULL REFERENCES moristagram_posts (id) ON DELETE CASCADE,
    tag TEXT NOT NULL,
    -- 投稿の posted_at の写し (UNIX 秒)。タグの一覧を、投稿の行を読まずに新しい順に並べるため
    posted_at INTEGER NOT NULL,
    PRIMARY KEY (post_id, tag)
);

-- タグの一覧は、そのタグの投稿を新しい順 (posted_at, post_id の降順) に数件ずつ読み、数もここで数える。
-- 投稿が増えても、この索引だけで続きの位置から必要な件数を読めるようにする
CREATE INDEX moristagram_post_tags_tag_posted_at ON moristagram_post_tags (tag, posted_at, post_id);

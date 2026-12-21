-- 撮影したとき、同じサーバーにいたほかのプレイヤーの UUID (JSON の配列)。nearby を含む。
-- 一緒にいた人の候補に使い、nearby と同じく本人以外には返さない。
-- この列より前に作られた行は '[]' のままで、候補は nearby だけになる
ALTER TABLE moristagram_posts ADD COLUMN online TEXT NOT NULL DEFAULT '[]';

-- 投稿で見せる範囲 (切り抜き)。元の画像のピクセル単位で、R2 の画像そのものは変えない。
-- 切り抜かない投稿と、この列より前の投稿は 4 つとも null で、画像全体を見せる
ALTER TABLE moristagram_posts ADD COLUMN crop_x INTEGER;
ALTER TABLE moristagram_posts ADD COLUMN crop_y INTEGER;
ALTER TABLE moristagram_posts ADD COLUMN crop_width INTEGER;
ALTER TABLE moristagram_posts ADD COLUMN crop_height INTEGER;

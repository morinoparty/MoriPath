// moristagram_post_tags を足す前に投稿されたものに、ハッシュタグの行を補う (設計 7.12)。
// 投稿するときと同じ取り出し方と正規化 (src/lib/moristagram/caption-tags.ts) を Node でそのまま読んで使う。
// D1 には触らず、読む SQL を出す・D1 の出力から足す要求を作る、の 2 つだけを行う。何度実行しても結果は変わらない。
//
// 実行するのは、migration 0007 を当て、ハッシュタグを保存する Worker を deploy したあと。
// CI は deploy の直前に migration を当てるため、そのあいだに前の Worker が投稿したものにもタグの行が無い。
// deploy のあとなら、新しい投稿は投稿するときに行が入るので、一度だけ実行すれば足りる (もう一度実行しても変わらない)。
//
// 使い方 (app/ で実行。<id> は D1 の ID。scripts/apply-d1-migrations.sh と同じく cf d1 list で名前から調べる):
//   vp exec cf d1 query <id> --sql "$(node scripts/backfill-moristagram-tags.ts select)" > captions.json
//   node scripts/backfill-moristagram-tags.ts insert < captions.json > body.json
//   vp exec cf d1 query <id> --body "$(cat body.json)"
// cf d1 query にはローカルの D1 で動く形 (--local) が無い。ローカルで試すときは、同じ SQL を miniflare の SQLite に直接当てる
import { readFileSync } from "node:fs";
import { extractCaptionTags } from "../src/lib/moristagram/caption-tags.ts";
import {
    TAG_BACKFILL_INSERT_SQL,
    TAG_BACKFILL_SELECT_SQL,
    tagBackfillPairsOf,
    tagBackfillRowsOf,
} from "../src/lib/moristagram/tag-backfill.ts";

const mode = process.argv[2];

if (mode === "select") {
    // 補う元の投稿を読む SQL
    process.stdout.write(`${TAG_BACKFILL_SELECT_SQL}\n`);
} else if (mode === "insert") {
    // 標準入力の cf d1 query の出力から、cf d1 query --body に渡す要求を作る
    const rows = tagBackfillRowsOf(JSON.parse(readFileSync(0, "utf8")));
    const pairs = tagBackfillPairsOf(rows, extractCaptionTags);
    console.error(
        `本文のある投稿 ${rows.length} 件から、ハッシュタグ ${pairs.length} 個の行を作りました`,
    );
    process.stdout.write(
        `${JSON.stringify({
            sql: TAG_BACKFILL_INSERT_SQL,
            params: [JSON.stringify(pairs)],
        })}\n`,
    );
} else {
    console.error(
        "使い方: node scripts/backfill-moristagram-tags.ts select | insert < captions.json",
    );
    process.exit(1);
}

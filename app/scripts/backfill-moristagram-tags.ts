// moristagram_post_tags を足す前に投稿されたものに、ハッシュタグの行を補う (設計 7.12)。
// 投稿するときと同じ取り出し方と正規化 (src/lib/moristagram/caption-tags.ts) を Node でそのまま読んで使う。
// D1 には触らず、読む SQL を出す・D1 の出力から足す要求を作る、の 2 つだけを行う。何度実行しても結果は変わらない。
//
// 実行するのは、migration 0007 を当て、ハッシュタグを保存する Worker を deploy したあと。
// CI は deploy の直前に migration を当てるため、そのあいだに前の Worker が投稿したものにもタグの行が無い。
// deploy のあとなら、新しい投稿は投稿するときに行が入るので、一度だけ実行すれば足りる (もう一度実行しても変わらない)。
//
// 使い方 (app/ で実行。<id> は D1 の ID。scripts/apply-d1-migrations.sh と同じく cf d1 list で名前から調べる):
//   vp exec cf d1 query <id> --quiet --sql "$(node scripts/backfill-moristagram-tags.ts select)" > captions.json
//   node scripts/backfill-moristagram-tags.ts insert < captions.json > bodies.ndjson
//   while IFS= read -r body; do vp exec cf d1 query <id> --quiet --body "$body" < /dev/null || break; done < bodies.ndjson
// insert は、足す要求を 1 行に 1 つ (各 64 KiB 以下) 出す。要求はコマンドの引数で渡すため、
// 1 つにまとめると Linux の引数 1 つの上限 (128 KiB) を超えることがある。
// cf の標準入力を /dev/null にするのは、ループが読んでいる bodies.ndjson を cf に読ませないため。
// 途中で失敗しても、もう一度最初から実行すれば足りる (すでにある行はそのまま)
import { readFileSync } from "node:fs";
import { extractCaptionTags } from "../src/lib/moristagram/caption-tags.ts";
import {
    TAG_BACKFILL_SELECT_SQL,
    tagBackfillBodiesOf,
    tagBackfillPairsOf,
    tagBackfillRowsOf,
} from "../src/lib/moristagram/tag-backfill.ts";

const mode = process.argv[2];

if (mode === "select") {
    // 補う元の投稿を読む SQL
    process.stdout.write(`${TAG_BACKFILL_SELECT_SQL}\n`);
} else if (mode === "insert") {
    // 標準入力の cf d1 query の出力から、cf d1 query --body に渡す要求を 1 行に 1 つずつ作る
    const rows = tagBackfillRowsOf(JSON.parse(readFileSync(0, "utf8")));
    const pairs = tagBackfillPairsOf(rows, extractCaptionTags);
    const bodies = tagBackfillBodiesOf(pairs);
    console.error(
        `本文のある投稿 ${rows.length} 件から、ハッシュタグ ${pairs.length} 個の行を作り、要求 ${bodies.length} 個に分けました`,
    );
    for (const body of bodies) {
        process.stdout.write(`${body}\n`);
    }
} else {
    console.error(
        "使い方: node scripts/backfill-moristagram-tags.ts select | insert < captions.json > bodies.ndjson",
    );
    process.exit(1);
}

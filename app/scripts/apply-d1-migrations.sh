#!/usr/bin/env bash
# 名前で指定した D1 に、まだ適用していない migrations/ を適用し、その D1 の ID を標準出力に返す。
# cf d1 migrations apply は ID しか受け付けないため、先に名前から調べる。
# 使い方 (app/ で実行): database_id="$(scripts/apply-d1-migrations.sh moripath)"
set -euo pipefail

name="$1"

# --name は部分一致で探すので、名前がちょうど同じものだけを選ぶ
database_id="$(vp exec cf d1 list --name "$name" | jq -r --arg name "$name" '.[] | select(.name == $name) | .uuid')"
if [ -z "$database_id" ]; then
    echo "::error::D1 のデータベース ${name} がありません。先に作成してください" >&2
    exit 1
fi

# 標準出力は ID だけにする
vp exec cf d1 migrations apply "$database_id" >&2
echo "$database_id"

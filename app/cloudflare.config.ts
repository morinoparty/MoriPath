import { bindings, defineConfig, triggers } from "cf/config";

// Node の型を app 全体に広げず、ここで読む環境変数だけを使えるようにする
declare const process: { env: Record<string, string | undefined> };

// ローカルの D1 の ID。`cf d1 migrations apply --local` が UUID しか受け付けないため固定で持つ
const LOCAL_D1_ID = "00000000-0000-4000-8000-000000000000";

export default defineConfig(({ isPreview, mode }) => ({
    worker: {
        name: "moripath",
        compatibilityDate: "2025-12-13",
        compatibilityFlags: ["nodejs_compat", "global_fetch_strictly_public"],
        // 画面と API に加えて、定期処理 (scheduled) も受ける
        entrypoint: "./src/server.ts",
        // もりすたぐらむの古い下書きを 1 時間ごとに消す。Cron は Preview では動かない
        triggers: isPreview
            ? []
            : [triggers.scheduled({ schedule: "0 * * * *" })],
        // workers.dev でのみ公開する
        workersDev: true,
        // PR ごとの preview 用
        previewUrls: true,
        observability: {
            enabled: true,
        },
        env: {
            CLIENT_ID: bindings.text("01a15d07-5d72-76da-83d5-09c6794ddfdc"),
            // secrets は `cf deploy --secrets-file` でアップロードする
            AUTH_SECRET: bindings.secret(),
            // `${SERVER_URL}servers` からサーバー一覧と認証サーバーを解決する
            SERVER_URL: bindings.secret(),
            // プレイヤー情報・画像 API
            MC_API_URL: bindings.secret(),
            // Minecraft のモデル・テクスチャ・言語ファイル (mc-assets) の配信元
            MC_ASSETS_URL: bindings.secret(),
            // ワールドマップ (squaremap) のタイル・マーカー・プレイヤー位置の取得元
            WORLD_MAP_URL: bindings.secret(),
            // もりとぱの AI 日記 (moritopa diary-api) の取得元
            DIARY_API_URL: bindings.secret(),
            // diary-api の Bearer 認証に使う共有鍵 (サーバー間通信専用)
            DIARY_SHARED_KEY: bindings.secret(),
            // もりすたぐらむの投稿を知らせる Discord の webhook。Preview の投稿は知らせないよう、本番にだけ渡す
            ...(isPreview
                ? {}
                : { MORISTAGRAM_WEBHOOK_URL: bindings.secret() }),
            // もりすたぐらむ。Preview は本番と同じ秘密情報を使うため、D1 と R2 は必ず分ける。
            // D1 の ID は CI が名前から調べて渡す (本番の cf deploy は名前だけでも引けるが、Preview の deploy は ID が要る)
            MORISTAGRAM_DB: bindings.d1({
                id:
                    mode === "development"
                        ? LOCAL_D1_ID
                        : process.env.MORISTAGRAM_D1_ID,
                name: isPreview ? "moripath-preview" : "moripath",
            }),
            MORISTAGRAM_IMAGES: bindings.r2({
                name: isPreview ? "moripath-preview" : "moripath",
            }),
            // 下書きの送信回数。撮影者ごとに 60 秒で 10 回まで。namespace はアカウント内で重ならない番号
            MORISTAGRAM_RATE_LIMIT: bindings.rateLimit({
                namespace: isPreview ? "20261202" : "20261201",
                simple: { limit: 10, period: 60 },
            }),
            // 撮影トークンの公開鍵の一覧 (秘密ではない)。moripa-utils が作る moristagram-jwks.json の中身を貼る。
            // 鍵が複数あるときは keys にまとめる。空のあいだは、どのトークンも受け付けない
            MORISTAGRAM_JWKS: bindings.text(
                JSON.stringify({
                    keys: [
                        {
                            kty: "EC",
                            crv: "P-256",
                            x: "jjPIV7TEPJpx59JRbf1Xcq2pwyTFDiinPchGxvxDP0o",
                            y: "r6E761N8TBt7V-oaTuN3fp247iiJz8wafZBQpSqYrL8",
                            kid: "1TiYtY6rmJUs4nenCCngZzPEyNunx6JgPd-qb6Gnl70",
                            alg: "ES256",
                            use: "sig",
                        },
                    ],
                }),
            ),
            ASSETS: bindings.assets(),
        },
    },
}));

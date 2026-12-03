// スタンプの絵文字 → Fluent Emoji (3D) の画像パスの対応表を生成する
// 字形は stamp-emoji.gen.json から読み、microsoft/fluentui-emoji の各 metadata.json の unicode と突き合わせる
// 使い方:
//   git clone --depth 1 --filter=blob:none --sparse https://github.com/microsoft/fluentui-emoji.git <dir>
//   git -C <dir> sparse-checkout set --no-cone '/assets/*/metadata.json'
//   pnpm --filter @moripath/app generate:stamp-fluent-emoji <dir>
import { execFileSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const STAMP_EMOJI_PATH = new URL(
    "../src/routes/_signed_in/my-page/-functions/stamp-emoji.gen.json",
    import.meta.url,
);
const OUTPUT_PATH = new URL(
    "../src/routes/_signed_in/my-page/-functions/stamp-fluent-emoji.gen.json",
    import.meta.url,
);
// 異体字セレクタ (絵文字表示の指定)。有無の違いだけなら同じ絵文字として扱う
const VARIATION_SELECTOR = "fe0f";
// metadata.json の unicodeSkintones の並び (指定なし → 明るい → 暗い) と、アセットのディレクトリ名
const SKIN_TONE_DIRECTORIES = [
    "Default",
    "Light",
    "Medium-Light",
    "Medium",
    "Medium-Dark",
    "Dark",
];

/** 字形 → 突き合わせ用の形 (小文字の hexcode を - でつなぎ、異体字セレクタを外す) */
const glyphToKey = (glyph) =>
    [...glyph]
        .map((char) => char.codePointAt(0).toString(16))
        .filter((code) => code !== VARIATION_SELECTOR)
        .join("-");

/** metadata.json の unicode ("1f44d 1f3fb", "0030 fe0f 20e3") → 突き合わせ用の形。先頭の 0 埋めは外す */
const unicodeToKey = (unicode) =>
    unicode
        .split(/\s+/)
        .filter(Boolean)
        .map((code) => Number.parseInt(code, 16).toString(16))
        .filter((code) => code !== VARIATION_SELECTOR)
        .join("-");

/** ディレクトリにある 3D の画像 (1 枚だけのはず) を探す */
const find3dImage = (files, directory) =>
    files.find(
        (file) =>
            path.posix.dirname(file) === `${directory}/3D` &&
            file.endsWith(".png"),
    );

const main = async () => {
    const repo = process.argv[2];
    if (!repo) {
        throw new Error(
            "fluentui-emoji を clone したディレクトリを渡してください",
        );
    }
    // 配信 URL を固定するため、対応表を作ったコミットを記録する
    const commit = execFileSync("git", ["-C", repo, "rev-parse", "HEAD"], {
        encoding: "utf8",
    }).trim();
    // blob を持たない clone でもファイルの一覧は引ける。"Piñata" などの名前を引用符で囲ませないよう NUL 区切りで受ける
    const files = execFileSync(
        "git",
        ["-C", repo, "ls-tree", "-r", "-z", "--name-only", "HEAD", "assets"],
        { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
    )
        .split("\0")
        .filter(Boolean);

    // 突き合わせ用の形 → assets/ からの画像パス
    const images = new Map();
    for (const metadataPath of files.filter((file) =>
        file.endsWith("/metadata.json"),
    )) {
        const directory = path.posix.dirname(metadataPath);
        const metadata = JSON.parse(
            await readFile(path.join(repo, metadataPath), "utf8"),
        );
        const toAssetPath = (file) => file.slice("assets/".length);
        if (metadata.unicodeSkintones) {
            // 肌の色があるものは、色ごとのディレクトリに分かれている
            metadata.unicodeSkintones.forEach((unicode, index) => {
                const image = find3dImage(
                    files,
                    `${directory}/${SKIN_TONE_DIRECTORIES[index]}`,
                );
                if (image)
                    images.set(unicodeToKey(unicode), toAssetPath(image));
            });
            continue;
        }
        const image = find3dImage(files, directory);
        if (image)
            images.set(unicodeToKey(metadata.unicode), toAssetPath(image));
    }

    const stampEmoji = JSON.parse(await readFile(STAMP_EMOJI_PATH, "utf8"));
    const glyphs = [
        ...new Set(Object.values(stampEmoji).map(([emoji]) => emoji)),
    ].sort();
    const paths = {};
    const missing = [];
    for (const glyph of glyphs) {
        const image = images.get(glyphToKey(glyph));
        if (image) {
            paths[glyphToKey(glyph)] = image;
        } else {
            missing.push(glyph);
        }
    }

    // 差分が読みやすいよう、1 行 1 件で並べる
    const lines = Object.entries(paths)
        .sort(([a], [b]) => (a < b ? -1 : 1))
        .map(
            ([key, image]) =>
                `        ${JSON.stringify(key)}: ${JSON.stringify(image)}`,
        );
    await writeFile(
        OUTPUT_PATH,
        `{\n    "commit": ${JSON.stringify(commit)},\n    "paths": {\n${lines.join(",\n")}\n    }\n}\n`,
    );
    console.info(
        `${lines.length} 件を書き出しました (Fluent Emoji に無い絵文字: ${missing.length} 件)`,
    );
    if (missing.length > 0) {
        console.info(missing.join(" "));
    }
};

await main();

import type { PostRow } from "./post-row";

// 投稿済みの画像は、id (撮影トークンの jti) ごとに一度だけ書き込まれて変わらない。
// サインインした人にしか返さないため、共有のキャッシュ (CDN) には残させず、ブラウザにだけ 1 年残させる
export const POSTED_IMAGE_CACHE_CONTROL =
    "private, max-age=31536000, immutable";

// 下書きは本人だけが見られ、投稿か破棄で見え方が変わるため残させない。見られないときの 404 も同じ
export const NO_STORE = "private, no-store";

/** 見られないときの応答。無い・他人の下書き・サインインしていないのどれでも同じにする */
export const imageNotFound = (): Response =>
    new Response(null, { status: 404, headers: { "Cache-Control": NO_STORE } });

/** 画像の ETag。画像の中身の SHA-256 なので、中身が同じ限り変わらない */
export const imageEtagOf = (sha256: string): string => `"${sha256}"`;

/**
 * If-None-Match が etag に当たるか。
 * 値はカンマ区切りの一覧で、弱い比較 (W/ の有無を問わない) をする。"*" はどれにも当たる
 */
export const matchesIfNoneMatch = (
    header: string | null,
    etag: string,
): boolean => {
    if (header === null) {
        return false;
    }
    return header
        .split(",")
        .map((value) => value.trim().replace(/^W\//, ""))
        .some((value) => value === "*" || value === etag);
};

/** R2 から読んだ画像のうち、応答に使うもの */
export interface StoredImage {
    body: ReadableStream;
    size: number;
}

export interface RespondWithImageOptions {
    request: Request;
    /** 見てよいと確かめ終えた行 */
    post: Pick<PostRow, "status" | "image_sha256">;
    /** R2 から画像を読む。無ければ null */
    loadImage: () => Promise<StoredImage | null>;
}

/**
 * 見てよいと確かめ終えた画像の応答を作る。
 * 投稿済みなら ETag を付けて長く残させ、If-None-Match が当たれば R2 を読まずに 304 を返す。
 * 下書きは残させず、ETag も付けない。画像が無ければ、見られないときと同じ 404 にする
 */
export const respondWithImage = async ({
    request,
    post,
    loadImage,
}: RespondWithImageOptions): Promise<Response> => {
    const posted = post.status === "posted";
    const etag = imageEtagOf(post.image_sha256);
    const cacheHeaders: Record<string, string> = posted
        ? { "Cache-Control": POSTED_IMAGE_CACHE_CONTROL, ETag: etag }
        : { "Cache-Control": NO_STORE };
    if (
        posted &&
        matchesIfNoneMatch(request.headers.get("If-None-Match"), etag)
    ) {
        return new Response(null, { status: 304, headers: cacheHeaders });
    }
    const image = await loadImage();
    if (!image) {
        return imageNotFound();
    }
    return new Response(image.body, {
        headers: {
            // 画素までは確かめていないので、ブラウザに別の種類として解釈させない
            "Content-Type": "image/avif",
            "X-Content-Type-Options": "nosniff",
            "Content-Length": String(image.size),
            ...cacheHeaders,
        },
    });
};

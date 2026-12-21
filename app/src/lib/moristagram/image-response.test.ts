import { describe, expect, test, vi } from "vite-plus/test";
import {
    imageNotFound,
    matchesIfNoneMatch,
    respondWithImage,
    type StoredImage,
} from "./image-response";

const SHA256 =
    "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08";
const ETAG = `"${SHA256}"`;

/** R2 の画像の代わり。読まれた回数を数える */
const storedImage = () => {
    const bytes = new Uint8Array([0, 0, 0, 28, 102, 116, 121, 112]);
    const loadImage = vi.fn(async (): Promise<StoredImage | null> => ({
        body: new Blob([bytes]).stream(),
        size: bytes.length,
    }));
    return { bytes, loadImage };
};

const requestWith = (headers: Record<string, string> = {}) =>
    new Request("https://moripath.example/api/moristagram/images/x", {
        headers,
    });

describe("respondWithImage", () => {
    test("投稿済みの画像は、ブラウザにだけ長く残させ、ETag を付ける", async () => {
        const { bytes, loadImage } = storedImage();
        const response = await respondWithImage({
            request: requestWith(),
            post: { status: "posted", image_sha256: SHA256 },
            loadImage,
        });
        expect(response.status).toBe(200);
        expect(Object.fromEntries(response.headers)).toEqual({
            "cache-control": "private, max-age=31536000, immutable",
            etag: ETAG,
            "content-type": "image/avif",
            "content-length": String(bytes.length),
            "x-content-type-options": "nosniff",
        });
        expect(new Uint8Array(await response.arrayBuffer())).toEqual(bytes);
    });

    test.each([
        ["同じ ETag", ETAG],
        ["弱い ETag", `W/${ETAG}`],
        ["一覧の中の 1 つ", `"other", ${ETAG}`],
        ["*", "*"],
    ])(
        "投稿済みで If-None-Match が当たる (%s) なら、R2 を読まずに 304 を返す",
        async (_, header) => {
            const { loadImage } = storedImage();
            const response = await respondWithImage({
                request: requestWith({ "If-None-Match": header }),
                post: { status: "posted", image_sha256: SHA256 },
                loadImage,
            });
            expect(response.status).toBe(304);
            expect(response.body).toBeNull();
            expect(response.headers.get("ETag")).toBe(ETAG);
            expect(response.headers.get("Cache-Control")).toBe(
                "private, max-age=31536000, immutable",
            );
            expect(loadImage).not.toHaveBeenCalled();
        },
    );

    test("If-None-Match が違えば、画像をそのまま返す", async () => {
        const { loadImage } = storedImage();
        const response = await respondWithImage({
            request: requestWith({ "If-None-Match": '"other"' }),
            post: { status: "posted", image_sha256: SHA256 },
            loadImage,
        });
        expect(response.status).toBe(200);
        expect(loadImage).toHaveBeenCalledOnce();
    });

    test("下書きは残させず、ETag も付けず、If-None-Match があっても 304 にしない", async () => {
        const { loadImage } = storedImage();
        const response = await respondWithImage({
            request: requestWith({ "If-None-Match": ETAG }),
            post: { status: "draft", image_sha256: SHA256 },
            loadImage,
        });
        expect(response.status).toBe(200);
        expect(response.headers.get("Cache-Control")).toBe("private, no-store");
        expect(response.headers.has("ETag")).toBe(false);
    });

    test("画像が R2 に無ければ、見られないときと同じ 404 にする", async () => {
        const response = await respondWithImage({
            request: requestWith(),
            post: { status: "posted", image_sha256: SHA256 },
            loadImage: async () => null,
        });
        const notFound = imageNotFound();
        expect(response.status).toBe(404);
        expect(Object.fromEntries(response.headers)).toEqual(
            Object.fromEntries(notFound.headers),
        );
        expect(response.headers.get("Cache-Control")).toBe("private, no-store");
        expect(response.body).toBeNull();
    });
});

describe("matchesIfNoneMatch", () => {
    test("無い・空・違う値は当たらない", () => {
        expect(matchesIfNoneMatch(null, ETAG)).toBe(false);
        expect(matchesIfNoneMatch("", ETAG)).toBe(false);
        // 引用符の無い値は ETag の形ではない
        expect(matchesIfNoneMatch(SHA256, ETAG)).toBe(false);
    });
});

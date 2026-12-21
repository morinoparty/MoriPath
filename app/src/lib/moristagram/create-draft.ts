import { env } from "cloudflare:workers";
import { verifyCaptureToken } from "./capture-token";
import { parseDraftMeta } from "./draft-meta";
import { readAvifSize } from "./read-avif-size";
import { storeDraft } from "./store-draft";

// 画像の上限 (500 x 1000)。mod は余裕を見て 490,000 byte 以下を目指す
const MAX_IMAGE_BYTES = 500_000;
// 画像に meta と multipart の区切りを足した、本文全体の上限
const MAX_REQUEST_BYTES = 600_000;

const errorResponse = (status: number, error: string): Response =>
    Response.json({ error }, { status });

/** 本文を読み込む前に断れるよう、Content-Length だけで大きさを確かめる。無いときも断る */
const isWithinRequestLimit = (request: Request): boolean => {
    const contentLength = request.headers.get("content-length");
    return contentLength !== null && Number(contentLength) <= MAX_REQUEST_BYTES;
};

/** mod から届いた画像を、撮影トークンの情報と一緒に下書きとして保存する */
export const createDraft = async (request: Request): Promise<Response> => {
    if (!isWithinRequestLimit(request)) {
        return errorResponse(413, "payload_too_large");
    }

    const verified = await verifyCaptureToken(
        request.headers.get("authorization"),
        JSON.parse(env.MORISTAGRAM_JWKS),
    );
    if (!verified.ok) {
        return errorResponse(401, verified.error);
    }
    const { token } = verified;

    const { success } = await env.MORISTAGRAM_RATE_LIMIT.limit({
        key: token.sub,
    });
    if (!success) {
        return errorResponse(429, "rate_limited");
    }

    // multipart として読めない本文は、項目が無いのと同じに扱う
    const form = await request.formData().catch(() => null);
    const imageFile = form?.get("image");
    const metaJson = form?.get("meta");
    if (!(imageFile instanceof File) || typeof metaJson !== "string") {
        return errorResponse(400, "invalid_request");
    }
    if (imageFile.size > MAX_IMAGE_BYTES) {
        return errorResponse(413, "payload_too_large");
    }
    const image = new Uint8Array(await imageFile.arrayBuffer());
    const imageSize = readAvifSize(image);
    if (!imageSize) {
        return errorResponse(415, "unsupported_image");
    }
    const meta = parseDraftMeta(metaJson);
    if (
        !meta ||
        meta.width !== imageSize.width ||
        meta.height !== imageSize.height
    ) {
        return errorResponse(400, "invalid_request");
    }

    const result = await storeDraft(
        env.MORISTAGRAM_DB,
        env.MORISTAGRAM_IMAGES,
        {
            token,
            meta,
            image,
        },
    );
    if (result === "draft_discarded" || result === "image_mismatch") {
        return errorResponse(409, result);
    }
    const id = token.jti;
    return Response.json(
        {
            id,
            url: `${new URL(request.url).origin}/moristagram/post?id=${id}`,
        },
        { status: result === "created" ? 201 : 200 },
    );
};

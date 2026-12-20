import { env } from "cloudflare:workers";
import { createFileRoute } from "@tanstack/react-router";
import { getAuth } from "../../../../lib/auth";
import { isAuthServerUnavailable } from "../../../../lib/auth-server-unavailable";
import { getPlayerUuid } from "../../../../lib/moristagram/player-uuid";
import {
    findPost,
    imageKeyOf,
    type PostRow,
} from "../../../../lib/moristagram/post-row";

/** 投稿済みならサインイン中の全員、下書きなら本人だけが見られる */
const canView = async (post: PostRow, headers: Headers): Promise<boolean> =>
    post.status === "posted" ||
    (post.status === "draft" &&
        post.player_uuid === (await getPlayerUuid(headers)));

/** もりスタグラムの画像を返す。見られない理由 (無い・他人の下書き・サインインしていない) は区別しない */
const serveImage = async (request: Request, id: string): Promise<Response> => {
    const notFound = () => new Response(null, { status: 404 });
    const auth = await getAuth();
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) {
        return notFound();
    }
    const post = await findPost(env.MORISTAGRAM_DB, id);
    if (!post || !(await canView(post, request.headers))) {
        return notFound();
    }
    const image = await env.MORISTAGRAM_IMAGES.get(imageKeyOf(id));
    if (!image) {
        return notFound();
    }
    return new Response(image.body, {
        headers: {
            // 画素までは確かめていないので、ブラウザに別の種類として解釈させない
            "Content-Type": "image/avif",
            "X-Content-Type-Options": "nosniff",
            "Content-Length": String(image.size),
            // 見られるかはサインインで決まるため、共有のキャッシュには残さない
            "Cache-Control": "private, no-store",
        },
    });
};

export const Route = createFileRoute("/api/moristagram/images/$id")({
    server: {
        handlers: {
            GET: async ({ request, params }) => {
                try {
                    return await serveImage(request, params.id);
                } catch (error) {
                    if (isAuthServerUnavailable(error)) {
                        return new Response(null, { status: 503 });
                    }
                    throw error;
                }
            },
        },
    },
});

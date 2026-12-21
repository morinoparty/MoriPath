import { env } from "cloudflare:workers";
import { createFileRoute } from "@tanstack/react-router";
import { getAuth } from "../../../../lib/auth";
import { isAuthServerUnavailable } from "../../../../lib/auth-server-unavailable";
import {
    imageNotFound,
    respondWithImage,
} from "../../../../lib/moristagram/image-response";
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

/**
 * もりすたぐらむの画像を返す。見られない理由 (無い・他人の下書き・サインインしていない) は区別しない。
 * 304 も、サインインと見てよいかを確かめたあとにだけ返す
 */
const serveImage = async (request: Request, id: string): Promise<Response> => {
    const auth = await getAuth();
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) {
        return imageNotFound();
    }
    const post = await findPost(env.MORISTAGRAM_DB, id);
    if (!post || !(await canView(post, request.headers))) {
        return imageNotFound();
    }
    return respondWithImage({
        request,
        post,
        loadImage: () => env.MORISTAGRAM_IMAGES.get(imageKeyOf(id)),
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

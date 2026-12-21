import { createFileRoute } from "@tanstack/react-router";
import { createDraft } from "../../../lib/moristagram/create-draft";

// Cookie ではなく撮影トークンで認証するため、サインインは求めない
export const Route = createFileRoute("/api/moristagram/drafts")({
    server: {
        handlers: {
            POST: async ({ request }) => {
                try {
                    return await createDraft(request);
                } catch (error) {
                    // mod は 5xx なら同じトークンと画像で送り直す
                    console.error("下書きを保存できませんでした:", error);
                    return Response.json(
                        { error: "internal_error" },
                        { status: 500 },
                    );
                }
            },
        },
    },
});

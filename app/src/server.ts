import { env } from "cloudflare:workers";
import handler from "@tanstack/react-start/server-entry";
import { deleteExpiredDrafts } from "./lib/moristagram/delete-expired-drafts";

// Worker の入口。画面と API は TanStack Start に任せ、定期処理だけをここで足す
export default {
    fetch: (request) => handler.fetch(request),
    // cloudflare.config.ts の triggers で 1 時間ごとに呼ばれる
    scheduled: () =>
        deleteExpiredDrafts(env.MORISTAGRAM_DB, env.MORISTAGRAM_IMAGES),
} satisfies ExportedHandler;

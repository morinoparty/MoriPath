import { describe, expect, test } from "vite-plus/test";
import {
    buildNotificationForm,
    type PostNotification,
    PREVIEW_IMAGE_PREFIX,
} from "./post-notification";

const notification: PostNotification = {
    postUrl: "https://example.com/moristagram/1",
    playerName: "_NIKOMARU",
    caption: "きれい",
    stationName: "もりもと",
    previewImage: `${PREVIEW_IMAGE_PREFIX}4AAQ`,
};

const payloadOf = (form: FormData) =>
    JSON.parse(form.get("payload_json") as string);

describe("Discord への通知", () => {
    test("送り主の名前とロゴを付け、誰にもメンションを飛ばさない", () => {
        expect(payloadOf(buildNotificationForm(notification))).toMatchObject({
            username: "もりぱす / もりすたぐらむ",
            avatar_url: "https://example.com/icons/icon-maskable-512.png",
            allowed_mentions: { parse: [] },
        });
    });

    test("お知らせの文にカードの画像を添え、投稿へのボタンを付ける", async () => {
        const form = buildNotificationForm(notification);
        expect(payloadOf(form).components).toMatchObject([
            {
                content: String.raw`**\_NIKOMARU** さんから、もりすたぐらむにあたらしい投稿がありました！`,
            },
            { items: [{ media: { url: "attachment://moristagram.jpg" } }] },
            { components: [{ url: notification.postUrl }] },
        ]);
        const file = form.get("files[0]") as File;
        expect(file.name).toBe("moristagram.jpg");
        expect(file.type).toBe("image/jpeg");
        expect([...new Uint8Array(await file.arrayBuffer())]).toEqual([
            0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10,
        ]);
    });

    test("カードが無ければ文字で伝え、Discord の装飾やリンクにしない", () => {
        const form = buildNotificationForm({
            ...notification,
            caption: "[ここ](https://example.com) **太字** #夕日",
            previewImage: undefined,
        });
        expect(payloadOf(form).components[0].content).toBe(
            [
                String.raw`**\_NIKOMARU** さんから、もりすたぐらむにあたらしい投稿がありました！`,
                String.raw`\[ここ\]\(https://example.com\) \*\*太字\*\* \#夕日`,
                "-# 📍 もりもと",
            ].join("\n"),
        );
        expect(form.has("files[0]")).toBe(false);
    });

    test("名前・本文・場所が無くても送れる", () => {
        const form = buildNotificationForm({
            postUrl: notification.postUrl,
            playerName: null,
            caption: null,
            stationName: null,
        });
        expect(payloadOf(form).components[0].content).toBe(
            "もりすたぐらむにあたらしい投稿がありました！",
        );
    });
});

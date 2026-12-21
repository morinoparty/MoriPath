import { blurhashPlaceholderUrl } from "@/lib/moristagram/blurhash";
import type {
    PublishedPost,
    PublishedPostSummary,
} from "@/lib/moristagram/published-post";
import { samplePlayers } from "./sample-players";

/** 空・地面の 2 色で描いた、スクリーンショットの代わりの画像 */
const sceneImage = (sky: string, ground: string, width = 16, height = 9) =>
    `data:image/svg+xml,${encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"><path fill="${sky}" d="M0 0h${width}v${height}H0z"/><path fill="${ground}" d="M0 ${height * 0.65}h${width}v${height}H0z"/></svg>`,
    )}`;

/** 中身の無い透明な画像。画像が届く前の blurhash のぼかしを見せる */
export const transparentImage = `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 9"/>`,
)}`;

/** 新しい順の投稿 (一覧の 1 ページ) */
export const samplePublishedPosts: PublishedPostSummary[] = [
    {
        id: "0b8f6f0e-6f3c-4b57-9d51-1f5b4c1c9a10",
        player: samplePlayers.nikomaru,
        postedAt: 1_797_840_000,
        imageUrl: sceneImage("#f6a96b", "#3d6b4f"),
        width: 1920,
        height: 1080,
        // 本物と同じく、サーバーが blurhash から作る下絵
        placeholderUrl: blurhashPlaceholderUrl(
            "LhFs[cWUjUo#_NaxbLj?%OkEf5ad",
            1920,
            1080,
        ),
        caption:
            "夕日がきれいだった！みんなで駅前に集合して、そのまま海まで歩きました #夕焼け #もりのパーティ",
        place: { stationName: "もりもと駅", townLabel: "もりもと" },
    },
    {
        id: "7c1d2e3f-4a5b-4c6d-8e7f-9a0b1c2d3e4f",
        player: samplePlayers.chocolatt,
        postedAt: 1_797_820_000,
        imageUrl: sceneImage("#9fd3ff", "#e8e8e8", 9, 16),
        width: 1080,
        height: 1920,
        placeholderUrl: blurhashPlaceholderUrl(
            "LEHV6nWB2yk8pyo0adR*.7kCMdnj",
            1080,
            1920,
        ),
        caption: null,
        place: null,
    },
    {
        id: "2f3e4d5c-6b7a-4980-a1b2-c3d4e5f6a7b8",
        player: samplePlayers.kina1120,
        postedAt: 1_797_700_000,
        imageUrl: sceneImage("#283a6b", "#1f2a24"),
        width: 1920,
        height: 1080,
        placeholderUrl: blurhashPlaceholderUrl(
            "LEHV6nWB2yk8pyo0adR*.7kCMdnj",
            1920,
            1080,
        ),
        caption: "夜の神森",
        place: {
            stationName: "とても長い名前の、海の見える丘の上の駅",
            townLabel: null,
        },
    },
];

/** 詳細の投稿。場所・座標・シェーダー・一緒にいた人をすべて載せている */
export const samplePublishedPost: PublishedPost = {
    ...samplePublishedPosts[0],
    // 投稿する少し前に撮っている
    capturedAt: samplePublishedPosts[0].postedAt - 900,
    server: "main",
    companions: [
        samplePlayers.chocolatt,
        samplePlayers.kina1120,
        samplePlayers.tututututu201,
    ],
    shader: { pack: "ComplementaryReimagined_r5.6", profile: "High" },
    coordinates: { world: "world", x: 120, y: 64, z: -35 },
};

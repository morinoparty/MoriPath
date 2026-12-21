import { blurhashPlaceholderUrl } from "@/lib/moristagram/blurhash";
import type {
    PublishedPost,
    PublishedPostSummary,
} from "@/lib/moristagram/published-post";
import type { RelatedPost } from "@/lib/moristagram/related-posts";
import type { FeedPostItem } from "@/routes/_signed_in/moristagram/-types/feed";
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
        crop: null,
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
        crop: null,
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
        // 4:5 に切り抜いた投稿。一覧でも詳細でも、範囲の中だけを見せる
        crop: { x: 528, y: 0, width: 864, height: 1080 },
    },
];

// 一覧の投稿に添えるいいね。いいねした・していない・まだ誰もいいねしていない、の順
const sampleLikes = [
    { count: 12, liked: true },
    { count: 3, liked: false },
    { count: 0, liked: false },
];

/** 一覧の 1 ページ。投稿ごとに、いいねの数と見ている人がいいねしたかを添える */
export const sampleFeedPosts: FeedPostItem[] = samplePublishedPosts.map(
    (post, index) => ({
        ...post,
        likes: sampleLikes[index] ?? { count: 0, liked: false },
        likesReadAt: 0,
    }),
);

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

// ほかの写真で使う、比率の違う写真 (幅, 高さ, 空, 地面)
const relatedScenes: [number, number, string, string][] = [
    [1080, 1620, "#f6c28b", "#6b4f3d"],
    [1920, 1080, "#9fd3ff", "#3d6b4f"],
    [1080, 1080, "#ffd6e0", "#7a9e7e"],
    [1920, 1080, "#283a6b", "#1f2a24"],
    [1080, 1350, "#c2e8ff", "#e8e8e8"],
    [1920, 1080, "#ffb38a", "#2f4f4f"],
    [1440, 1080, "#b0e0e6", "#556b2f"],
    [1080, 1620, "#ffe4b5", "#8b4513"],
    [1920, 1080, "#87ceeb", "#228b22"],
    [1080, 1080, "#dda0dd", "#4b0082"],
    [1920, 1080, "#f0e68c", "#6b8e23"],
    [1080, 1620, "#add8e6", "#2e8b57"],
    [1440, 1080, "#ffa07a", "#3d6b4f"],
    [1920, 1080, "#e0ffff", "#5f9ea0"],
    [1920, 1080, "#ffdab9", "#8fbc8f"],
];

/** 詳細の下に並べる、ほかの写真 15 枚。サーバーと同じく、並べる順に返す */
export const sampleRelatedPosts: RelatedPost[] = relatedScenes.map(
    ([width, height, sky, ground], index) => ({
        id: `5a5a5a5a-0000-4000-8000-${String(index).padStart(12, "0")}`,
        imageUrl: sceneImage(sky, ground, width / 120, height / 120),
        width,
        height,
        placeholderUrl: null,
        crop: null,
    }),
);

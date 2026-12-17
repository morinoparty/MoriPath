// JST は夏時間が無いので、UTC に 9 時間足すだけで JST の暦が求まる
const JST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** 時刻 (エポックミリ秒) が JST で何日目か。日付どうしの差を取るのに使う */
const jstDayNumber = (epochMs: number): number =>
    Math.floor((epochMs + JST_OFFSET_MS) / DAY_MS);

/** ISO 8601 の時刻をエポックミリ秒にする。読めなければ null */
const parseTime = (iso: string | null): number | null => {
    if (!iso) return null;
    const time = Date.parse(iso);
    return Number.isNaN(time) ? null : time;
};

/** はじめて来た日から今日までの日数 (JST の暦で数え、来た日を 1 日目とする)。分からなければ null */
export const daysSinceFirstSeen = (
    firstSeenAt: string | null,
    now: number,
): number | null => {
    const first = parseTime(firstSeenAt);
    if (first === null) return null;
    return Math.max(1, jstDayNumber(now) - jstDayNumber(first) + 1);
};

/**
 * 最後に来た日を「いま」「きょう」「きのう」「3日前」「2026/11/02」の形にする。
 * いまオンラインなら時刻より「いま」を優先する。分からなければ null
 */
export const formatLastSeen = (
    lastSeenAt: string | null,
    online: boolean,
    now: number,
): string | null => {
    if (online) return "いま";
    const last = parseTime(lastSeenAt);
    if (last === null) return null;
    const days = jstDayNumber(now) - jstDayNumber(last);
    if (days <= 0) return "きょう";
    if (days === 1) return "きのう";
    // 1 か月くらいまでは日数のほうが感覚に合うので、それより前だけ日付にする
    if (days < 31) return `${days}日前`;
    const date = new Date(last + JST_OFFSET_MS);
    return `${date.getUTCFullYear()}/${String(date.getUTCMonth() + 1).padStart(2, "0")}/${String(date.getUTCDate()).padStart(2, "0")}`;
};

/** シートの帯の色の候補。UUID ごとに 1 つ選び、同じ人はいつも同じ色にする */
export const playerBandTones = [
    "pink",
    "orange",
    "amber",
    "lime",
    "teal",
    "sky",
    "indigo",
    "purple",
] as const;

export type PlayerBandTone = (typeof playerBandTones)[number];

/** UUID から帯の色を選ぶ。ハイフンと大文字・小文字の違いでは変わらない */
export const pickPlayerBandTone = (playerId: string): PlayerBandTone => {
    const key = playerId.replaceAll("-", "").toLowerCase();
    let hash = 0;
    for (const char of key) {
        // 32bit に丸めた単純な文字列ハッシュ
        hash = (hash * 31 + char.charCodeAt(0)) | 0;
    }
    return playerBandTones[Math.abs(hash) % playerBandTones.length];
};

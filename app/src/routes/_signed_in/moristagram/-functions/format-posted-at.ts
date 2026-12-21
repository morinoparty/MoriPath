// Workers は UTC で動くため、サーバーとブラウザで同じ表示になるよう日本時間に固定する
const postedAtFormat = new Intl.DateTimeFormat("ja-JP", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "Asia/Tokyo",
});

/**
 * 投稿した時刻 (UNIX 秒) を日本時間の「2026/12/21 18:30」にする。
 * 相対表記 (「3分前」) は SSR とブラウザで食い違うため使わない
 */
export const formatPostedAt = (postedAt: number): string =>
    postedAtFormat.format(new Date(postedAt * 1000));

/** time 要素の dateTime に入れる ISO-8601 の時刻 */
export const postedAtIso = (postedAt: number): string =>
    new Date(postedAt * 1000).toISOString();

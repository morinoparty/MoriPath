// Workers は UTC で動くため、サーバーとブラウザで同じ表示になるよう日本時間に固定する
const postedAtFormat = new Intl.DateTimeFormat("ja-JP", {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "Asia/Tokyo",
});

/**
 * 投稿や撮影の時刻 (UNIX 秒) を日本時間の「12月22日 18:30」にする。
 * 区切りの文字は ICU の版で変わりうるため、数だけを取り出して組み立て、workerd とブラウザで食い違わないようにする。
 * 相対表記 (「3分前」) も SSR とブラウザで食い違うため使わない
 */
export const formatPostedAt = (postedAt: number): string => {
    const parts = postedAtFormat.formatToParts(new Date(postedAt * 1000));
    // 数の部分だけを、種類ごとに引けるようにする
    const valueOf = (type: Intl.DateTimeFormatPartTypes) =>
        parts.find((part) => part.type === type)?.value ?? "";
    return `${valueOf("month")}月${valueOf("day")}日 ${valueOf("hour")}:${valueOf("minute")}`;
};

/** time 要素の dateTime に入れる ISO-8601 の時刻 */
export const postedAtIso = (postedAt: number): string =>
    new Date(postedAt * 1000).toISOString();

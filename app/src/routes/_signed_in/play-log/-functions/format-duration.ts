/** プレイ時間 (分) を「3時間20分」「45分」の形にする。マスの説明に使う */
export const formatDuration = (minutes: number): string => {
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    if (hours === 0) return `${rest}分`;
    if (rest === 0) return `${hours}時間`;
    return `${hours}時間${rest}分`;
};

/** 数値と単位に分けた長さ。Stat の値と単位に入れる */
export interface DurationStat {
    value: number;
    unit: "時間" | "分";
}

/** 合計のプレイ時間を Stat に出す形にする。1 時間に満たなければ分で、それ以外は時間 (切り捨て) で出す */
export const toDurationStat = (minutes: number): DurationStat =>
    minutes < 60
        ? { value: minutes, unit: "分" }
        : { value: Math.floor(minutes / 60), unit: "時間" };

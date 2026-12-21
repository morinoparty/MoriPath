import { normalizeTag } from "../../../../lib/moristagram/caption-tags";
import { toDashedUuid } from "../../../../lib/uuid";

/** URL の値をどう扱うか。正規化した値と同じならそのまま、違えば正規化した URL に移し、できなければ見つからない */
export type FeedParamResolution =
    | { kind: "ok"; value: string }
    | { kind: "redirect"; value: string }
    | { kind: "notFound" };

const resolveWith =
    (normalize: (raw: string) => string | null) =>
    (raw: string): FeedParamResolution => {
        const value = normalize(raw);
        if (value === null) {
            return { kind: "notFound" };
        }
        return value === raw
            ? { kind: "ok", value }
            : { kind: "redirect", value };
    };

/** タグの一覧の URL のタグ (設計 7.12)。保存したタグと同じ正規化で確かめる */
export const resolveTagParam = resolveWith(normalizeTag);

/**
 * 撮影者の一覧の URL の UUID (設計 7.12)。ハイフンの有無と大文字小文字は問わず、保存と同じハイフン付きの小文字にする。
 * 統合版のプレイヤーは UUID のバージョンを持たないため、桁だけを見る
 */
export const resolvePlayerParam = resolveWith(toDashedUuid);

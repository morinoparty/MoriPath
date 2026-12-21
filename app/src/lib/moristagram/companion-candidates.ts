import type { CaptureToken } from "./capture-token";
import type { PostRow } from "./post-row";

/** 一緒にいた人の候補 1 人 */
export interface CompanionCandidate {
    uuid: string;
    /** 近くにいた人か。近くにいた人は最初から選んでおく */
    nearby: boolean;
}

/**
 * 保存する online 列。moripa-utils は nearby を含めて送るが、念のため nearby も足し、
 * 重なりと撮影者本人を除く
 */
export const onlineColumnOf = (
    token: Pick<CaptureToken, "sub" | "nearby" | "online">,
): string =>
    JSON.stringify(
        [...new Set([...token.online, ...token.nearby])].filter(
            (uuid) => uuid !== token.sub,
        ),
    );

/**
 * 一緒にいた人に選べる人。近くにいた人を先に、同じサーバーにいたほかの人をあとに並べる。
 * online 列の無かったころの行は '[]' なので、近くにいた人だけになる
 */
export const companionCandidatesOf = (
    row: Pick<PostRow, "nearby" | "online">,
): CompanionCandidate[] => {
    const nearby: string[] = JSON.parse(row.nearby);
    const online: string[] = JSON.parse(row.online);
    const nearbySet = new Set(nearby);
    return [
        ...nearby.map((uuid) => ({ uuid, nearby: true })),
        ...[...new Set(online)]
            .filter((uuid) => !nearbySet.has(uuid))
            .map((uuid) => ({ uuid, nearby: false })),
    ];
};

/** 選ばれた人が、みな候補 (近くか同じサーバーにいた人) か */
export const areCompanionCandidates = (
    row: Pick<PostRow, "nearby" | "online">,
    companions: readonly string[],
): boolean => {
    const candidates = new Set(
        companionCandidatesOf(row).map((candidate) => candidate.uuid),
    );
    return companions.every((uuid) => candidates.has(uuid));
};

import { describe, expect, test } from "vite-plus/test";
import {
    areCompanionCandidates,
    companionCandidatesOf,
    onlineColumnOf,
} from "./companion-candidates";

const POSTER = "f8b761ec-4a54-48eb-a040-c5604042bcc9";
const FRIEND = "389b1a68-f647-4dd0-a421-61b6c22fdebe";
const NEAR = "e31f4f1a-9c82-4f8b-b2af-8e1152719f73";
const FAR = "0c0ffee0-1111-4222-8333-444455556666";
const STRANGER = "0ebbb0bf-f0d1-41a6-ac80-ca9b2f6df883";

describe("onlineColumnOf", () => {
    test("online に nearby を足し、重なりと撮影者本人を除く", () => {
        expect(
            JSON.parse(
                onlineColumnOf({
                    sub: POSTER,
                    nearby: [FRIEND, NEAR],
                    online: [FAR, FRIEND, POSTER, FAR],
                }),
            ),
        ).toEqual([FAR, FRIEND, NEAR]);
    });
});

describe("companionCandidatesOf", () => {
    test("近くにいた人を先に、同じサーバーにいたほかの人をあとに並べる", () => {
        expect(
            companionCandidatesOf({
                nearby: JSON.stringify([NEAR, FRIEND]),
                online: JSON.stringify([FAR, FRIEND, NEAR]),
            }),
        ).toEqual([
            { uuid: NEAR, nearby: true },
            { uuid: FRIEND, nearby: true },
            { uuid: FAR, nearby: false },
        ]);
    });

    test("online の列が無かったころの行は、近くにいた人だけにする", () => {
        expect(
            companionCandidatesOf({
                nearby: JSON.stringify([FRIEND]),
                online: "[]",
            }),
        ).toEqual([{ uuid: FRIEND, nearby: true }]);
    });
});

describe("areCompanionCandidates", () => {
    const row = {
        nearby: JSON.stringify([FRIEND]),
        online: JSON.stringify([FRIEND, FAR]),
    };

    test("近くか同じサーバーにいた人なら選べる", () => {
        expect(areCompanionCandidates(row, [])).toBe(true);
        expect(areCompanionCandidates(row, [FRIEND, FAR])).toBe(true);
    });

    test("どちらにもいなかった人や撮影者本人は選べない", () => {
        expect(areCompanionCandidates(row, [FRIEND, STRANGER])).toBe(false);
        expect(areCompanionCandidates(row, [POSTER])).toBe(false);
    });
});

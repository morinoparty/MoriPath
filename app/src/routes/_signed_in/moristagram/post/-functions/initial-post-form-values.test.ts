import { describe, expect, test } from "vite-plus/test";
import { initialPostFormValues } from "./initial-post-form-values";

const FRIEND = "389b1a68-f647-4dd0-a421-61b6c22fdebe";
const NEAR = "e31f4f1a-9c82-4f8b-b2af-8e1152719f73";
const FAR = "0c0ffee0-1111-4222-8333-444455556666";

describe("initialPostFormValues", () => {
    test("近くにいた人だけを選び、同じサーバーにいただけの人は選ばない", () => {
        expect(
            initialPostFormValues({
                candidates: [
                    { id: FRIEND, name: "Chocolatt", nearby: true },
                    { id: NEAR, name: null, nearby: true },
                    { id: FAR, name: "kina1120", nearby: false },
                ],
            }),
        ).toEqual({
            caption: "",
            stationId: null,
            companions: [FRIEND, NEAR],
            showCoordinates: true,
            crop: null,
        });
    });

    test("候補がいなければ、誰も選ばない", () => {
        expect(initialPostFormValues({ candidates: [] }).companions).toEqual(
            [],
        );
    });
});

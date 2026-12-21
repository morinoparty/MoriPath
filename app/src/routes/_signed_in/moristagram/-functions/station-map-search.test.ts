import { describe, expect, test } from "vite-plus/test";
import type { StationDto } from "../../map/-functions/advance-railway-api";
import { stationMapSearchOf } from "./station-map-search";

const station = (over: Partial<StationDto>): StationDto => ({
    id: "s1",
    slug: "morimoto",
    name: "もりもと",
    world: "world",
    point: { x: 120.5, z: -340.2 },
    numberings: [],
    ...over,
});

describe("stationMapSearchOf", () => {
    test("投稿の駅を /map の駅ピンにする", () => {
        expect(
            stationMapSearchOf([station({})], {
                stationId: "s1",
                world: "world",
            }),
        ).toEqual({
            world: "minecraft_overworld",
            pin: "station:120,-341",
            label: "もりもと",
        });
    });

    test("無い駅・ワールドの違う駅はリンクにしない", () => {
        expect(
            stationMapSearchOf([station({})], {
                stationId: "s2",
                world: "world",
            }),
        ).toBeNull();
        expect(
            stationMapSearchOf([station({})], {
                stationId: "s1",
                world: "world_nether",
            }),
        ).toBeNull();
    });

    test("/map に無いワールドの駅はリンクにしない", () => {
        expect(
            stationMapSearchOf([station({ world: "custom" })], {
                stationId: "s1",
                world: "custom",
            }),
        ).toBeNull();
    });
});

import { expect, test } from "vite-plus/test";
import type { StationDto } from "../../../map/-functions/advance-railway-api";
import { nearestStations } from "./nearest-stations";

const station = (
    id: string,
    x: number,
    z: number,
    options: Partial<StationDto> = {},
): StationDto => ({
    id,
    slug: id,
    name: `${id}駅`,
    world: "world",
    point: { x, z },
    numberings: [],
    ...options,
});

test("同じワールドの駅を、水平距離の近い順に 5 件まで出す", () => {
    const stations = [
        station("far", 5000, 0),
        station("nether", 0, 0, { world: "world_nether" }),
        station("mrmt", 3, 4),
        station("a", 10, 0),
        station("b", 20, 0),
        station("c", 30, 0),
        station("d", 40, 0),
    ];
    const candidates = nearestStations(stations, {
        world: "world",
        x: 0,
        z: 0,
    });
    expect(candidates.map(({ id }) => id)).toEqual([
        "mrmt",
        "a",
        "b",
        "c",
        "d",
    ]);
    // 街の駅にだけ街の名前を添える
    expect(candidates[0]).toEqual({
        id: "mrmt",
        name: "mrmt駅",
        townLabel: "もりもと",
        distance: 5,
    });
    expect(candidates[1].townLabel).toBeNull();
});

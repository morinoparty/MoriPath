import { describe, expect, test } from "vite-plus/test";
import { describePostCoordinates } from "./post-coordinates";

const at = (world: string) => ({ world, x: 120, y: 64, z: -35 });

describe("describePostCoordinates", () => {
    test.each([
        ["world", "メインサーバー・オーバーワールド", "minecraft_overworld"],
        ["world_nether", "メインサーバー・ネザー", "minecraft_the_nether"],
        ["world_the_end", "メインサーバー・ジ・エンド", "minecraft_the_end"],
    ])("main の %s は、表示名と /map のピンにする", (world, label, worldId) => {
        expect(describePostCoordinates("main", at(world))).toEqual({
            position: "X 120 / Y 64 / Z -35",
            whereLabel: label,
            mapSearch: {
                world: worldId,
                pin: "point:120,-35",
                label: "撮影した場所",
            },
        });
    });

    test("main 以外のサーバーは /map に地図が無いため、リンクにしない", () => {
        expect(describePostCoordinates("res", at("world"))).toEqual({
            position: "X 120 / Y 64 / Z -35",
            whereLabel: "資源サーバー・オーバーワールド",
            mapSearch: null,
        });
    });

    test("知らないワールドは、サーバーの名前だけにしてリンクにしない", () => {
        expect(describePostCoordinates("main", at("event_world"))).toEqual({
            position: "X 120 / Y 64 / Z -35",
            whereLabel: "メインサーバー",
            mapSearch: null,
        });
    });

    test("知らないサーバーは、ID をそのまま名前にする", () => {
        expect(describePostCoordinates("event", at("world"))).toMatchObject({
            whereLabel: "event・オーバーワールド",
            mapSearch: null,
        });
    });
});

import type { StationDto } from "../../map/-functions/advance-railway-api";
import { mapPinSearch } from "../../map/-functions/map-pin-param";
import { toWorldId } from "../../map/-functions/world-id";

/** 投稿の駅を /map の駅ピンで開く search */
export type StationMapSearch = ReturnType<typeof mapPinSearch>;

/**
 * 投稿に選ばれた駅を AdvanceRailway の駅から探し、/map の駅ピンへの search にする。
 * 駅が無い・ワールドが違う・/map に無いワールドなら null (リンクにしない)
 */
export const stationMapSearchOf = (
    stations: readonly StationDto[],
    post: { stationId: string; world: string },
): StationMapSearch | null => {
    const station = stations.find(
        ({ id, world }) => id === post.stationId && world === post.world,
    );
    const worldId = station ? toWorldId(station.world) : null;
    return station && worldId
        ? mapPinSearch({
              world: worldId,
              type: "station",
              x: station.point.x,
              z: station.point.z,
              label: station.name,
          })
        : null;
};

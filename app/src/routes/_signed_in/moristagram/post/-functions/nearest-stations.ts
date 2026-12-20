import type { StationDto } from "../../../map/-functions/advance-railway-api";
import {
    towns,
    townSlugByStationSlug,
} from "../../../map/transit/-functions/town-stations";
import type { StationCandidate } from "../-types/post-draft";

// 候補に出す駅の数
const CANDIDATE_LIMIT = 5;

/**
 * 同じワールドの駅を、撮影した場所から近い順に並べた候補。
 * 乗換案内の findNearbyStations は地図のワールド ID で比べるため、Bukkit のワールド名のまま比べるこちらを使う
 */
export const nearestStations = (
    stations: readonly StationDto[],
    position: { world: string; x: number; z: number },
): StationCandidate[] =>
    stations
        .filter((station) => station.world === position.world)
        .map((station) => {
            const townSlug = townSlugByStationSlug[station.slug];
            return {
                id: station.id,
                name: station.name,
                townLabel: townSlug ? towns[townSlug].label : null,
                distance: Math.hypot(
                    station.point.x - position.x,
                    station.point.z - position.z,
                ),
            };
        })
        .sort((a, b) => a.distance - b.distance)
        .slice(0, CANDIDATE_LIMIT);

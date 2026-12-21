import type { PublishedPost } from "../../../../lib/moristagram/published-post";
import { getServerLabel } from "../../../../lib/server-labels";
import { mapPinSearch } from "../../map/-functions/map-pin-param";
import { toWorldId } from "../../map/-functions/world-id";
import { worldLabels } from "../../map/-functions/world-labels";

// /map が描いているのは、このサーバーの地図だけ
const MAP_SERVER_ID = "main";

// /map のピンに添える名前
const MAP_PIN_LABEL = "撮影した場所";

/** 詳細に出す撮影場所 */
export interface PostCoordinatesView {
    /** 「X 120 / Y 64 / Z -35」のようなブロック座標 */
    position: string;
    /** 「メインサーバー・オーバーワールド」。知らないワールドならサーバーの名前だけ */
    whereLabel: string;
    /** /map でその地点にピンを立てる search。地図のあるサーバーの、知っているワールドのときだけ */
    mapSearch: ReturnType<typeof mapPinSearch> | null;
}

/** 載せると選ばれた座標を、サーバーとワールドの表示名と /map へのリンク先にする */
export const describePostCoordinates = (
    server: string,
    coordinates: NonNullable<PublishedPost["coordinates"]>,
): PostCoordinatesView => {
    const { world, x, y, z } = coordinates;
    const serverLabel = getServerLabel(server);
    const worldId = toWorldId(world);
    return {
        // どの数がどの軸か分かるよう、軸の名前を添える
        position: `X ${x} / Y ${y} / Z ${z}`,
        // ワールドの名前だけではどのサーバーか分からないため、サーバーの名前を先に出す
        whereLabel: worldId
            ? `${serverLabel}・${worldLabels[worldId]}`
            : serverLabel,
        // ほかのサーバーの座標を main の地図で開かないよう、main のときだけリンクにする
        mapSearch:
            worldId && server === MAP_SERVER_ID
                ? mapPinSearch({
                      world: worldId,
                      type: "point",
                      x,
                      z,
                      label: MAP_PIN_LABEL,
                  })
                : null,
    };
};

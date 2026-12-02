// Leaflet は import 時に window を参照するため、このモジュールはクライアントでだけ lazy import する
import "../../../-components/world-map-canvas/leaflet.css";
import { useQuery } from "@tanstack/react-query";
import L from "leaflet";
import { Suspense, use, useEffect, useMemo, useState } from "react";
import { MapContainer, Polyline, TileLayer, useMap } from "react-leaflet";
import { css, sva } from "../../../../../../../styled-system/css";
import { createMinecraftCrs } from "../../../-components/world-map-canvas/create-minecraft-crs";
import { PortalMarker } from "../../../-components/world-map-canvas/portal-marker";
import { baseMarkersQueryOptions } from "../../../-functions/map-markers-query";
import {
    buildTileUrl,
    NATIVE_MAX_ZOOM,
    TILE_SIZE,
    toLatLng,
} from "../../../-functions/world-map-coords";
import type { Vec2, WorldId } from "../../../-types/world-map";
import {
    indexRailwayLines,
    traceRoutePath,
} from "../../-functions/trace-route-path";
import type { TransitStation } from "../../-types/transit";
import type { RoutePathPart } from "../../-types/transit-hero";

// 経路が収まるよう寄せるときの余白 (px)。背景のうち実際に見えている所に経路を収める。
// 上は戻るボタン (上から 48px) と、点の上に出す駅の札 (約 28px) のぶん。
// 下は背景に重なる出発・到着の枠 (94px) のぶん。札は点の上に出るので下には要らない
const FIT_PADDING_X = 32;
const FIT_PADDING_TOP = 84;
const FIT_PADDING_BOTTOM = 104;
// 長い経路も収まるよう、タイルの最小の縮尺 (0) よりさらに引けるようにする (タイルは縮めて使う)
const MIN_ZOOM = -6;
// 裏に敷くぼかした地図の拡大率。引いたときにワールドの外 (タイルの無い所) が見えても、
// 中央付近を拡げた地図で縁まで埋まるようにする
const BACKDROP_SCALE = 3;

// 表の地図と裏のぼかした地図を重ねる箱。地図どうしの重なり順をこの中に閉じ込める
const rootStyle = css({
    position: "relative",
    width: "full",
    height: "full",
    overflow: "hidden",
    isolation: "isolate",
});

// 裏に敷く地図。表と同じ位置・縮尺のまま拡大してぼかし、ワールドの縁の空白を地図の色で埋める
const backdropStyle = css({
    position: "absolute",
    inset: "0",
    zIndex: "0",
    transform: `scale(${BACKDROP_SCALE})`,
    // 拡大の前にぼかすので、見た目のぼかし幅は拡大率ぶん大きくなる。色味は表のタイルとそろえる
    filter: "blur(4px) contrast(0.8) brightness(1.2) grayscale(0.15) hue-rotate(-7deg)",
    pointerEvents: "none",
    "& .leaflet-container": {
        width: "full",
        height: "full",
        bg: "transparent",
    },
});

const mapStyle = css({
    position: "relative",
    zIndex: "1",
    width: "full",
    height: "full",
    // タイルが届くまでは下に敷いたグラデーションを見せる (Leaflet 既定の灰色の面を消す)
    "&.leaflet-container": {
        bg: "transparent",
        fontFamily: "inherit",
        fontSize: "inherit",
        lineHeight: "inherit",
        // 飾りの地図なので、つかむ形のカーソルを出さない
        cursor: "default",
    },
    // /map と同じく、ドット絵のタイルをぼかさず、原色を明るく柔らかくする
    "& .leaflet-tile": {
        imageRendering: "pixelated",
    },
    "& .leaflet-tile-container": {
        filter: "contrast(0.8) brightness(1.2) grayscale(0.15) hue-rotate(-7deg)",
    },
});

// 線の色はトークンで決めたいので、Leaflet の属性ではなくクラスで stroke を当てる (CSS が属性より優先される)
const lineStyle = sva({
    slots: ["casing", "rail", "walk"],
    base: {
        // 地図の上でも線が埋もれないよう、下に白い縁を引く
        casing: { stroke: "bg.panel" },
        // 色の無い路線はブランド色で引く
        rail: { stroke: "colorPalette.fg.accent" },
        walk: { stroke: "colorPalette.fg.muted" },
    },
});

// 出発・到着の目印。座標に丸を置き、その上に札を出す
const endpointStyle = sva({
    slots: ["root", "chip", "label", "dot"],
    base: {
        root: {
            position: "absolute",
            top: "0",
            left: "0",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "1",
            // 丸 (14px) の中心が座標に来るよう、全体を左右中央・下端から 7px 上へずらす
            transform: "translate(-50%, calc(-100% + 7px))",
            pointerEvents: "none",
        },
        chip: {
            display: "flex",
            alignItems: "center",
            gap: "1.5",
            paddingX: "2.5",
            paddingY: "1",
            borderRadius: "full",
            bg: "color-mix(in srgb, {colors.colorPalette.surface} 90%, transparent)",
            backdropFilter: "blur(8px)",
            color: "colorPalette.fg",
            fontSize: "13px",
            fontWeight: "bold",
            lineHeight: "1.4",
            whiteSpace: "nowrap",
        },
        label: {
            fontSize: "11px",
            color: "colorPalette.fg.muted",
        },
        dot: {
            width: "14px",
            height: "14px",
            borderRadius: "full",
            borderWidth: "3px",
            borderStyle: "solid",
            borderColor: "colorPalette.border.accent",
            bg: "bg.panel",
        },
    },
});

const Endpoint = ({ label, name }: { label: string; name: string }) => {
    const style = endpointStyle();
    return (
        <div className={style.root}>
            <span className={style.chip}>
                <span className={style.label}>{label}</span>
                {name}
            </span>
            <span className={style.dot} />
        </div>
    );
};

/** 経路 (無ければ出発と到着) がすべて収まるよう、地図の位置と縮尺を合わせる */
const FitRoute = ({ points }: { points: Vec2[] }) => {
    const map = useMap();
    // 座標の並びが変わったときだけ合わせ直す (配列は描くたびに作られるので文字列で比べる)
    const key = points.map(({ x, z }) => `${x},${z}`).join("|");
    useEffect(() => {
        if (points.length === 0) return;
        const bounds = L.latLngBounds(points.map(toLatLng));
        const fit = () => {
            // 背景の高さが変わっても Leaflet は気づかないので、大きさを測り直してから合わせる
            map.invalidateSize({ animate: false });
            // 飾りの地図なので、動かす様子は見せずにすぐ切り替える
            // 背景がとても低いときに余白が背景より大きくならないよう、高さの 3 割までに抑える
            // (余白の方が大きいと Leaflet が縮尺を決められず、経路の一部しか映らない)
            const { y: height } = map.getSize();
            const top = Math.min(FIT_PADDING_TOP, height * 0.3);
            const bottom = Math.min(FIT_PADDING_BOTTOM, height * 0.3);
            map.fitBounds(bounds, {
                paddingTopLeft: [FIT_PADDING_X, top],
                paddingBottomRight: [FIT_PADDING_X, bottom],
                maxZoom: NATIVE_MAX_ZOOM,
                animate: false,
            });
        };
        fit();
        // 背景の高さは画面や入力中かどうかで変わるので、変わるたびに合わせ直す
        const observer = new ResizeObserver(fit);
        observer.observe(map.getContainer());
        return () => observer.disconnect();
        // points は key と同じ内容なので、key だけで十分
        // oxlint-disable-next-line react-hooks/exhaustive-deps -- 配列の同一性ではなく中身 (key) で合わせ直す
    }, [map, key]);
    return null;
};

/** 裏のぼかした地図を、表の地図と同じ位置・縮尺に合わせ続ける */
const SyncBackdrop = ({ backdrop }: { backdrop: L.Map | null }) => {
    const map = useMap();
    useEffect(() => {
        if (!backdrop) return;
        const sync = () => {
            // 背景の大きさが変わったときも、裏の地図に測り直させてから合わせる
            backdrop.invalidateSize({ animate: false });
            backdrop.setView(map.getCenter(), map.getZoom(), {
                animate: false,
            });
        };
        sync();
        // fitBounds や大きさの変化で表の地図が動くたびに追いかける
        map.on("moveend zoomend resize", sync);
        return () => {
            map.off("moveend zoomend resize", sync);
        };
    }, [map, backdrop]);
    return null;
};

/** 経路の線。届いた経路から引き、地図もその線が収まるよう合わせ直す */
const RouteLines = ({
    path,
    endpoints,
    worldId,
}: {
    path: Promise<RoutePathPart[] | null> | RoutePathPart[] | null;
    endpoints: Vec2[];
    worldId: WorldId;
}) => {
    const resolved = path instanceof Promise ? use(path) : path;
    // 線路の形は /map と同じ squaremap の路線から引く (/map を開いていればキャッシュがそのまま使える)。
    // 届くまで・取れないときは、駅と駅をまっすぐ結ぶ
    const { data: markers } = useQuery(baseMarkersQueryOptions(worldId));
    const byPair = useMemo(
        () => indexRailwayLines(markers?.railwayLines ?? []),
        [markers],
    );
    const parts = useMemo(
        () => (resolved ? traceRoutePath(resolved, byPair) : null),
        [resolved, byPair],
    );
    const style = lineStyle();
    const points = parts
        ? [...endpoints, ...parts.flatMap((part) => part.points)]
        : endpoints;
    return (
        <>
            <FitRoute points={points} />
            {parts?.map((part, index) => {
                const positions = part.points.map(toLatLng);
                // 区間は並び替わらず、位置だけで区別できる
                const key = index;
                return part.kind === "walk" ? (
                    <Polyline
                        key={key}
                        positions={positions}
                        pathOptions={{
                            className: style.walk,
                            weight: 4,
                            dashArray: "2 8",
                            lineCap: "round",
                            interactive: false,
                        }}
                    />
                ) : (
                    <Polyline
                        key={key}
                        positions={positions}
                        pathOptions={{
                            className: style.casing,
                            weight: 10,
                            lineCap: "round",
                            lineJoin: "round",
                            interactive: false,
                        }}
                    />
                );
            })}
            {/* 縁の上に色の線を重ねる (縁を先にすべて引き、乗りかえの所で線が縁に切られないようにする) */}
            {parts?.map((part, index) =>
                part.kind === "rail" ? (
                    <Polyline
                        // oxlint-disable-next-line react/no-array-index-key -- 区間の順番は変わらない
                        key={index}
                        positions={part.points.map(toLatLng)}
                        pathOptions={{
                            // 路線の色があればその色、無ければクラスのブランド色で引く
                            ...(part.color
                                ? { color: part.color }
                                : { className: style.rail }),
                            weight: 5,
                            lineCap: "round",
                            lineJoin: "round",
                            interactive: false,
                        }}
                    />
                ) : null,
            )}
        </>
    );
};

export interface RouteHeroMapProps {
    /** squaremap の公開 URL (末尾スラッシュなし) */
    baseUrl: string;
    worldId: WorldId;
    from: TransitStation;
    to: TransitStation;
    path: Promise<RoutePathPart[] | null> | RoutePathPart[] | null;
}

/**
 * 見出しの背景に敷く、経路全体が収まる地図。眺めるだけの飾りなので、
 * ドラッグ・ズーム・キーボード操作はすべて止め、ページのスクロールを奪わない
 */
export const RouteHeroMap = ({
    baseUrl,
    worldId,
    from,
    to,
    path,
}: RouteHeroMapProps) => {
    // CRS は地図の生成時にしか渡せないので 1 度だけ作る
    const crs = useMemo(() => createMinecraftCrs(), []);
    // 裏の地図は別の Leaflet の地図なので、CRS も別に持つ
    const backdropCrs = useMemo(() => createMinecraftCrs(), []);
    // 表の地図から位置を合わせるため、裏の地図の Leaflet インスタンスを持っておく
    const [backdrop, setBackdrop] = useState<L.Map | null>(null);
    const endpoints = [from.point, to.point];
    const tileUrl = buildTileUrl(baseUrl, worldId);
    return (
        <div className={rootStyle}>
            {/* ワールドの縁の空白を埋める飾りなので、読み上げない (MapContainer は aria 属性を渡さないので外側の箱で隠す) */}
            <div className={backdropStyle} aria-hidden>
                <MapContainer
                    key={`backdrop-${worldId}`}
                    ref={setBackdrop}
                    crs={backdropCrs}
                    center={toLatLng(from.point)}
                    zoom={NATIVE_MAX_ZOOM}
                    minZoom={MIN_ZOOM}
                    maxZoom={NATIVE_MAX_ZOOM}
                    zoomSnap={0}
                    zoomControl={false}
                    attributionControl={false}
                    dragging={false}
                    touchZoom={false}
                    scrollWheelZoom={false}
                    doubleClickZoom={false}
                    boxZoom={false}
                    keyboard={false}
                >
                    <TileLayer
                        url={tileUrl}
                        tileSize={TILE_SIZE}
                        minZoom={MIN_ZOOM}
                        maxZoom={NATIVE_MAX_ZOOM}
                        minNativeZoom={0}
                        maxNativeZoom={NATIVE_MAX_ZOOM}
                        noWrap
                    />
                </MapContainer>
            </div>
            <MapContainer
                // CRS とタイルはワールドごとなので、ワールドが変わったときだけ作り直す
                key={worldId}
                className={mapStyle}
                crs={crs}
                center={toLatLng(from.point)}
                zoom={NATIVE_MAX_ZOOM}
                minZoom={MIN_ZOOM}
                maxZoom={NATIVE_MAX_ZOOM}
                // 経路の長さに合わせてちょうどよく収まるよう、縮尺を細かく選べるようにする
                zoomSnap={0.25}
                zoomControl={false}
                attributionControl={false}
                dragging={false}
                touchZoom={false}
                scrollWheelZoom={false}
                doubleClickZoom={false}
                boxZoom={false}
                keyboard={false}
            >
                <SyncBackdrop backdrop={backdrop} />
                <TileLayer
                    url={tileUrl}
                    tileSize={TILE_SIZE}
                    minZoom={MIN_ZOOM}
                    maxZoom={NATIVE_MAX_ZOOM}
                    // 0 より引いたときは、いちばん粗いタイルを縮めて使う
                    minNativeZoom={0}
                    maxNativeZoom={NATIVE_MAX_ZOOM}
                    noWrap
                />
                {/* 経路が届くまでは出発と到着が収まるように合わせておく */}
                <Suspense fallback={<FitRoute points={endpoints} />}>
                    <RouteLines
                        path={path}
                        endpoints={endpoints}
                        worldId={worldId}
                    />
                </Suspense>
                <PortalMarker position={from.point}>
                    <Endpoint label="出発" name={from.name} />
                </PortalMarker>
                <PortalMarker position={to.point} zIndexOffset={1}>
                    <Endpoint label="到着" name={to.name} />
                </PortalMarker>
            </MapContainer>
        </div>
    );
};

export default RouteHeroMap;

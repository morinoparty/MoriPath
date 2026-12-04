import { useMatches } from "@tanstack/react-router";
import type { RouteLayout } from "../types/route-layout";

/**
 * 描画中のページの staticData を、親から子の順に重ねて返す。
 * useLocation は移動を始めた時点で次の URL になるが、matches は前のページを出している間は前のままなので、
 * 背景やタブの選択が表示中の中身と同時に切り替わる
 */
export const useRouteLayout = (): RouteLayout => {
    const layouts = useMatches({
        select: (matches) => matches.map((match) => match.staticData),
    });
    // 子のルートの指定ほど優先する
    return Object.assign({}, ...layouts);
};

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getAllShops } from "../../routes/_signed_in/shop/-functions/quickshop-api";
import { toDashedUuid } from "../uuid";

const inputSchema = z.object({
    // UUID の形でなければ数えずに弾く
    id: z
        .string()
        .transform((value) => toDashedUuid(value))
        .pipe(z.string()),
});

/**
 * プレイヤーが持っているお店の数。お店の一覧は公開 API で、/shop と同じキャッシュを使う。
 * 取れなければ null (シートではお店の欄を出さない)
 */
export const getPlayerShopCount = createServerFn()
    .validator(inputSchema)
    .handler(async ({ data }): Promise<number | null> => {
        try {
            const { shops } = await getAllShops();
            return shops.filter(
                (shop) => shop.owner && toDashedUuid(shop.owner) === data.id,
            ).length;
        } catch (error) {
            console.warn("お店の数を取得できません:", error);
            return null;
        }
    });

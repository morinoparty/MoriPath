import { z } from "zod";
import { isBlurhash } from "./blurhash";

// 受け付ける画像の一辺 (px)
const MIN_IMAGE_SIDE = 16;
const MAX_IMAGE_SIDE = 1920;

// mod がどちらの数え方で切っても通るよう、長さはサロゲートペアを 1 文字として数える
const textUpTo = (maxLength: number) =>
    z.string().refine((value) => [...value].length <= maxLength);

const imageSideSchema = z.int().min(MIN_IMAGE_SIDE).max(MAX_IMAGE_SIDE);

/** アップロードの meta。mod の自己申告なので、形だけを確かめる */
const draftMetaSchema = z.object({
    version: z.literal(1),
    width: imageSideSchema,
    height: imageSideSchema,
    blurhash: z.string().refine(isBlurhash),
    shader: z.discriminatedUnion("state", [
        z.object({
            state: z.literal("on"),
            pack: textUpTo(100).nullable(),
            profile: textUpTo(200).nullable(),
        }),
        // シェーダーが無いか、分からないときは、名前も無い
        z.object({
            state: z.enum(["off", "unknown"]),
            pack: z.null(),
            profile: z.null(),
        }),
    ]),
    client: z.object({
        mod: z.string().min(1).max(64),
        minecraft: z.string().min(1).max(64),
    }),
});

export type DraftMeta = z.infer<typeof draftMetaSchema>;

/** meta の JSON 文字列を読む。JSON でないか、形が違えば null */
export const parseDraftMeta = (json: string): DraftMeta | null => {
    try {
        return draftMetaSchema.parse(JSON.parse(json));
    } catch {
        return null;
    }
};

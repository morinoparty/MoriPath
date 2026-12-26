import { z } from "zod";
import { postCropSchema } from "../../../../../lib/moristagram/post-crop";
import { PREVIEW_IMAGE_PREFIX } from "../../../../../lib/moristagram/post-notification";

/** 本文の最大文字数。一覧で数行に収まる、ひとことの長さにする */
export const MAX_CAPTION_LENGTH = 80;

// 通知用の画像 (data URL) の最大文字数。幅 1200 px のカードの JPEG が十分に収まる大きさ
const MAX_PREVIEW_IMAGE_LENGTH = 8_000_000;

/** 本文の文字数。前後の空白を除き、絵文字なども 1 文字と数える */
export const countCaption = (caption: string) => [...caption.trim()].length;

/** 投稿のサーバー関数に渡す値 */
export const publishInputSchema = z.object({
    id: z.string(),
    caption: z
        .string()
        .trim()
        .refine((value) => countCaption(value) <= MAX_CAPTION_LENGTH),
    stationId: z.string().nullable(),
    /** 一緒にいた人の UUID */
    companions: z.array(z.string()),
    /** 座標を載せるか。シェーダーは選べないので受け取らない */
    showCoordinates: z.boolean(),
    /** 見せる範囲 (元の画像の px)。null なら画像全体。画像に収まるかなどは投稿するときに確かめる */
    crop: postCropSchema.nullable(),
    /** Discord の通知に載せる、写真入りのカード。ブラウザで作れなかったときは無い */
    previewImage: z
        .string()
        .startsWith(PREVIEW_IMAGE_PREFIX)
        .max(MAX_PREVIEW_IMAGE_LENGTH)
        .optional(),
});

export type PublishInput = z.infer<typeof publishInputSchema>;

/** 投稿フォームの入力 (下書きの ID と、送るときに作る通知用の画像を除いたもの) */
export type PostFormValues = Omit<PublishInput, "id" | "previewImage">;

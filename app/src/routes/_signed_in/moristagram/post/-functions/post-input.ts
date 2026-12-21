import { z } from "zod";
import { postCropSchema } from "../../../../../lib/moristagram/post-crop";

/** 本文の最大文字数。一覧で数行に収まる、ひとことの長さにする */
export const MAX_CAPTION_LENGTH = 80;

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
});

export type PublishInput = z.infer<typeof publishInputSchema>;

/** 投稿フォームの入力 (下書きの ID を除いたもの) */
export type PostFormValues = Omit<PublishInput, "id">;

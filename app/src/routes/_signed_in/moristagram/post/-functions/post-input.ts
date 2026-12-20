import { z } from "zod";

/** 本文の最大文字数 */
export const MAX_CAPTION_LENGTH = 500;

/** 投稿のサーバー関数に渡す値 */
export const publishInputSchema = z.object({
    id: z.string(),
    // 前後の空白を除いた長さで数える
    caption: z.string().trim().max(MAX_CAPTION_LENGTH),
    stationId: z.string().nullable(),
    /** 一緒にいた人の UUID */
    companions: z.array(z.string()),
    showShader: z.boolean(),
    showCoordinates: z.boolean(),
});

export type PublishInput = z.infer<typeof publishInputSchema>;

/** 投稿フォームの入力 (下書きの ID を除いたもの) */
export type PostFormValues = Omit<PublishInput, "id">;

import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import type { PostDraft, SettleResult } from "../-types/post-draft";
import { createPostCard } from "./create-post-card";
import { initialPostFormValues } from "./initial-post-form-values";
import {
    countCaption,
    MAX_CAPTION_LENGTH,
    type PostFormValues,
} from "./post-input";
import { discardPost, publishPost } from "./settle-post";

// サーバー関数まで届かなかったときの案内
const NETWORK_ERROR_MESSAGE = "通信に失敗しました。もう一度お試しください";

/**
 * 投稿フォームの状態をまとめるフック。
 * 下書きでなくなったら onSettled を呼び、断られたときは入力を残したまま案内を出す
 */
export const usePostForm = (
    draft: PostDraft,
    onSettled: (action: "publish" | "discard") => void,
) => {
    const [values, setValues] = useState<PostFormValues>(() =>
        initialPostFormValues(draft),
    );

    const settle = useMutation({
        mutationFn: async (
            action: "publish" | "discard",
        ): Promise<SettleResult> =>
            action === "publish"
                ? publishPost({
                      data: {
                          id: draft.id,
                          ...values,
                          previewImage: await createPostCard(draft, values),
                      },
                  })
                : discardPost({ data: { id: draft.id } }),
        onSuccess: (result, action) => {
            if (result.settled) {
                onSettled(action);
            }
        },
        // 断られた理由を見てから押し直してもらうため、自動では送り直さない
        retry: false,
    });

    const errorMessage = settle.isError
        ? NETWORK_ERROR_MESSAGE
        : settle.data?.settled === false
          ? settle.data.message
          : null;

    return {
        values,
        onChange: (changed: Partial<PostFormValues>) =>
            setValues((current) => ({ ...current, ...changed })),
        // 送り終えてから画面が切り替わるまでのあいだも、もう一度は押させない
        pendingAction:
            settle.isPending || settle.data?.settled
                ? (settle.variables ?? null)
                : null,
        canPublish: countCaption(values.caption) <= MAX_CAPTION_LENGTH,
        errorMessage,
        onPublish: () => settle.mutate("publish"),
        onDiscard: () => settle.mutate("discard"),
    };
};

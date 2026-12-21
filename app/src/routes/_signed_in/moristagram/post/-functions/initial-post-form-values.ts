import type { PostDraft } from "../-types/post-draft";
import type { PostFormValues } from "./post-input";

/** 投稿フォームを開いたときの入力。近くにいた人だけを選び、座標は載せる状態から始める */
export const initialPostFormValues = (
    draft: Pick<PostDraft, "candidates">,
): PostFormValues => ({
    caption: "",
    stationId: null,
    // 近くにいた全員を選んだ状態から、外してもらう。同じサーバーにいただけの人は選ばない
    companions: draft.candidates
        .filter((player) => player.nearby)
        .map((player) => player.id),
    // 座標は載せるのを既定にし、外したい人だけが切る
    showCoordinates: true,
    // 切り抜かず、画像全体を見せる状態から始める
    crop: null,
});

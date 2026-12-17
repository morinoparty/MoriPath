import { z } from "zod";
import { MINECRAFT_ID_PATTERN } from "./resolve-recipient";

// /wallet/send の URL 検索パラメータ。プレイヤーのシートなどから、送り先を入れた状態で開く
export const walletSendSearchSchema = z.object({
    // 送り先の Minecraft ID。UUID は URL で受けず、名前からサーバーで引き直す (名前と送り先の食い違いを防ぐ)
    to: z.string().regex(MINECRAFT_ID_PATTERN).optional().catch(undefined),
});

export type WalletSendSearch = z.infer<typeof walletSendSearchSchema>;

import { queryOptions } from "@tanstack/react-query";
import { resolveRecipient } from "./resolve-recipient";

/**
 * 送り先の名前から UUID を引く問い合わせ。名前の大文字・小文字は区別せず、同じ名前は 5 分使い回す。
 * ?to= で開いたときは loader がこれで先に引き、最初の HTML から送り先を確かめ終えた状態で出す
 */
export const recipientQueryOptions = (name: string) =>
    queryOptions({
        queryKey: ["wallet", "recipient", name.toLowerCase()],
        queryFn: () => resolveRecipient({ data: { name } }),
        staleTime: 5 * 60 * 1000,
        retry: false,
    });

import { useEffect, useRef } from "react";
import { shouldAutoLoad } from "./auto-load";

// 一覧の終わりがこれだけ手前に来たら続きを読み始め、下まで行く前に並べておく。
// 画面の下に浮いている TabBar (120px ほど) の分も見込む
const AUTO_LOAD_MARGIN = "0px 0px 1000px 0px";

export interface UseAutoLoadOptions {
    hasMore: boolean;
    loadingMore: boolean;
    loadMoreFailed: boolean;
    itemCount: number;
    onLoadMore?: () => void;
}

/**
 * 一覧の終わりに置く目印の ref を返し、目印が画面に近づいたら onLoadMore を 1 回呼ぶ。
 * 次のページが届いて投稿が増えると見張り直し、まだ近ければもう 1 ページ読む (背の高い画面を埋める)。
 * 増えなかったときと失敗したときは見張らないので、目印が見えたままでも読み続けない
 */
export const useAutoLoad = ({
    hasMore,
    loadingMore,
    loadMoreFailed,
    itemCount,
    onLoadMore,
}: UseAutoLoadOptions) => {
    const sentinelRef = useRef<HTMLDivElement>(null);
    // 前に自動で読み始めたときの投稿の数
    const lastAutoLoadCountRef = useRef<number | null>(null);
    // 見張り直さずに、いちばん新しい onLoadMore を呼ぶ
    const onLoadMoreRef = useRef(onLoadMore);
    useEffect(() => {
        onLoadMoreRef.current = onLoadMore;
    });

    useEffect(() => {
        const sentinel = sentinelRef.current;
        if (
            !sentinel ||
            !shouldAutoLoad({
                hasMore,
                loadingMore,
                loadMoreFailed,
                itemCount,
                lastAutoLoadCount: lastAutoLoadCountRef.current,
            })
        ) {
            return;
        }
        const observer = new IntersectionObserver(
            (entries) => {
                if (!entries.some((entry) => entry.isIntersecting)) {
                    return;
                }
                // 1 ページ読み始めたら、投稿が増えるまで見張らない
                observer.disconnect();
                lastAutoLoadCountRef.current = itemCount;
                onLoadMoreRef.current?.();
            },
            { rootMargin: AUTO_LOAD_MARGIN },
        );
        observer.observe(sentinel);
        return () => observer.disconnect();
    }, [hasMore, loadingMore, loadMoreFailed, itemCount]);

    return sentinelRef;
};

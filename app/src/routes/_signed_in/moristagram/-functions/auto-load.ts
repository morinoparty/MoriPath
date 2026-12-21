/** 一覧の続きを読む状態 */
export interface AutoLoadState {
    /** まだ読んでいない、古い投稿があるか */
    hasMore: boolean;
    /** 続きを読んでいる途中か */
    loadingMore: boolean;
    /** 続きを読めなかったか。押して読み直すまで、自動では読まない */
    loadMoreFailed: boolean;
    /** いま並んでいる投稿の数 */
    itemCount: number;
    /** 前に自動で続きを読み始めたときの投稿の数。まだ読んでいなければ null */
    lastAutoLoadCount: number | null;
}

/**
 * 一覧の終わりが近づいたときに、自動で続きを読んでよいか。
 * 一度に読むのは 1 ページだけにし、失敗したあとは押して読み直すまで止める。
 * 前に自動で読み始めたときから投稿が増えていなければ読まず、終わりが見えたままでも読み続けない
 */
export const shouldAutoLoad = ({
    hasMore,
    loadingMore,
    loadMoreFailed,
    itemCount,
    lastAutoLoadCount,
}: AutoLoadState): boolean =>
    hasMore &&
    !loadingMore &&
    !loadMoreFailed &&
    itemCount !== lastAutoLoadCount;

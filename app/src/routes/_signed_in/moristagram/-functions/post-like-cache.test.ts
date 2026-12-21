import { MutationObserver, QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, test } from "vite-plus/test";
import type { PostLikeState } from "../../../../lib/moristagram/post-likes";
import {
    confirmedAt,
    pendingLikeFilters,
    postLikeMutationOptions,
    postLikeQueryKey,
    shouldStoreLoadedLikes,
    shownLikeState,
} from "./post-like-cache";
import { toggledLikeState } from "./toggle-like";

// 一覧と詳細が、同じ QueryClient の置き場でいいねを分け合うことを確かめる。
// 画面の代わりに、usePostLike と同じ手順 (取り置きを読む・押す・読み込んだ状態を置く) をここで踏む

const POST = "00000000-0000-4000-8000-000000000001";

/** 要求がサーバー関数に届くまで・答えが取り置きに届くまで待つ */
const settle = async () => {
    for (let i = 0; i < 5; i += 1) {
        await new Promise((resolve) => setTimeout(resolve, 0));
    }
};

/** あとから答えを返せる、サーバー関数の代わり */
const createServer = () => {
    const calls: {
        liked: boolean;
        resolve: (state: PostLikeState | null) => void;
        reject: (error: Error) => void;
    }[] = [];
    const send = (liked: boolean) =>
        new Promise<PostLikeState | null>((resolve, reject) => {
            calls.push({ liked, resolve, reject });
        });
    /** index 番目の要求が届くのを待つ。届いていなければテストを失敗させる */
    const callAt = async (index: number) => {
        await settle();
        const call = calls[index];
        if (!call) {
            throw new Error(`${index} 番目の要求が届いていません`);
        }
        return call;
    };
    /** index 番目の要求に答えを返し、取り置きに届くまで待つ */
    const answer = async (index: number, state: PostLikeState | null) => {
        (await callAt(index)).resolve(state);
        await settle();
    };
    /** index 番目の要求を失敗させ、戻るまで待つ */
    const fail = async (index: number) => {
        (await callAt(index)).reject(new Error("offline"));
        await settle();
    };
    return { calls, send, answer, fail };
};

let queryClient: QueryClient;
let server: ReturnType<typeof createServer>;
let errors: number;

beforeEach(() => {
    queryClient = new QueryClient();
    server = createServer();
    errors = 0;
});

/** 1 つの画面 (一覧の投稿や詳細)。usePostLike と同じく、見せる状態を決め、押すと要求を送る */
const screenOf = (loaded: PostLikeState, loadedAt: number) => {
    const observer = new MutationObserver(
        queryClient,
        postLikeMutationOptions({
            queryClient,
            postId: POST,
            send: server.send,
            onError: () => {
                errors += 1;
            },
        }),
    );
    const pending = () =>
        queryClient
            .getMutationCache()
            .findAll(pendingLikeFilters(POST))
            .map((mutation) => mutation.state.variables as PostLikeState);
    const shown = () => {
        const state = queryClient.getQueryState<PostLikeState>(
            postLikeQueryKey(POST),
        );
        return shownLikeState({
            pending: pending(),
            cached: state?.data,
            cachedAt: state?.dataUpdatedAt ?? 0,
            loaded,
            loadedAt,
        });
    };
    // 画面を開いたとき (useQuery の initialData と、読み込んだ状態を置く effect)
    const state = queryClient.getQueryState(postLikeQueryKey(POST));
    if (
        shouldStoreLoadedLikes({
            hasPending: pending().length > 0,
            cachedAt: state?.dataUpdatedAt ?? 0,
            loadedAt,
        })
    ) {
        queryClient.setQueryData(postLikeQueryKey(POST), loaded, {
            updatedAt: loadedAt,
        });
    }
    return {
        shown,
        // 答えを待たずに返す (画面と同じく mutate する)
        toggle: () => {
            observer.mutate(toggledLikeState(shown())).catch(() => {});
        },
    };
};

describe("一覧と詳細でいいねを分け合う", () => {
    test("一覧で押すと、答えを待たずに詳細でも押した状態が見え、答えのあとも変わらない", async () => {
        const startedAt = Date.now();
        const feed = screenOf({ count: 3, liked: false }, startedAt - 1000);
        feed.toggle();
        expect(feed.shown()).toEqual({ count: 4, liked: true });
        // 押す前に読み込んであった詳細 (古い状態) を開いても、押した状態が見える
        const detail = screenOf({ count: 3, liked: false }, startedAt - 500);
        expect(detail.shown()).toEqual({ count: 4, liked: true });
        await server.answer(0, { count: 4, liked: true });
        expect(detail.shown()).toEqual({ count: 4, liked: true });
        expect(feed.shown()).toEqual({ count: 4, liked: true });
    });

    test("詳細で押してから一覧に戻ると、一覧の古いページより取り置きが勝つ", async () => {
        const pageReadAt = Date.now() - 1000;
        const detail = screenOf({ count: 0, liked: false }, pageReadAt + 10);
        detail.toggle();
        await server.answer(0, { count: 1, liked: true });
        // 押す前に読んだ一覧のページ
        const feed = screenOf({ count: 0, liked: false }, pageReadAt);
        expect(feed.shown()).toEqual({ count: 1, liked: true });
    });

    test("押したあとに読み始めたページなら、ほかの人のいいねも入った新しい数を見せる", async () => {
        const detail = screenOf({ count: 0, liked: false }, Date.now() - 1000);
        detail.toggle();
        await server.answer(0, { count: 1, liked: true });
        const refetched = screenOf({ count: 5, liked: true }, Date.now() + 10);
        expect(refetched.shown()).toEqual({ count: 5, liked: true });
        // 取り置きも差し替わり、詳細にも同じ数が見える
        expect(detail.shown()).toEqual({ count: 5, liked: true });
    });

    test("送れなかったら、どの画面もサーバーから最後に受け取った状態に戻る", async () => {
        const feed = screenOf({ count: 2, liked: false }, Date.now() - 1000);
        feed.toggle();
        const detail = screenOf({ count: 2, liked: false }, Date.now() - 500);
        expect(detail.shown()).toEqual({ count: 3, liked: true });
        await server.fail(0);
        expect(feed.shown()).toEqual({ count: 2, liked: false });
        expect(detail.shown()).toEqual({ count: 2, liked: false });
        expect(errors).toBe(1);
    });

    test("一覧と詳細で続けて押しても、押した順に 1 つずつ送り、最後に押した状態を残す", async () => {
        const feed = screenOf({ count: 7, liked: false }, Date.now() - 1000);
        feed.toggle();
        const detail = screenOf({ count: 7, liked: false }, Date.now() - 500);
        detail.toggle();
        expect(detail.shown()).toEqual({ count: 7, liked: false });
        expect(feed.shown()).toEqual({ count: 7, liked: false });
        await settle();
        // 前の答えが返るまで、次は送らない
        expect(server.calls.map(({ liked }) => liked)).toEqual([true]);
        await server.answer(0, { count: 8, liked: true });
        expect(server.calls.map(({ liked }) => liked)).toEqual([true, false]);
        // 途中の答えが届いても、送っている途中の最後の状態を見せ続ける
        expect(feed.shown()).toEqual({ count: 7, liked: false });
        await server.answer(1, { count: 7, liked: false });
        expect(feed.shown()).toEqual({ count: 7, liked: false });
        expect(detail.shown()).toEqual({ count: 7, liked: false });
    });

    test("変えられなかった (null) ときも失敗として戻す", async () => {
        const feed = screenOf({ count: 1, liked: true }, Date.now() - 1000);
        feed.toggle();
        expect(feed.shown()).toEqual({ count: 0, liked: false });
        await server.answer(0, null);
        expect(feed.shown()).toEqual({ count: 1, liked: true });
        expect(errors).toBe(1);
    });
});

describe("読み込んだ状態と取り置き", () => {
    test("取り置きより後に読み始めたものだけで差し替え、送っている途中は差し替えない", () => {
        expect(
            shouldStoreLoadedLikes({
                hasPending: false,
                cachedAt: 100,
                loadedAt: 200,
            }),
        ).toBe(true);
        // 続きのページを読んでも、前のページの読み始めた時刻は変わらない
        expect(
            shouldStoreLoadedLikes({
                hasPending: false,
                cachedAt: 200,
                loadedAt: 100,
            }),
        ).toBe(false);
        expect(
            shouldStoreLoadedLikes({
                hasPending: true,
                cachedAt: 100,
                loadedAt: 200,
            }),
        ).toBe(false);
    });

    test("ブラウザの時計が遅れていても、答えはサーバーで読んだページより新しく置く", () => {
        expect(confirmedAt(5000, 1000)).toBe(5001);
        expect(confirmedAt(1000, 5000)).toBe(5000);
    });
});

import { queryOptions } from "@tanstack/react-query";
import type { QuestBoard } from "../-types/quest";
import { getQuestBoard } from "./get-quest-board";

// ゲーム内でクエストを進めると達成数が変わるため、ページを開いているあいだは 15 秒おきに取り直す
const REFRESH_INTERVAL_MS = 15 * 1000;

/**
 * その日のデイリークエストの状況。loader で取ってから表示し、そのあとはブラウザで取り直し続ける。
 * 取得できなかったときは null
 */
export const questBoardQueryOptions = queryOptions({
    queryKey: ["quest", "board"],
    queryFn: (): Promise<QuestBoard | null> => getQuestBoard(),
    refetchInterval: REFRESH_INTERVAL_MS,
    // タブが裏にあるあいだは取り直さない
    refetchIntervalInBackground: false,
});

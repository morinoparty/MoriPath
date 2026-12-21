import { describe, expect, test } from "vite-plus/test";
import { splitCaption } from "./caption-tags";

const text = (value: string) => ({ type: "text", value });
const tag = (value: string) => ({ type: "tag", value });

describe("splitCaption", () => {
    test("タグの無い本文は 1 片のまま返す", () => {
        expect(splitCaption("夕焼けの駅")).toEqual([text("夕焼けの駅")]);
    });

    test("空の本文は何も返さない", () => {
        expect(splitCaption("")).toEqual([]);
    });

    test("日本語のタグを、前後の文字と分けて取り出す", () => {
        expect(splitCaption("夕焼け #もりのパーティ きれい")).toEqual([
            text("夕焼け "),
            tag("#もりのパーティ"),
            text(" きれい"),
        ]);
    });

    test("本文の先頭のタグと、空白で続くいくつものタグを分ける", () => {
        expect(splitCaption("#駅 #夕焼け #神森")).toEqual([
            tag("#駅"),
            text(" "),
            tag("#夕焼け"),
            text(" "),
            tag("#神森"),
        ]);
    });

    test("全角の ＃ と全角の空白でもタグにする", () => {
        expect(splitCaption("海　＃灯台　できた")).toEqual([
            text("海　"),
            tag("＃灯台"),
            text("　できた"),
        ]);
    });

    test("改行のあとの行頭もタグの始まりにし、改行は文字のまま残す", () => {
        expect(splitCaption("花火を上げた\n#夏祭り\n#夜")).toEqual([
            text("花火を上げた\n"),
            tag("#夏祭り"),
            text("\n"),
            tag("#夜"),
        ]);
    });

    test("絵文字もタグの一部にする", () => {
        expect(splitCaption("#🍣 と #寿司🍣")).toEqual([
            tag("#🍣"),
            text(" と "),
            tag("#寿司🍣"),
        ]);
    });

    test("# だけや # が続くだけのものは文字のまま", () => {
        expect(splitCaption("# と ＃ と ## のあと")).toEqual([
            text("# と ＃ と ## のあと"),
        ]);
        expect(splitCaption("おわり #")).toEqual([text("おわり #")]);
    });

    test("語の途中の # はタグにしない", () => {
        expect(splitCaption("abc#def と C#")).toEqual([text("abc#def と C#")]);
    });

    test("タグは次の空白まで続き、途中の # も含める", () => {
        expect(splitCaption("#駅#夕焼け。")).toEqual([tag("#駅#夕焼け。")]);
    });

    test("分けた片をつなぐと元の本文に戻る", () => {
        const caption = " #駅\n\n夕焼け＃no　#🍣 abc#d # ";
        expect(
            splitCaption(caption)
                .map((token) => token.value)
                .join(""),
        ).toBe(caption);
    });
});

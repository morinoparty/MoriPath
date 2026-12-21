import { describe, expect, test } from "vite-plus/test";
import {
    extractCaptionTags,
    MAX_TAG_LENGTH,
    MAX_TAGS_PER_POST,
    normalizeTag,
    splitCaption,
} from "./caption-tags";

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

describe("normalizeTag", () => {
    test("先頭の # / ＃ を除き、英字を小文字にする", () => {
        expect(normalizeTag("#Morino")).toBe("morino");
        expect(normalizeTag("＃MORINO")).toBe("morino");
        expect(normalizeTag("morino")).toBe("morino");
    });

    test("NFKC で全角の英数字を半角に、半角のカタカナを全角にする", () => {
        expect(normalizeTag("＃ＭＯＲＩＮＯ２０２６")).toBe("morino2026");
        expect(normalizeTag("#ﾓﾘﾉﾊﾟｰﾃｨ")).toBe("モリノパーティ");
    });

    test("日本語と絵文字はそのまま", () => {
        expect(normalizeTag("#夕焼け")).toBe("夕焼け");
        expect(normalizeTag("#寿司🍣")).toBe("寿司🍣");
    });

    test("先頭の # はいくつあってもすべて除き、途中の # / ＃ は残す", () => {
        expect(normalizeTag("##夕焼け")).toBe("夕焼け");
        expect(normalizeTag("#a＃B")).toBe("a#b");
    });

    test("空になるもの・空白を含むもの・長すぎるものはタグにしない", () => {
        expect(normalizeTag("#")).toBeNull();
        expect(normalizeTag("＃＃")).toBeNull();
        expect(normalizeTag("")).toBeNull();
        // ¨ は NFKC で空白と結合文字になる
        expect(normalizeTag("#¨")).toBeNull();
        expect(normalizeTag("#a b")).toBeNull();
        // URL のパスで今と上の階層の意味になるもの (全角の ． も NFKC で同じになる)
        expect(normalizeTag("#.")).toBeNull();
        expect(normalizeTag("#..")).toBeNull();
        expect(normalizeTag("#．．")).toBeNull();
        expect(normalizeTag("#...")).toBe("...");
        expect(normalizeTag(`#${"あ".repeat(MAX_TAG_LENGTH)}`)).toBe(
            "あ".repeat(MAX_TAG_LENGTH),
        );
        expect(normalizeTag(`#${"あ".repeat(MAX_TAG_LENGTH + 1)}`)).toBeNull();
    });

    test("正規化したものをもう一度通しても変わらない (URL の移し替えが繰り返さない)", () => {
        for (const raw of [
            "#Morino",
            "＃ＭＯＲＩＮＯ",
            "#ﾓﾘﾉ",
            "#ℌello",
            "#İstanbul",
            "#a/b?c%d",
            "#Straße",
            "#㍻",
        ]) {
            const once = normalizeTag(raw);
            expect(once).not.toBeNull();
            expect(normalizeTag(once as string)).toBe(once);
        }
    });
});

describe("extractCaptionTags", () => {
    test("強調するのと同じタグを、正規化して出てきた順に取り出す", () => {
        expect(extractCaptionTags("夕焼け #駅 と\n＃Morino　#夜")).toEqual([
            "駅",
            "morino",
            "夜",
        ]);
    });

    test("正規化して同じになるタグは 1 つにまとめる", () => {
        expect(
            extractCaptionTags("#Morino ＃ＭＯＲＩＮＯ #morino #駅 #駅"),
        ).toEqual(["morino", "駅"]);
    });

    test("語の途中の # や # だけのものは取り出さない", () => {
        expect(extractCaptionTags("abc#def C# # ＃ と ## おわり")).toEqual([]);
    });

    test("本文が無ければ何も取り出さない", () => {
        expect(extractCaptionTags(null)).toEqual([]);
        expect(extractCaptionTags("")).toEqual([]);
    });

    test("1 つの投稿から取り出すのは上限の数まで", () => {
        const caption = Array.from(
            { length: MAX_TAGS_PER_POST + 5 },
            (_, index) => `#t${index}`,
        ).join(" ");
        const tags = extractCaptionTags(caption);
        expect(tags).toHaveLength(MAX_TAGS_PER_POST);
        expect(tags[0]).toBe("t0");
    });
});

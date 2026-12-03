import type { Decorator } from "@storybook/react";
import type {
    DailyQuest,
    QuestBoard,
} from "@/routes/_signed_in/quest/-types/quest";
import { css } from "../../../styled-system/css";

/** クエストのストーリー共通の枠 (クエストのページと同じ濃い地の色を敷く) */
export const withQuestFrame: Decorator = (Story) => (
    <div
        className={css({
            maxWidth: "md",
            margin: "0 auto",
            padding: "4",
            bg: "colorPalette.bg.secondary",
            color: "colorPalette.fg",
            textStyle: "body",
        })}
    >
        <Story />
    </div>
);

/** 画面の幅いっぱいに敷く受付嬢のストーリーの枠 (余白を持たない) */
export const withQuestPageFrame: Decorator = (Story) => (
    <div
        className={css({
            maxWidth: "md",
            margin: "0 auto",
            paddingBottom: "6",
            bg: "colorPalette.bg.secondary",
            color: "colorPalette.fg",
            textStyle: "body",
        })}
    >
        <Story />
    </div>
);

/** NotEnoughQuest-QuestFiles にあるクエストを元にした見本 */
export const sampleQuests = {
    // Easy の木こり。進めている途中
    foraging: {
        slot: 0,
        difficulty: "easy",
        rarity: null,
        title: "木こり・みならい",
        objective: "いずれかの原木を16個伐採する",
        status: "active",
        progressPercentage: 50,
        currentAmount: 8,
        totalAmount: 16,
    },
    // Normal の採掘。目標を達成して報告待ち
    mining: {
        slot: 1,
        difficulty: "normal",
        rarity: null,
        title: "鉄の採掘をてつだって！",
        objective: "鉄の原石を24個採掘する",
        status: "reportable",
        progressPercentage: 100,
        currentAmount: 24,
        totalAmount: 24,
    },
    // Hard のレア。報酬を受け取り済み
    debris: {
        slot: 2,
        difficulty: "hard",
        rarity: "rare",
        title: "アップグレードの時期",
        objective: "古代の残骸を4個採掘する",
        status: "completed",
        progressPercentage: 100,
        currentAmount: 4,
        totalAmount: 4,
    },
} satisfies Record<string, DailyQuest>;

/** 受けたばかりの、すべて進めている途中の日 */
export const sampleActiveBoard: QuestBoard = {
    ordered: true,
    rerollCharges: 1,
    quests: [
        sampleQuests.foraging,
        {
            ...sampleQuests.mining,
            status: "active",
            progressPercentage: 25,
            currentAmount: 6,
        },
        {
            ...sampleQuests.debris,
            status: "active",
            progressPercentage: 0,
            currentAmount: 0,
        },
    ],
};

/** 進み具合がばらばらの日 */
export const sampleMixedBoard: QuestBoard = {
    ordered: true,
    rerollCharges: 1,
    quests: [sampleQuests.foraging, sampleQuests.mining, sampleQuests.debris],
};

/** まだ受けていない日 */
export const sampleUnorderedBoard: QuestBoard = {
    ordered: false,
    rerollCharges: 1,
    quests: [],
};

/** 報酬を受け取り済みにするときの進み具合 */
function completedProgress(totalAmount: number) {
    return {
        status: "completed",
        progressPercentage: 100,
        currentAmount: totalAmount,
    } satisfies Partial<DailyQuest>;
}

/** その日のクエストの報酬をすべて受け取った日 */
export const sampleAllCompletedBoard: QuestBoard = {
    ordered: true,
    rerollCharges: 0,
    quests: [
        { ...sampleQuests.foraging, ...completedProgress(16) },
        { ...sampleQuests.mining, ...completedProgress(24) },
        sampleQuests.debris,
    ],
};

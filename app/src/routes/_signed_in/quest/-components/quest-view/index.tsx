import { sva } from "../../../../../../styled-system/css";
import { HomeHeader } from "../../../../../components/home-header";
import type { SessionData } from "../../../../../lib/server-functions";
import type { QuestBoard } from "../../-types/quest";
import { QuestCard } from "../quest-card";
import { ReceptionistGuide } from "../receptionist-guide";

const questViewStyle = sva({
    slots: [
        "root",
        "body",
        "title",
        "section",
        "sectionHeader",
        "sectionTitle",
        "count",
        "list",
        "note",
        "message",
    ],
    base: {
        root: {
            display: "flex",
            flexDirection: "column",
            // ノッチ付き端末ではステータスバーの下から始める
            // ヘッダーの上下の余白 (8px) と合わせて、地図の操作ボタンと同じ safe area + 16px の高さにそろえる
            paddingTop: "calc(env(safe-area-inset-top) + {spacing.2})",
        },
        body: {
            display: "flex",
            flexDirection: "column",
            gap: "4",
            // 左右はヘッダー・TabBar と同じ 16px にそろえる
            paddingX: "4",
            paddingTop: "2",
        },
        title: {
            fontSize: "28px",
            fontWeight: "bold",
            lineHeight: "1.4",
            color: "colorPalette.fg",
        },
        section: {
            display: "flex",
            flexDirection: "column",
            gap: "3",
        },
        sectionHeader: {
            display: "flex",
            alignItems: "baseline",
            justifyContent: "space-between",
        },
        sectionTitle: {
            textStyle: "lg",
            fontWeight: "bold",
            color: "colorPalette.fg",
        },
        count: {
            textStyle: "sm",
            fontWeight: "bold",
            fontVariantNumeric: "tabular-nums",
            color: "colorPalette.fg.muted",
        },
        list: {
            display: "flex",
            flexDirection: "column",
            gap: "3",
            listStyle: "none",
        },
        note: {
            textStyle: "xs",
            color: "colorPalette.fg.muted",
            textAlign: "center",
        },
        message: {
            paddingY: "8",
            textAlign: "center",
            textStyle: "sm",
            color: "colorPalette.fg.muted",
        },
    },
});

export interface QuestViewProps {
    session: SessionData;
    /** その日のクエストの状況。取得できなければ null */
    board: QuestBoard | null;
}

/**
 * クエストのページの見た目。データの取得はルートの loader が行う
 *
 * 受注・リロールはゲーム内の受付だけで行う。
 * Web からも操作できると、ゲーム内と同時に実行してリロールを重ねて使えてしまうため、ここでは見るだけにする
 */
export const QuestView = ({ session, board }: QuestViewProps) => {
    const style = questViewStyle();

    return (
        <main className={style.root}>
            <HomeHeader.Builted session={session} />
            <div className={style.body}>
                <h1 className={style.title}>クエスト</h1>
                {board === null ? (
                    <p className={style.message}>
                        クエストを読み込めませんでした
                    </p>
                ) : (
                    <>
                        {/* 受けていない日も受けた日も、次にすることを受付嬢が案内する */}
                        <ReceptionistGuide board={board} />
                        {board.ordered && board.quests.length > 0 && (
                            <OrderedQuests board={board} />
                        )}
                    </>
                )}
            </div>
        </main>
    );
};

interface OrderedQuestsProps {
    board: QuestBoard;
}

/** 受けているクエストの一覧と、リロールの残り回数 */
const OrderedQuests = ({ board }: OrderedQuestsProps) => {
    const style = questViewStyle();
    const completedCount = board.quests.filter(
        (quest) => quest.status === "completed",
    ).length;

    return (
        <section className={style.section}>
            <div className={style.sectionHeader}>
                <h2 className={style.sectionTitle}>きょうのクエスト</h2>
                <span className={style.count}>
                    {completedCount} / {board.quests.length}
                </span>
            </div>
            <ul className={style.list}>
                {board.quests.map((quest) => (
                    <li key={quest.slot}>
                        <QuestCard quest={quest} />
                    </li>
                ))}
            </ul>
            {/* リロールはゲーム内の受付で行うので、残り回数だけ知らせる */}
            <p className={style.note}>
                リロールの残り {board.rerollCharges} 回
                (資源サーバーの受付で使えます)
            </p>
        </section>
    );
};

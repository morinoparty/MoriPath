import { css, sva } from "../../../../../../styled-system/css";
import { HomeHeader } from "../../../../../components/home-header";
import type { SessionData } from "../../../../../lib/server-functions";
import type { QuestBoard } from "../../-types/quest";
import { QuestCard } from "../quest-card";
import { ReceptionistGuide } from "../receptionist-guide";

const questViewStyle = sva({
    slots: [
        "root",
        "header",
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
        // ページの地は、レイアウトが濃い地の色 (bg.secondary) で塗る
        root: {
            display: "flex",
            flexDirection: "column",
        },
        header: {
            // 読み込めなかったときだけヘッダーを出す。ノッチ付き端末ではステータスバーの下から始める
            // ヘッダーの上下の余白 (8px) と合わせて、地図の操作ボタンと同じ safe area + 16px の高さにそろえる
            paddingTop: "calc(env(safe-area-inset-top) + {spacing.2})",
        },
        body: {
            display: "flex",
            flexDirection: "column",
            gap: "4",
            // 受付嬢のせりふと同じく、左右 24px にそろえる
            paddingX: "6",
            paddingTop: "5",
        },
        title: {
            fontSize: "28px",
            fontWeight: "bold",
            lineHeight: "1.4",
            color: "colorPalette.fg.secondary",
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
            fontSize: "18px",
            fontWeight: "bold",
            lineHeight: "1.5",
            color: "colorPalette.fg.secondary",
        },
        count: {
            textStyle: "sm",
            fontWeight: "bold",
            fontVariantNumeric: "tabular-nums",
            color: "colorPalette.fg.secondary",
        },
        list: {
            display: "flex",
            flexDirection: "column",
            gap: "3",
            listStyle: "none",
        },
        note: {
            textStyle: "xs",
            color: "colorPalette.fg.secondary",
            // 補足なので、白抜きの文字より一段引かせる
            opacity: 0.8,
        },
        message: {
            paddingY: "8",
            textAlign: "center",
            textStyle: "sm",
            color: "colorPalette.fg.secondary",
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

    // 読み込めなかったときは受付嬢を出せないため、ヘッダーと見出しの下に知らせだけを出す
    if (board === null) {
        return (
            <main className={style.root}>
                <div className={style.header}>
                    <HomeHeader.Builted session={session} />
                </div>
                <div className={style.body}>
                    <h1 className={style.title}>クエスト</h1>
                    <p className={style.message}>
                        クエストを読み込めませんでした
                    </p>
                </div>
            </main>
        );
    }

    return (
        <main className={style.root}>
            {/* マイページと同じく、見出しは画面に出さず受付嬢のポートレートから始める */}
            <h1 className={css({ srOnly: true })}>クエスト</h1>
            {/* 受けていない日も受けた日も、次にすることを受付嬢が案内する */}
            <ReceptionistGuide board={board} />
            {board.ordered && board.quests.length > 0 && (
                <div className={style.body}>
                    <OrderedQuests board={board} />
                </div>
            )}
        </main>
    );
};

interface OrderedQuestsProps {
    board: QuestBoard;
}

/** 受けているクエストの一覧と、リロールの残り回数 */
const OrderedQuests = ({ board }: OrderedQuestsProps) => {
    const style = questViewStyle();
    // 報告待ちも達成に数え、1 件でも達成すれば数が進むようにする
    const clearedCount = board.quests.filter(
        (quest) => quest.status !== "active",
    ).length;

    return (
        <section className={style.section}>
            <div className={style.sectionHeader}>
                <h2 className={style.sectionTitle}>きょうのクエスト</h2>
                <span className={style.count}>
                    {clearedCount} / {board.quests.length} 達成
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

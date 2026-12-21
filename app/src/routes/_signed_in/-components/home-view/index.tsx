import { sva } from "../../../../../styled-system/css";
import { HomeHeader } from "../../../../components/home-header";
import type { SessionData } from "../../../../lib/server-functions";
import type { DiaryEntry } from "../../-types/diary";
import type { OnlinePlayer } from "../../-types/online-player";
import { BalanceTile } from "../balance-tile";
import { DiarySection } from "../diary-section";
import { OnlinePlayers } from "../online-players";
import { OnlineStripSkeleton } from "../online-strip";
import { SkinCard } from "../skin-card";

// ホームのダイアリーに出す件数 (新しいほうから)
const HOME_DIARY_LIMIT = 3;

const homeViewStyle = sva({
    slots: ["root", "body", "title", "hero", "balances"],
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
            gap: "5",
            // 左右はヘッダー・TabBar と同じ 16px にそろえる
            paddingX: "4",
            paddingTop: "2",
        },
        title: {
            textStyle: "3xl",
            fontWeight: "bold",
            lineHeight: "1.3",
            color: "colorPalette.fg",
        },
        // スキンのカードと残高の列を横に並べ、残高の列はカードの高さいっぱいに伸ばす
        hero: {
            display: "flex",
            alignItems: "stretch",
            gap: "3",
            "& > :first-child": {
                flex: "1",
            },
        },
        balances: {
            display: "flex",
            flexDirection: "column",
            gap: "3",
            width: "142px",
            flexShrink: "0",
        },
    },
});

/** ホームに表示するプレイヤー */
export interface HomePlayer {
    /** Minecraft の UUID。取得できなければ null */
    id: string | null;
    name: string;
}

/** ホームの各セクションの値。取得できなかったものは null */
export interface HomeSections {
    /** どんぐり (Vault 残高) */
    balance: number | null;
    /** 残りの保護ブロック数 */
    claimBlocks: number | null;
    /** 連続投票日数 */
    voteStreak: number | null;
    /** ダイアリーの記録 (タームの順) */
    diaryEntries: DiaryEntry[] | null;
    /** いまオンラインのプレイヤー。取得できなければ null (帯ごと出さない) */
    onlinePlayers: OnlinePlayer[] | null;
}

export type HomeViewProps = {
    session: SessionData;
    player: HomePlayer;
} & (
    | ({ loading?: false } & HomeSections)
    // タブで移ってきて loader を待つあいだ。値の代わりに、同じ大きさの場所取りを出す
    | ({ loading: true } & { [K in keyof HomeSections]?: undefined })
);

/**
 * ホーム画面の見た目。データの取得はルートの loader が行い、そろえてから渡す。
 * loading のあいだは、見出しとスキンだけを出してほかは場所取りにする
 */
export const HomeView = ({ session, player, ...props }: HomeViewProps) => {
    const style = homeViewStyle();
    const sections = props.loading ? null : props;

    return (
        <div className={style.root}>
            <HomeHeader.Builted session={session} />
            <div className={style.body}>
                <h1 className={style.title}>もりのパーティ</h1>
                {sections === null ? (
                    <OnlineStripSkeleton />
                ) : (
                    // 人数が取れなかったときに「誰もいない」と誤って伝えないよう、帯ごと出さない
                    sections.onlinePlayers && (
                        <OnlinePlayers players={sections.onlinePlayers} />
                    )
                )}
                <div className={style.hero}>
                    <SkinCard playerId={player.id} playerName={player.name} />
                    <div className={style.balances}>
                        {/* 読み込み中も同じ移動先へ移れるよう、場所取りにもリンクを付ける */}
                        <BalanceTile
                            label="どんぐり"
                            value={sections?.balance ?? null}
                            loading={sections === null}
                            href="/wallet/send"
                        />
                        <BalanceTile
                            label="保護ブロック"
                            value={sections?.claimBlocks ?? null}
                            loading={sections === null}
                            href="/balance-claim"
                        />
                        {/* 投票は minecraft.jp のサーバーページで行う */}
                        <BalanceTile
                            label="連続投票"
                            value={sections?.voteStreak ?? null}
                            loading={sections === null}
                            unit="日"
                            href="https://minecraft.jp/servers/visit.morino.party"
                            external
                        />
                    </div>
                </div>
                <DiarySection.Root>
                    <DiarySection.Header />
                    {sections === null ? (
                        <DiarySection.EntriesSkeleton
                            count={HOME_DIARY_LIMIT}
                        />
                    ) : (
                        // ホームでは最新の数件だけを時刻順に見せ、続きは一覧ページに任せる
                        <DiarySection.Entries
                            entries={(sections.diaryEntries ?? []).slice(
                                -HOME_DIARY_LIMIT,
                            )}
                        />
                    )}
                </DiarySection.Root>
            </div>
        </div>
    );
};

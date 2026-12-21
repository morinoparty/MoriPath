// mc-api で名前を引けなかった人 (登録されていない・応答が無い) の表示。お店の持ち主と同じ言い方にする
const UNKNOWN_PLAYER_NAME = "名前不明";

/** 投稿に出てくるプレイヤーの表示名。名前はサーバーで引いて届くので、ブラウザでは引き直さない */
export const playerNameOf = (player: { name: string | null }): string =>
    player.name ?? UNKNOWN_PLAYER_NAME;

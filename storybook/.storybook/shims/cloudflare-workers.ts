// oxlint-disable-next-line typescript/no-explicit-any -- Stub implementation for Storybook compatibility
export const env = {} as any;

// Storybook ではサーバー関数の中身は動かないため、バックグラウンド処理の登録は何もしない
export const waitUntil = (_promise: Promise<unknown>): void => {};

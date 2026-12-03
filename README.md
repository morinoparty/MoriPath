# MoriPath

Web portal for the Morino Party (もりのパーティ) Minecraft server network, giving players access to account data, balances, land claims, quests, and server statuses.

- **Live:** [moripath.morinoparty.workers.dev](https://moripath.morinoparty.workers.dev)
- **Storybook:** [moripath.morinoparty.workers.dev/storybook](https://moripath.morinoparty.workers.dev/storybook/)

## Features

- **Player dashboard:** Profile, statistics, and in-game status
- **Minecraft auth:** Sign-in via MineAuth (OAuth2 / OIDC)
- **Economy & claims:** Vault balances, land claim boundaries, and claim block purchases
- **Server status:** Network-wide online players and active server states
- **Storybook & edge SSR:** Component catalog bundled under `/storybook` on Cloudflare Workers

## Tech stack

TanStack Start / Router · React 19 · TypeScript 5.9 · TanStack Query · Better Auth (MineAuth OIDC) · Chlorophyll / Ark UI / Panda CSS · [Vite+](https://viteplus.dev) 1.5 (Oxlint / Oxfmt / Vite Task) · Storybook 10 · Cloudflare Workers

## Requirements

- Node.js 26+
- pnpm 12 (pinned via `packageManager` in `package.json`)
- [Vite+ global CLI](https://viteplus.dev/guide/global-cli) (optional; `vite-plus` is a devDependency)

## Setup

```bash
pnpm install
pnpm lefthook install
cp app/.env.example app/.env
```

Lefthook manages git hooks (`pre-commit` runs `vp check --fix` on staged files); do not run `vp config` or `vp hooks enable`.

### Environment variables

| Variable | Description |
|----------|-------------|
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare account ID for `cf` CLI (not passed to Worker) |
| `CLOUDFLARE_API_TOKEN` | Cloudflare API token for `cf` CLI (not passed to Worker) |
| `AUTH_SECRET` | Session encryption secret (at least 32 characters) |
| `SERVER_URL` | Base Morino Party API URL (e.g. `https://api.morino.party/`); fetches `${SERVER_URL}servers` and uses the first reachable server for MineAuth |
| `MC_API_URL` | Player API for player names and images |
| `MC_ASSETS_URL` | mc-assets origin (`<MC_ASSETS_URL>/assets/minecraft/...`) for item icons and names |
| `DIARY_API_URL` | Moritopa diary API (`workers/diary-api` in morinoparty/Moritopa) for the home diary |
| `DIARY_SHARED_KEY` | Bearer key for diary API (matches its `DIARY_SHARED_KEY` Worker secret; server-side only) |
| `CLIENT_ID` | MineAuth OAuth2 client ID (defined in `app/cloudflare.config.ts`; set locally only to override; callback: `<origin>/api/auth/callback/MineAuth`) |

## Scripts

| Script | Description |
|--------|-------------|
| `pnpm dev` | Start web app dev server (`app`) |
| `pnpm dev:storybook` | Start Storybook dev server (`storybook`) |
| `pnpm dev:all` | Start web app and Storybook concurrently |
| `pnpm build` | Build Storybook and web app |
| `pnpm build:storybook` | Build Storybook static assets (cached Vite Task) |
| `pnpm check` | Format and lint with autofix (`vp check --fix`: Oxfmt + Oxlint) |
| `pnpm check:ci` | Format and lint without autofix (`vp check`) |
| `pnpm typecheck` | Type-check the web app (`tsc`) |
| `pnpm run deploy` | Build Storybook and deploy via `cf deploy` |
| `pnpm cf-typegen` | Generate Cloudflare Worker environment bindings |

## Deployment

`.github/workflows/deploy.yml` runs `check:ci`, `typecheck`, Storybook build, `vp build`, and `cf deploy --prebuilt --mode production --dry-run` on PRs, pushes to `main`, and manual dispatch:

- **Production:** Pushes to `main` deploy Worker `moripath` via `cf deploy --prebuilt --mode production --secrets-file`.
- **PR previews:** Non-fork, non-Dependabot PRs deploy a [Cloudflare Preview](https://developers.cloudflare.com/workers/previews/) named `pr-<N>` (`https://pr-<N>-moripath.morinoparty.workers.dev`, with `/storybook/`). Previews use production secrets; MineAuth login may fail on preview origins without a registered redirect URI.
- **Secrets:** Read from GitHub Actions secrets (`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `AUTH_SECRET`, `SERVER_URL`, `MC_API_URL`, `MC_ASSETS_URL`, `WORLD_MAP_URL`, `DIARY_API_URL`, `DIARY_SHARED_KEY`). Sync from local `.env` via `gh secret set -f app/.env`.

## Design system

Built with [Chlorophyll](https://github.com/morinoparty/chlorophyll) and the [Morino Party BaseToken specification](https://color-palette.nikomaru.workers.dev/?data=%5B%7B%22colorValue%22%3A%22rgba%2894%2C+161%2C+129%2C+1%29%22%2C%22colorId%22%3A%22leaf%22%2C%22uniqueId%22%3A3%7D%2C%7B%22colorValue%22%3A%22rgba%2859%2C+149%2C+155%2C+1%29%22%2C%22colorId%22%3A%22sea%22%2C%22uniqueId%22%3A4%7D%2C%7B%22colorValue%22%3A%22rgba%28226%2C+131%2C+117%2C+1%29%22%2C%22colorId%22%3A%22red%22%2C%22uniqueId%22%3A5%7D%2C%7B%22colorValue%22%3A%22rgba%28155%2C+150%2C+2%2C+1%29%22%2C%22colorId%22%3A%22yellow%22%2C%22uniqueId%22%3A6%7D%2C%7B%22colorValue%22%3A%22rgba%28236%2C+72%2C+153%2C+1%29%22%2C%22colorId%22%3A%22pink%22%2C%22uniqueId%22%3A7%7D%2C%7B%22colorValue%22%3A%22rgba%28207%2C+250%2C+254%2C+1%29%22%2C%22colorId%22%3A%22cyan%22%2C%22uniqueId%22%3A8%7D%2C%7B%22colorValue%22%3A%22rgba%28168%2C+85%2C+247%2C+1%29%22%2C%22colorId%22%3A%22purple%22%2C%22uniqueId%22%3A9%7D%2C%7B%22colorValue%22%3A%22rgba%2859%2C+130%2C+246%2C+1%29%22%2C%22colorId%22%3A%22blue%22%2C%22uniqueId%22%3A10%7D%2C%7B%22colorValue%22%3A%22rgba%2820%2C+184%2C+166%2C+1%29%22%2C%22colorId%22%3A%22teal%22%2C%22uniqueId%22%3A11%7D%2C%7B%22colorValue%22%3A%22rgba%2822%2C+163%2C+74%2C+1%29%22%2C%22colorId%22%3A%22green%22%2C%22uniqueId%22%3A12%7D%2C%7B%22colorValue%22%3A%22rgba%28251%2C+146%2C+60%2C+1%29%22%2C%22colorId%22%3A%22orange%22%2C%22uniqueId%22%3A13%7D%2C%7B%22colorValue%22%3A%22rgba%2882%2C+82%2C+91%2C+1%29%22%2C%22colorId%22%3A%22gray%22%2C%22uniqueId%22%3A14%7D%5D&mode=chakra).

## License

Written in 2025-2026 by Morinoparty developer team. No Rights Reserved.

To the extent possible under law, morinoparty has waived all copyright and related or neighboring rights to MoriPath. This work is published from: Japan.

You should have received a copy of the CC0 Public Domain Dedication along with this software. If not, see http://creativecommons.org/publicdomain/zero/1.0/.

This CC0 dedication applies to the source code only. Non-code assets (images, icons, logos, and other media) are **not** covered and remain under their respective rights unless stated otherwise.

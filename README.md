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

- TanStack Start / Router
- React 19
- TypeScript 5.9
- TanStack Query
- Better Auth (MineAuth OIDC)
- Chlorophyll / Ark UI / Panda CSS
- [Vite+](https://viteplus.dev) 1.5 (Oxlint / Oxfmt / Vite Task)
- Storybook 10
- Cloudflare Workers

## Design system

Built with [Chlorophyll](https://github.com/morinoparty/chlorophyll), Morino Party's component library and design token system.

## License

Written in 2025-2026 by Morinoparty developer team. No Rights Reserved.

To the extent possible under law, morinoparty has waived all copyright and related or neighboring rights to MoriPath. This work is published from: Japan.

You should have received a copy of the CC0 Public Domain Dedication along with this software. If not, see http://creativecommons.org/publicdomain/zero/1.0/.

This CC0 dedication applies to the source code only. Non-code assets (images, icons, logos, and other media) are **not** covered and remain under their respective rights unless stated otherwise.

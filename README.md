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

## Design system

Built with [Chlorophyll](https://github.com/morinoparty/chlorophyll) and the [Morino Party BaseToken specification](https://color-palette.nikomaru.workers.dev/?data=%5B%7B%22colorValue%22%3A%22rgba%2894%2C+161%2C+129%2C+1%29%22%2C%22colorId%22%3A%22leaf%22%2C%22uniqueId%22%3A3%7D%2C%7B%22colorValue%22%3A%22rgba%2859%2C+149%2C+155%2C+1%29%22%2C%22colorId%22%3A%22sea%22%2C%22uniqueId%22%3A4%7D%2C%7B%22colorValue%22%3A%22rgba%28226%2C+131%2C+117%2C+1%29%22%2C%22colorId%22%3A%22red%22%2C%22uniqueId%22%3A5%7D%2C%7B%22colorValue%22%3A%22rgba%28155%2C+150%2C+2%2C+1%29%22%2C%22colorId%22%3A%22yellow%22%2C%22uniqueId%22%3A6%7D%2C%7B%22colorValue%22%3A%22rgba%28236%2C+72%2C+153%2C+1%29%22%2C%22colorId%22%3A%22pink%22%2C%22uniqueId%22%3A7%7D%2C%7B%22colorValue%22%3A%22rgba%28207%2C+250%2C+254%2C+1%29%22%2C%22colorId%22%3A%22cyan%22%2C%22uniqueId%22%3A8%7D%2C%7B%22colorValue%22%3A%22rgba%28168%2C+85%2C+247%2C+1%29%22%2C%22colorId%22%3A%22purple%22%2C%22uniqueId%22%3A9%7D%2C%7B%22colorValue%22%3A%22rgba%2859%2C+130%2C+246%2C+1%29%22%2C%22colorId%22%3A%22blue%22%2C%22uniqueId%22%3A10%7D%2C%7B%22colorValue%22%3A%22rgba%2820%2C+184%2C+166%2C+1%29%22%2C%22colorId%22%3A%22teal%22%2C%22uniqueId%22%3A11%7D%2C%7B%22colorValue%22%3A%22rgba%2822%2C+163%2C+74%2C+1%29%22%2C%22colorId%22%3A%22green%22%2C%22uniqueId%22%3A12%7D%2C%7B%22colorValue%22%3A%22rgba%28251%2C+146%2C+60%2C+1%29%22%2C%22colorId%22%3A%22orange%22%2C%22uniqueId%22%3A13%7D%2C%7B%22colorValue%22%3A%22rgba%2882%2C+82%2C+91%2C+1%29%22%2C%22colorId%22%3A%22gray%22%2C%22uniqueId%22%3A14%7D%5D&mode=chakra).

## License

Written in 2025-2026 by Morinoparty developer team. No Rights Reserved.

To the extent possible under law, morinoparty has waived all copyright and related or neighboring rights to MoriPath. This work is published from: Japan.

You should have received a copy of the CC0 Public Domain Dedication along with this software. If not, see http://creativecommons.org/publicdomain/zero/1.0/.

This CC0 dedication applies to the source code only. Non-code assets (images, icons, logos, and other media) are **not** covered and remain under their respective rights unless stated otherwise.

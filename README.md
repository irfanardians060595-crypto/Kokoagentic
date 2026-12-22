# KOKO AGENTIC v0.3.0

KOKO AGENTIC is the public product identity for a Robinhood Chain agent workspace. This package contains the Next.js wrapper, KOKO mascot, five-second intro treatment, KOKO color system, and pinned-source synchronization for the original browser-side tool suite and read-only MCP server.

## KOKO identity

- Charcoal `#191D24`
- Graphite `#29313D`
- Electric Blue `#4D8FEA`
- Muted Green `#557A64`
- Soft White `#E5E8ED`
- KOKO mascot and 5-second intro based on the user-provided 640×360 PNG image. The supplied file is a still image, so the intro uses a five-second camera/lighting animation, not original character motion.

## Run locally

Requires Node.js 20+ and internet access on first run. Extract the ZIP and run `START.bat` on Windows or `START.command` on macOS. The launch process installs dependencies if needed, synchronizes the pinned upstream browser tool source and KOKO MCP source, applies KOKO branding/theme and then starts Next.js.

Open `http://localhost:3000`. The tools board is at `/board`; the agent is at `/agent`; MCP docs are at `/mcp`.

Manual commands: `npm install`, `npm run koko:sync`, `npm run dev`. Run the MCP server locally with `npm run mcp:koko` (stdio; not a Vercel HTTP endpoint).

## Integrations

The browser tool suite retains Robinhood Chain reads, KyberSwap routing, Uniswap v4 liquidity, wallet-side transaction preparation/simulation/signing, Canopy/Roots, Remotion Kit, Model, Console, Memory, x402, Night Shift, Seal, Privacy, Checkout Button, Smart Invoice, Liquidity Depth, Stock Drift, Notary, Source Check and Token Gate. The MCP service retains six read-only chain tools and uses KOKO server/tool identifiers.

KOKO's homepage `/api/agent` is a separate chain-aware chat convenience endpoint. It is not a replacement for the browser Agent transaction-planning workflow. Wallet signatures and private keys stay with the user's wallet; do not add private keys to server environment variables.

## Token-specific features

The old hourly burn and token-supply pages were tied to a third-party token contract and treasury wallet. They are disabled/neutralized in this KOKO distribution until KOKO has its own verified token, fee source, treasury, and burn rules. Generic user-directed token burn planning remains available. A token's on-chain ticker is returned as chain data and is not changed by product rebranding.

## Vercel

Push this project to your own `KOKO-AGENTIC` repository, import it into Vercel, select Next.js, and set `npm run build`. Set `ROBINHOOD_RPC_URL`, `OPENROUTER_API_KEY`, `OPENROUTER_MODEL` and `NEXT_PUBLIC_SITE_URL` as appropriate. The first build needs network access to fetch the pinned source archives unless you have already committed the synchronized files. Enable GitHub Actions write permissions for hourly Canopy data refreshes.

## License and upstream attribution

The upstream source remains under its original MIT license. Its original copyright and license notices are retained in `LICENSE` and the copied source notices. KOKO is the product branding, not a claim that external contracts or tokens have changed ownership.


## Hero Quick Ask

The homepage includes a compact assistant that mirrors the original Tools Board Model module: it loads the live `/api/v1/models` catalogue, keeps only models advertising `tools` support, uses the same free-model classification, model filters, price/context metadata and six read-only chain-tool contracts. Visitors can select a model from the animated live-price rail or dropdown and supply their own OpenRouter key.

- The OpenRouter key and selected model are stored in `sessionStorage` for the current browser tab only.
- Requests go directly from the browser to OpenRouter; the KOKO server does not receive or persist the visitor's key.
- Quick Ask exposes only six read-only KOKO tools: latest block, wallet balance, token info, token price, Sourcify verification, and stock/oracle drift.
- Tool reads use the public Robinhood Chain RPC, KyberSwap route API and Sourcify. Quick Ask does not connect a wallet or sign/submit transactions.
- The source-sync step patches the original Tools Board Model module and Agent console to share the same tab-scoped OpenRouter key and selected model with Hero Quick Ask. A model or key selected in one location is available in the others in the same tab.

## Single KOKO token contract address

Edit only `config/koko.config.json` and update `tokenContractAddress` when the official KOKO token is deployed. It must be either `null` or a valid `0x` address with 40 hexadecimal characters. The Home Hero imports this file directly; `npm run koko:sync` publishes the same value to `public/koko-config.json` for the generated Board. Start the app with `START.bat` / `npm run dev` so the sync runs automatically. Do not replace protocol, USDG, oracle, DEX, or stock-token addresses with the KOKO token CA; those identify separate live contracts.


## Intro playback behavior

The 8-second intro is shown whenever the KOKO homepage is mounted. It does not depend on cookies or sessionStorage, so an earlier browser flag cannot silently skip it. The timer starts only after video playback begins; if autoplay is blocked, the visitor can press `PLAY INTRO` or `SKIP INTRO`. The hero headline scramble starts after the intro completes or is skipped.

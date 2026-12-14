# Gaia Commons

Sovereign membership, trust, and regenerative-economy layer for the Gaia ecosystem — a public member app backed by a Cloudflare worker, KV storage, and token contracts on Base Sepolia.

Live: **https://gaia-commons.pages.dev** · Worker: `gaia-register.terexmaps.workers.dev`

## Architecture

| Piece | Tech | Location |
|---|---|---|
| Frontend | Single-file app (`index.html`) + static assets | Cloudflare Pages (`gaia-commons`) |
| API worker | `gaia-register/index.js` — member registry, vouch/flag system, ledger, sponsored EIP-712 transactions, file uploads | Cloudflare Worker + KV (`GAIA`) |
| Tokens | ERC-20-style credits (AYNI, HORA, GRATXIE, SPIRALS, ORIGEN, TERRA, GAIABIO) + soulbound DONATION | Base Sepolia (84532) |

The frontend talks only to the worker (`API_BASE`), which talks to KV and the chain. Member auth is wallet-signature based; the worker also sponsors gas via a relayer key for meta-transactions.

## Repository layout

```
index.html               # the entire member app (registration, passport, marketplace, community, dashboard)
assets/                  # logos and imagery
certificado-*.png        # generated client-side (canvas) — not a stored asset
gaia-register/
  index.js               # worker source (recovered from deployed bundle — see note)
  wrangler.toml          # worker + KV binding config
  package.json
contracts/
  README.md              # deployed contract addresses (sources pending)
LICENSE                  # AGPL-3.0
```

## Worker endpoints (selection)

`POST /register` · `GET /ledger?address=` · `GET /profile?address=` · `GET /myfile?key=&address=` · `POST /members/edit` (admin) · `POST /vouch` · `POST /flag` · `GET /pending` · `GET/POST /contributors` · `GET /directory` · `GET /offers` · `POST /hours` · `POST /register-files` · `GET /chain/config` · `GET /chain/balance` · `POST /chain/prepare` · `POST /chain/relay` · `GET /chain/seeds`

## Deploy

Frontend: `wrangler pages deploy .` (or connect the Pages project to this repo).
Worker: `cd gaia-register && npm install && npx wrangler deploy` — requires KV namespace `GAIA` and secrets `RELAYER_KEY`, `LANDING_ADMIN_TOKEN` (set via `wrangler secret put`, never committed).

## Note on provenance

The worker source was recovered from the live Cloudflare deployment bundle (`workers/scripts/.../content/v2`) after the local working copy was lost — it is the exact deployed code, reformatted only by an added `ethers` import and `__name` helper shim. The original `.sol` contract sources for the 8 Base Sepolia tokens were not recoverable (contracts unverified on Basescan); addresses are documented in `contracts/README.md`.

## License

**AGPL-3.0** — see `LICENSE`. Copyleft: derivative works and network deployments must remain open source.

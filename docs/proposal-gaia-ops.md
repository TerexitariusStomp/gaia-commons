# Gaia Ops — Scoped Development Proposal

**Prepared for:** Gaia Commons / Gran Alianza Gaia
**Date:** December 2026
**Reference spec:** Pasaporte Gaia v3.1 (master ecosystem roadmap)
**Codebase:** https://github.com/TerexitariusStomp/gaia-commons (AGPL-3.0, fully open source)

---

## 1. What Gaia Ops is

**Gaia Ops = internal operations + trust layer for the Commons team, partners and allies — interoperating with the public app and whatever knowledge tools are kept.**

The positioning, in concrete terms:

- **Trust/governance spine**: identities, credentials, vouches, badges — all wallet-bound and on-chain. The layer that makes everything else verifiable.
- **Governance → execution**: proposals, consent, decisions that actually settle to payments and wallet activity — not "Manual."
- **DAO ↔ legal entity ↔ wallets ↔ bank**: the connection nobody else in the stack touches.
- **"Future IXO" is already built**: the existing Gaia stack (member registry, on-chain vouches, sponsored transactions, token layer) is the decentralized-identity layer, built for Gaia specifically.

Gaia Ops does **not** try to compete with Coda at docs, Arcos at network mapping, or Drive at file storage. It is the trust/governance/economic spine those tools lack.

## 2. Delivery structure — Phase 1 in paid sub-milestones

**Phase 1 = Gaia Ops.** It is delivered as separately priced sub-milestones — each fixed price, paid before work starts. No single payment covers all of Phase 1; each sub-milestone below has its own scope and price.

### Phase 1a — Trust Seal Core v1 — **$5,000 USD**

Sized to the current funding window:

- **CC data model** — 5 canonical states (T1 autodeclarado → Pre-T2 → T2 pares → T3 guardianes), E0–E4 evidence depth, validity states (vigente/vencido/retirado/revocado), review mode
- **Standardized CC form** — context, relationship duration, excluded matters, interest declaration, 5 questions with observable-fact fields and 5 observation options, 12/24-month expiry, per-granter active limits, no-family rule
- **Aggregated public summaries** — granter identity protected unless consent given
- **Member trust view** — CC list with state/evidence/validity badges
- **Mandala v1** — qualitative 9-dimension × 3-sphere view (SER/HACER/CUSTODIAR), no universal score

*Explicitly deferred to later sub-milestones:* interactive 7-principles module, T4 external certification, self-serve T2→T3 transitions, Territorial/Regenerativa dimensions requiring GI3CF backing.

### Phase 1b — Internal Ops Dashboard — **$8,000–15,000 USD**

The ops surface for the Commons team: member operations views, roles/permissions, onboarding pipeline, activity feeds — the internal counterpart to the public app, on its own frontend and database as agreed.

### Phase 1c — Governance → Execution — **$8,000–15,000 USD**

Proposals, consent rounds, decisions settling to payments and wallet activity; DAO ↔ legal entity ↔ wallets ↔ bank connection layer.

### Phase 1d — Flag & Care System — **$8,000–12,000 USD**

Full 8-color flag system per spec §27–29: two subsystems (general + mandate), Support/Rejection counters, guardian moderation (1/3 quorum), restorative justice hooks, care/escalation colors with restricted access.

### Phase 1e — Missions, Academy & Credentials — **$6,000–10,000 USD**

Gaia Missions catalog tied to the 16 Academy faculties, verifiable micro-credentials issued as **IXO-compatible SD-JWT verifiable credentials** (see §4), evidence stored on IPFS.

### Phase 1f — Decentralized Visas — **$5,000–8,000 USD**

Five visa types (NOMADE, TERRA, Custodio Local, Academia seals, Visa Solidaria) as non-fungible digital certificates with QR/NFC offline validation.

### Phase 1g — AYNI-Troken Mutual Credit — **$8,000–15,000 USD**

Local mutual-credit ledger: offer/needs matching, credit issuance within council-approved limits, Mercado Gaia integration. Gated by the spec's Puerta 3 quality gate (multisig treasury + 60% local offer).

### Phase 1h — Marketplace Web3 Layer — **$8,000–15,000 USD**

Turns an existing marketplace frontend into a fully web3-functional one on top of the existing stack:

- **Order lifecycle** — listing → order → fulfillment → completion states
- **Payment rails** — escrow or milestone releases (Safe multisig or a small escrow contract), not tip-style transfers
- **Reputation hooks** — completion tied to vouches/CCs/flags so trust follows the trade
- **Pricing logic** — AYNI/HORA-denominated orders alongside fiat display
- **SEMO interop option** — if SEMO marketplace is used instead of/alongside the own marketplace: API integration layer mapping their catalog/orders to Gaia identity + payments

## 3. Later phases (roadmap context)

- **Phase 2 — GI3CF/GRID, trusts & offline — $30,000–50,000 USD + hardware at cost**: GRID dashboard, TERRA/GAIABIO land trusts, ESP32/NFC offline nodes, Seeds program completion, quarterly proof-of-reserves.
- **Phase 3 — Federation, auditable AI, GAIAUSD — scoped separately**: IXO federation, ERC-8004 agent identities for Gaia GPS/Copilot, GAIAUSD ramp, Regenerative Basic Income.

## 4. Interoperability (by design, not bolt-on)

| System | Integration |
|---|---|
| **IXO** | Gaia credentials issued as SD-JWT VCs through IXO Credentials (live on mainnet); OpenID4VCI/4VP issuance and revocation. Gaia = application, IXO = credential rail. |
| **Arcos / Catalist** | Complementary layers: Gaia wallet-bound credentials power Arcos member profiles; Arcos knowledge maps feed the Gaia directory. |
| **MAP** | If Catalist unifies on MAP, Gaia's trust layer ships as MAP-compatible attestations — vouches/CCs become portable credentials, not a parallel system. |
| **Eutopia Society** | Lightest first step: portable Gaia passport/DID + CC recognition as trust signals. Deeper directory/member sync is a later milestone. |
| **Human Passport** | Anti-sybil Capa-0 verification (spec Puerta 1) via human.tech — no government ID required. |
| **Safe** | 3-of-5 multisig treasuries for AYNI credit and funds, per spec. |

## 5. Access & infrastructure structure

To remove single-point-of-control risk:

- **Cloudflare**: migrate `gaia-commons` Pages + `gaia-register` worker + KV to a Gaia-owned Cloudflare account (or add Gaia admins); admin token rotated and shared via secure channel
- **Contracts**: on mainnet migration, ownership moves to the multi-guardian Safe specified in the roadmap (3-of-5); testnet contracts remain as reference
- **Repo**: all code public on GitHub under AGPL-3.0 — no proprietary lock-in

## 6. Working terms

- Fixed price per sub-milestone; **paid before work begins**
- Source-available delivery at every step; repo updated continuously
- Review cycles built into each sub-milestone
- Phase 1a can start as soon as payment clears; the written scope above is binding for that sub-milestone

---

*Questions or adjustments welcome — this is a living document and can be revised before Phase 1a kickoff.*

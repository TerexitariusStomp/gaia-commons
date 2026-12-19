# Gaia Ops — Scoped Development Proposal

**Prepared for:** Gaia Commons / Gran Alianza Gaia
**Date:** December 2026
**Reference spec:** Pasaporte Gaia v3.1 (master ecosystem roadmap)
**Codebase:** https://github.com/TerexitariusStomp/gaia-commons (AGPL-3.0, fully open source)

---

## 1. Where things stand

The existing Gaia Commons app covers approximately **Phase 1** of the roadmap: member registry, wallet-bound identity, vouch/verification flow, flags, hours ledger, marketplace directory, donation rails, and the 8 token contracts on Base Sepolia. That foundation is live and stable.

The next development phase — **Phase 2** in the roadmap document — is where the fundable scope sits: the trust seal, the flag/care system, missions & credentials, decentralized visas, and AYNI mutual credit.

## 2. Proposed structure: paid milestones, scoped and fixed

Each milestone is a fixed price, paid before work starts. No time-bank, no equity, no IP claims — all deliverable code is open source under AGPL-3.0.

### Phase 2a — Trust Seal Core v1 — **$5,000 USD**

The foundation of the trust layer, sized to the current funding window:

- **CC data model** — 5 canonical states (T1 autodeclarado → Pre-T2 → T2 pares → T3 guardianes), E0–E4 evidence depth, validity states (vigente/vencido/retirado/revocado), review mode
- **Standardized CC form** — context, relationship duration, excluded matters, interest declaration, 5 questions with observable-fact fields and 5 observation options, 12/24-month expiry, per-granter active limits, no-family rule
- **Aggregated public summaries** — granter identity protected unless consent given
- **Member trust view** — CC list with state/evidence/validity badges
- **Mandala v1** — qualitative 9-dimension × 3-sphere view (SER/HACER/CUSTODIAR), no universal score

*Explicitly deferred to later milestones:* interactive 7-principles module, T4 external certification, self-serve T2→T3 transitions, Territorial/Regenerativa dimensions requiring GI3CF backing.

### Phase 2b — Flag & Care System — **$8,000–12,000 USD**

Full 8-color flag system per spec §27–29: two subsystems (general + mandate), Support/Rejection counters, guardian moderation (1/3 quorum), restorative justice hooks, care/escalation colors with restricted access.

### Phase 2c — Missions, Academy & Credentials — **$6,000–10,000 USD**

Gaia Missions catalog tied to the 16 Academy faculties, verifiable micro-credentials issued as **IXO-compatible SD-JWT verifiable credentials** (see §4), evidence stored on IPFS.

### Phase 2d — Decentralized Visas — **$5,000–8,000 USD**

Five visa types (NOMADE, TERRA, Custodio Local, Academia seals, Visa Solidaria) as non-fungible digital certificates with QR/NFC offline validation.

### Phase 2e — AYNI-Troken Mutual Credit — **$8,000–15,000 USD**

Local mutual-credit ledger: offer/needs matching, credit issuance within council-approved limits, Mercado Gaia integration. Gated by the spec's Puerta 3 quality gate (multisig treasury + 60% local offer).

### Phase 3 — GI3CF/GRID, trusts & offline — **$30,000–50,000 USD + hardware at cost**

GRID dashboard, TERRA/GAIABIO land trusts, ESP32/NFC offline nodes, Seeds program completion, quarterly proof-of-reserves.

### Phase 4 — Federation, auditable AI, GAIAUSD — **scoped separately**

IXO federation, ERC-8004 agent identities for Gaia GPS/Copilot, GAIAUSD ramp, Regenerative Basic Income distribution.

## 3. Access & infrastructure structure

To remove single-point-of-control risk:

- **Cloudflare**: migrate `gaia-commons` Pages + `gaia-register` worker + KV to a Gaia-owned Cloudflare account (or add Gaia admins); admin token rotated and shared via secure channel
- **Contracts**: on mainnet migration, ownership moves to the multi-guardian Safe specified in the roadmap (3-of-5); testnet contracts remain as reference
- **Repo**: all code public on GitHub under AGPL-3.0 — no proprietary lock-in

## 4. Interoperability (by design, not bolt-on)

| System | Integration |
|---|---|
| **IXO** | Gaia credentials issued as SD-JWT VCs through IXO Credentials (live on mainnet); OpenID4VCI/4VP issuance and revocation. Gaia = application, IXO = credential rail. |
| **Arcos / Catalist** | Complementary layers: Gaia wallet-bound credentials power Arcos member profiles; Arcos knowledge maps feed the Gaia directory. |
| **MAP** | If Catalist unifies on MAP, Gaia's trust layer ships as MAP-compatible attestations — vouches/CCs become portable credentials, not a parallel system. |
| **Eutopia Society** | Lightest first step: portable Gaia passport/DID + CC recognition as trust signals. Deeper directory/member sync is a later milestone. |
| **Human Passport** | Anti-sybil Capa-0 verification (spec Puerta 1) via human.tech — no government ID required. |
| **Safe** | 3-of-5 multisig treasuries for AYNI credit and funds, per spec. |

## 5. Working terms

- Fixed price per milestone; **paid before work begins**
- Source-available delivery at every step; repo updated continuously
- Review cycles built into each sub-milestone
- Phase 2a can start as soon as payment clears; the written scope above is binding for that milestone

---

*Questions or adjustments welcome — this is a living document and can be revised before Phase 2a kickoff.*

# Gaia Commons — deployed contracts

All contracts are deployed on **Base Sepolia (chainId 84532)** and are currently **unverified on Basescan**. The original `.sol` sources were lost with the local working copy; the addresses below are the live deployments referenced by the worker (`/landing/chain/config`).

Sources will be republished (or rewritten equivalents deployed and documented) in a future milestone.

| Symbol | Name | Address |
|---|---|---|
| AYNI | AYNI-TROKEN | `0xdB6Cd4978d349C2eAEDaC6080C03b1fE8d1C4004` |
| HORA | HORA(S) Time Credit | `0x0EAdA2E6DC1D2B42ADc0F76765eE1d5077c0aaBF` |
| GRATXIE | GRATXIE Gratitude | `0x8451B69adce5Aa7018DDfb97444b21bE5d6C11aA` |
| SPIRALS | SPIRALS Value Unit | `0x9D06c8A07965Cd23C5EA0A53B32c4e99226BaB06` |
| ORIGEN | ORIGEN Value Unit | `0x17D251C9206a31280A8a5F9C58B94E86C58b311a` |
| TERRA | TERRA Value Unit | `0x57cC469a953b698aE4cdd8919277D5cDD90A95d1` |
| GAIABIO | GAIABIO Value Unit | `0x3e3A48bf2e3Cd9ae23318f6e1Ef8516D474f06d5` |
| DONATION | DONATION Recognition (soulbound) | `0xcf7a68e6EA4466C0F3eB40276c2c34C0E8eC69a0` |

## Known interface (from worker ABIs)

Tokens expose: `transferWithSignature(from,to,amount,deadline,v,r,s)` (EIP-712 gasless transfers relayed by the worker), `balanceOf`, `nonces`, `mint(to,amount,reason)` (guardian/council-gated), plus seed lifecycle methods on the SPIRALS family (`plantSeedWithSignature`, `harvestSeedWithSignature`, `claimAirdropWithSignature`).

Relevant wallets: relayer/sponsored-gas `0x4c7B1125aD35173491fFcF56D7d48db50C29658d` (also listed as a contributor); member example `0x888921b748c6357d0297eb3b954682a8ac507e61`.

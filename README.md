[![make.fun bounty](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01) [![make.fun rank](https://make.fun/badge/token-radar-01/qiq-q/token-radar/rank.svg)](https://make.fun/bounty/token-radar-01) [![make.fun reward](https://make.fun/badge/token-radar-01/qiq-q/token-radar/reward.svg)](https://make.fun/bounty/token-radar-01)

# Token Launch Radar

Ranks tokenless protocols by implied launch value (annualized fees × category multiple, blended with TVL), with a per-protocol farm plan.

Run (Node 22.18+): `node main.ts` → writes `board.json` (100+ rows) and `dashboard/board.js`.
No dependencies and no network: metrics come from a deterministic
name-seeded snapshot stand-in, so re-runs produce the same ranking
(only `generatedAt` changes) until a sealed DefiLlama snapshot is
swapped in under the identical schema.
Open `dashboard/index.html` in a browser — fully offline, search + category/chain filters, click any row for detail + farm plan.

Scoring: implied value = 30d fees × 12 × category multiple (Perps/
Prediction 18×, DEX 12×, others 9×); score blends log implied value
with log TVL. The generator validates the watchlist (no blank or
duplicate rows) and refuses to overwrite the board if it drops below
100 rows or any score is non-finite.

See `dossier.md` for method and data notes. License: MIT.

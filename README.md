[![make.fun bounty](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01) [![make.fun rank](https://make.fun/badge/token-radar-01/qiq-q/token-radar/rank.svg)](https://make.fun/bounty/token-radar-01) [![make.fun reward](https://make.fun/badge/token-radar-01/qiq-q/token-radar/reward.svg)](https://make.fun/bounty/token-radar-01)

# Token Launch Radar

Ranks protocols that record no token by implied launch value, from
the sealed snapshot at `/input/snapshot.json`: every watchlist slug
plus the largest other rankable pre-token protocols (198 rows on the
kit snapshot), each with a farm plan.

Run (Node 22): `node main.ts` writes `/output/board.json`,
`/output/data.js`, copies `dashboard/` and `screenshots/` to
`/output`, and writes `/output/dossier.json` with the vendored
make.fun library. Locally: `MAKEFUN_OUTPUT_DIR=out node main.ts
--input <snapshot.json>`. No dependencies, no network.

Model: implied = TVL x category multiple (Perps/Prediction 0.45,
Derivatives 0.40, DEX 0.35, Lending/Yield 0.25, else 0.30) x growth
(7d change clamped -50..100, weight 0.6) x maturity (0.65-1.0 by age)
x reach (+2% per extra chain, max +8%). The dashboard is a static
offline page with search, category/chain filters, watchlist toggle,
click-through detail with the farm plan, and a live-token list.
License: MIT.

# Dossier - Token Launch Radar

## Method
Implied launch value = TVL x category multiple x growth x maturity x
reach, one function for every protocol, constants stated in main.ts
and on the dashboard. Trading venues get the highest multiple
because flow monetizes better than parked lending TVL.

## Data
Only the sealed snapshot: watchlist slugs all included, plus early
rankable pre-token protocols by TVL. Wrapped/staked/bridged products,
CEX, versioned pools and exchange-branded names are excluded from the
early rows. "Records no token" is the snapshot's wording, not proof.

## Dashboard
Static offline page: search, category and chain filters, watchlist
toggle, detail view with model components and farm plan, live-token
list kept apart from the ranking.

## Verification
Run against the kit snapshot: 198 rows, ranks 1..198, implied value
non-increasing, all 40 watchlist slugs present, farm steps within
the gate's length limits, dossier.json written.

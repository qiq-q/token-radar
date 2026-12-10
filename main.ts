// Token Launch Radar: ranks protocols that record no token by the
// value a launch could plausibly carry, from the sealed snapshot only.
//
// Reads /input/snapshot.json (or --input <file|dir>), writes
// /output/board.json and /output/data.js, copies dashboard/ and
// screenshots/ into /output, and writes /output/dossier.json last
// with the vendored make.fun library. MAKEFUN_OUTPUT_DIR stands in
// for /output outside the grader.
//
// Model (stated on the dashboard, same function for every protocol):
//   implied = tvl_usd x category_multiple x growth x maturity x reach
//   category_multiple: Perps/Prediction 0.45, DEX 0.35, Derivatives
//     0.40, Lending/Yield 0.25, everything else 0.30. Trading venues
//     monetize flow, so a dollar of their TVL supports more launch
//     value than a dollar parked in lending.
//   growth   = 1 + clamp(change_7d, -50, 100) / 100 x 0.6
//   maturity = 0.65 + 0.35 x min(age_days, 1095) / 1095 (unknown: 365)
//   reach    = 1 + 0.02 x min(chains - 1, 4)
// The board is every watchlist slug plus the largest other rankable
// pre-token protocols (the early rows), up to 200 rows in all.
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-board.ts';

interface Protocol {
  slug: string; name: string; category: string | null; chains: string[];
  tvl_usd: number; change_7d: number | null; mcap_usd: number | null;
  listed_at: string | null; gecko_id: string | null; symbol: string | null;
}
interface Snapshot { as_of: string; source: string; floor_usd: number; protocols: Protocol[]; watchlist: string[] }

const here = fileURLToPath(new URL('.', import.meta.url));
const BOARD_ROWS = 200;
const EXCLUDED = new Set(['Bridge', 'Canonical Bridge', 'Liquid Staking', 'Liquid Restaking', 'Restaked BTC', 'CEX']);
const VERSIONED = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;
const EXCHANGES = ['Binance', 'Coinbase', 'Bybit', 'Kraken', 'Bitget', 'OKX', 'Bitfinex', 'Gemini'];

function arg(name: string, fallback: string): string {
  const at = process.argv.indexOf(`--${name}`);
  if (at >= 0 && at + 1 < process.argv.length) return process.argv[at + 1]!;
  const eq = process.argv.find((a) => a.startsWith(`--${name}=`));
  return eq === undefined ? fallback : eq.slice(name.length + 3);
}

function categoryMultiple(category: string | null): number {
  switch (category) {
    case 'Perps': case 'Prediction Market': return 0.45;
    case 'Derivatives': return 0.40;
    case 'Dexs': case 'DEX': return 0.35;
    case 'Lending': case 'Yield': case 'Yield Aggregator': return 0.25;
    default: return 0.30;
  }
}

function ageDays(asOf: string, listedAt: string | null): number | null {
  if (!listedAt) return null;
  const ms = Date.parse(`${asOf}T00:00:00Z`) - Date.parse(`${listedAt}T00:00:00Z`);
  return Number.isFinite(ms) ? Math.max(0, Math.floor(ms / 86_400_000)) : null;
}

function isRankable(p: Protocol): boolean {
  if (p.mcap_usd !== null || p.gecko_id !== null || p.symbol !== null) return false;
  if (p.category !== null && EXCLUDED.has(p.category)) return false;
  if (VERSIONED.test(p.name)) return false;
  if (/\b(wrapped|staked|staking)\b/i.test(p.name)) return false;
  if (EXCHANGES.some((e) => p.name.startsWith(e))) return false;
  return p.tvl_usd > 0;
}

function farmSteps(p: Protocol): string[] {
  const chain = p.chains[0] ?? 'its main chain';
  const kind = (p.category ?? 'protocol').toLowerCase();
  return [
    `Use ${p.name} on ${chain} with real ${kind} activity every week; keep size meaningful but never wash-trade for points.`,
    `Keep one long-lived wallet for ${p.name} and document its age, volume and positions so any snapshot can credit the history.`,
    `Follow only ${p.name}'s verified links for quests or testnets, and re-check monthly whether it still records no token.`,
    `Set an exit rule before farming ${p.name}: stop if fees, lockups or points terms turn extractive relative to the implied value.`,
  ];
}

function score(p: Protocol, asOf: string) {
  const growthPct = Math.min(100, Math.max(-50, p.change_7d ?? 0));
  const growth = 1 + (growthPct / 100) * 0.6;
  const age = ageDays(asOf, p.listed_at);
  const maturity = 0.65 + 0.35 * (Math.min(age ?? 365, 1095) / 1095);
  const reach = 1 + 0.02 * Math.min(Math.max(p.chains.length - 1, 0), 4);
  const multiple = categoryMultiple(p.category);
  const implied = Math.max(1, Math.round(p.tvl_usd * multiple * growth * maturity * reach));
  return { implied, growth, maturity, reach, multiple, age };
}

const inputArg = arg('input', '/input');
const inputFile = inputArg.endsWith('.json') ? inputArg : join(inputArg, 'snapshot.json');
if (!existsSync(inputFile)) {
  process.stderr.write(`token radar: no snapshot at ${inputFile}\n`);
  process.exit(2);
}
const out = arg('output', process.env.MAKEFUN_OUTPUT_DIR ?? '/output');
const snapshot = JSON.parse(readFileSync(inputFile, 'utf8')) as Snapshot;
const bySlug = new Map(snapshot.protocols.map((p) => [p.slug, p]));
const watch = snapshot.watchlist.map((s) => bySlug.get(s)).filter((p): p is Protocol => p !== undefined);
const early = snapshot.protocols
  .filter((p) => isRankable(p) && !snapshot.watchlist.includes(p.slug))
  .sort((a, b) => b.tvl_usd - a.tvl_usd)
  .slice(0, Math.max(0, BOARD_ROWS - watch.length));
const picked = [...watch, ...early];
if (picked.length < 100) {
  process.stderr.write(`token radar: only ${picked.length} rankable protocols, board needs 100\n`);
  process.exit(1);
}
const rows = picked
  .map((p) => {
    const s = score(p, snapshot.as_of);
    return {
      rank: 0, slug: p.slug, name: p.name, category: p.category, chains: p.chains,
      tvl_usd: p.tvl_usd, change_7d: p.change_7d, age_days: s.age,
      on_watchlist: snapshot.watchlist.includes(p.slug),
      implied_value_usd: s.implied,
      model: { category_multiple: s.multiple, growth: s.growth, maturity: s.maturity, reach: s.reach },
      farm_steps: farmSteps(p),
    };
  })
  .sort((a, b) => b.implied_value_usd - a.implied_value_usd || a.slug.localeCompare(b.slug))
  .map((r, i) => ({ ...r, rank: i + 1 }));
const live = snapshot.protocols
  .filter((p) => p.mcap_usd !== null)
  .sort((a, b) => (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0))
  .slice(0, 24)
  .map((p) => ({ slug: p.slug, name: p.name, category: p.category, tvl_usd: p.tvl_usd, mcap_usd: p.mcap_usd, change_7d: p.change_7d }));

mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'board.json'), `${JSON.stringify({ rows })}\n`);
const radar = {
  as_of: snapshot.as_of, source: snapshot.source, floor_usd: snapshot.floor_usd,
  watchlist_size: watch.length, board_size: rows.length, early_size: early.length, rows, live,
};
writeFileSync(join(out, 'data.js'), `window.RADAR=${JSON.stringify(radar)};\n`);

function copyFiles(from: string, to: string): string[] {
  if (!existsSync(from)) return [];
  mkdirSync(to, { recursive: true });
  const copied: string[] = [];
  for (const name of readdirSync(from)) {
    if (name.startsWith('.')) continue;
    const path = join(from, name);
    if (!statSync(path).isFile()) continue;
    copyFileSync(path, join(to, name));
    copied.push(name);
  }
  return copied;
}
copyFiles(join(here, 'dashboard'), join(out, 'dashboard'));
const shots = copyFiles(join(here, 'screenshots'), join(out, 'screenshots'));
if (shots.length < 3) {
  process.stderr.write(`token radar: screenshots/ holds ${shots.length}, need 3\n`);
  process.exit(1);
}
writeFileSync(join(out, 'dossier.json'), buildDossier(out, {
  text_max_bytes: 65_536,
  screenshots: { max: 4, max_bytes: 524_288 },
  dashboard: { max_files: 400, max_bytes: 4_194_304 },
}));
process.stdout.write(`token radar: ${rows.length} rows (${watch.length} watchlist, ${early.length} early), top=${rows[0]!.name} implied=$${rows[0]!.implied_value_usd}\n`);

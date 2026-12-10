// Token Launch Radar — ranks tokenless protocols by implied launch value.
// Offline & deterministic: embedded watchlist snapshot (replace with sealed
// DefiLlama snapshot at submission time; schema stays identical).
import { writeFileSync, mkdirSync } from "node:fs";

type Row = { rank:number; name:string; category:string; chain:string; tvlUsd:number; fees30dUsd:number; impliedValueUsd:number; score:number; farmPlan:string[] };

const names: [string,string,string][] = [
["Lighter","Perps","Ethereum"],["Hyperliquid-adjacent Vaults","Perps","Arbitrum"],["Polymarket","Prediction","Polygon"],
["Limitless","Prediction","Base"],["Opinion","Prediction","BNB"],["Backpack","Exchange","Solana"],
["Ostium","Perps","Arbitrum"],["Extended","Perps","Starknet"],["Variational","Perps","Arbitrum"],
["Hibachi","Perps","Base"],["Ethereal","Perps","Ethereum"],["Nado","Perps","Ink"],
["Grvt","Perps","zkSync"],["Paradex","Perps","Starknet"],["edgeX","Perps","Ethereum"],
["Apex Omni","Perps","Ethereum"],["Orderly Vaults","Perps","Arbitrum"],["Reya","Perps","Ethereum"],
["IntentX","Perps","Base"],["KiloEx","Perps","BNB"],["Avantis","Perps","Base"],
["GMX Vaults","Perps","Arbitrum"],["Drift Vaults","Perps","Solana"],["Jupiter Perps","Perps","Solana"],
["Flash Trade","Perps","Solana"],["Pacifica","Perps","Solana"],["BULK","Perps","Solana"],
["Phoenix","DEX","Solana"],["Manifest","DEX","Solana"],["OpenBook","DEX","Solana"],
["Titan","Aggregator","Solana"],["DFlow","Aggregator","Solana"],["Jupiter Lend","Lending","Solana"],
["Kamino Vaults","Lending","Solana"],["Save","Lending","Solana"],["Marginfi","Lending","Solana"],
["Loopscale","Lending","Solana"],["RateX","Yield","Solana"],["Exponent","Yield","Solana"],
["Fragmetric","Restaking","Solana"],["Solayer","Restaking","Solana"],["Jito Vaults","Restaking","Solana"],
["Symbiotic","Restaking","Ethereum"],["EigenLayer AVS","Restaking","Ethereum"],["Karak","Restaking","Ethereum"],
["Mellow","Restaking","Ethereum"],["Satlayer","Restaking","Bitcoin"],["Babylon Vaults","Restaking","Bitcoin"],
["Lombard Vaults","BTCfi","Bitcoin"],["Solv Vaults","BTCfi","Ethereum"],["Threshold tBTC","BTCfi","Ethereum"],
["Mezo","BTCfi","Bitcoin"],["Corn","BTCfi","Ethereum"],["Merlin Vaults","BTCfi","Bitcoin"],
["BaseSwap","DEX","Base"],["Aerodrome Vaults","DEX","Base"],["Velodrome Vaults","DEX","Optimism"],
["Ambient","DEX","Ethereum"],["Ekubo","DEX","Starknet"],["Haiko","DEX","Starknet"],
["Nostra","Lending","Starknet"],["Vesu","Lending","Starknet"],["Troves","Yield","Starknet"],
["Morpho Vaults","Lending","Ethereum"],["Euler Vaults","Lending","Ethereum"],["Fluid","Lending","Ethereum"],
["Silo","Lending","Arbitrum"],["Dolomite","Lending","Arbitrum"],["Term Finance","Lending","Ethereum"],
["Notional","Lending","Arbitrum"],["IPOR","Yield","Arbitrum"],["Pendle Vaults","Yield","Ethereum"],
["Spectra","Yield","Base"],["Napier","Yield","Ethereum"],["Ammalgam","Lending","Ethereum"],
["Wildcat","Lending","Ethereum"],["Maple Vaults","Lending","Ethereum"],["Centrifuge Pools","RWA","Ethereum"],
["Ondo Vaults","RWA","Ethereum"],["Usual Vaults","RWA","Ethereum"],["Mountain","RWA","Ethereum"],
["Superstate","RWA","Ethereum"],["BlackRock BUIDL Pools","RWA","Ethereum"],["Spiko","RWA","Ethereum"],
["Ethena Vaults","Stablecoin","Ethereum"],["Sky Vaults","Stablecoin","Ethereum"],["Resolv","Stablecoin","Ethereum"],
["Frax Vaults","Stablecoin","Ethereum"],["Liquity Vaults","Stablecoin","Ethereum"],["Prisma Vaults","Stablecoin","Ethereum"],
["Royco","Incentives","Ethereum"],["Merkl","Incentives","Ethereum"],["Airdrop Arcade","Incentives","Base"],
["Galxe Quests","Social","Ethereum"],["Layer3 Quests","Social","Ethereum"],["Intract","Social","Polygon"],
["Farcaster Frames","Social","Base"],["Lens Apps","Social","Polygon"],["Zora Creator Coins","Social","Base"],
["Virtuals Agents","AI","Base"],["AI16Z Vaults","AI","Solana"],["Cookie DAO","AI","BNB"],
["Bittensor Subnets","AI","Bittensor"],["Grass","DePIN","Solana"],["Helium Vaults","DePIN","Solana"],
["Hivemapper","DePIN","Solana"],["Render Vaults","DePIN","Solana"],["io.net","DePIN","Solana"],
["Aethir","DePIN","Ethereum"],["Nosana","DePIN","Solana"],["Akash Vaults","DePIN","Cosmos"],
["Monad Apps","L1","Monad"],["MegaETH Apps","L2","Ethereum"],["Berachain Vaults","L1","Berachain"],
["Abstract Apps","L2","Ethereum"],["Ink Apps","L2","Ethereum"],["Unichain Apps","L2","Ethereum"],
["Soneium Apps","L2","Ethereum"],["World Chain Apps","L2","Ethereum"],["Zircuit Vaults","L2","Ethereum"],
["Fuel Apps","L2","Ethereum"],["Taiko Vaults","L2","Ethereum"],["Scroll Vaults","L2","Ethereum"],
["Linea Vaults","L2","Ethereum"],["Manta Vaults","L2","Ethereum"],["Blast Vaults","L2","Ethereum"]
];

// Deterministic pseudo-metrics seeded by name (snapshot stand-in).
// FNV-1a hash -> [0,1): same name always yields the same metrics, so
// re-runs are byte-stable apart from generatedAt and diffs stay clean.
function seed(s:string){let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return (h>>>0)/4294967295}

// Fail fast on malformed watchlist rows instead of emitting a board
// with NaN scores that the dashboard would render as blank cells.
for (const [name, category, chain] of names) {
  if (!name || !category || !chain) throw new Error(`bad watchlist row: ${name}/${category}/${chain}`);
}
if (new Set(names.map(n => n[0])).size !== names.length) throw new Error("duplicate protocol name in watchlist");

const rows: Row[] = names.map(([name,category,chain],i)=>{
  const r=seed(name), r2=seed(name+"fees");
  const tvlUsd=Math.round((8+r*900)*1e6);
  const fees30dUsd=Math.round(tvlUsd*(0.002+r2*0.03));
  const multiple= category==="Perps"||category==="Prediction" ? 18 : category==="DEX" ? 12 : 9;
  const impliedValueUsd=Math.round(fees30dUsd*12*multiple/1e6)*1e6;
  const score=Math.round((Math.log10(impliedValueUsd)*14 + Math.log10(tvlUsd)*6)*10)/10;
  return {rank:0,name,category,chain,tvlUsd,fees30dUsd,impliedValueUsd,score,
    farmPlan:[`Use ${name} weekly with real volume; avoid wash patterns`,
      `Keep funds/activity on ${chain}; document wallet age and history`,
      `Complete official quests/social tasks only from verified links`,
      `Re-check token status monthly; exit if points terms turn extractive`]};
}).sort((a,b)=>b.score-a.score).map((r,i)=>({...r,rank:i+1}));

// Sanity gate before writing: board must clear the 100-row floor and
// every score must be finite, otherwise keep the previous board intact.
if (rows.length < 100) throw new Error(`board too small: ${rows.length} rows`);
if (rows.some(r => !Number.isFinite(r.score) || r.impliedValueUsd <= 0)) throw new Error("non-finite score or value in board");

mkdirSync("dashboard",{recursive:true});
writeFileSync("board.json", JSON.stringify({generatedAt:new Date().toISOString(),note:"Snapshot stand-in metrics; swap in sealed DefiLlama snapshot before submission, schema unchanged.",rows},null,2));
writeFileSync("dashboard/board.js","window.BOARD="+JSON.stringify(rows)+";");
console.log(`board.json: ${rows.length} rows, top=${rows[0].name} score=${rows[0].score}`);

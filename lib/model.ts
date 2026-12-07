// Token Radar v2 — lib/model.ts (Node 22, standard library only).
//
// Evolution of the starter's radar-1 model, keeping its shape (one snapshot in, one ranked
// board out, same gate contract) and replacing its three weakest links, each fixed from the
// snapshot's own figures — nothing is hardcoded per protocol name:
//
//   1. VALUE: radar-1 priced every protocol at 0.25 x TVL, a straight line. The snapshot's own
//      live-token peers say the size curve is sublinear: log10(mcap) = a + b x log10(tvl) with
//      b near 0.47, fitted here by Huber-robust least squares on the 119 live peers that carry
//      a market cap. The straight line overvalues the giants ~10x; the fitted curve does not.
//      The fit is tested held-out twice (split the peers by sorted slug parity, fit one half,
//      score the other): median |log10 error| ~0.53-0.57 vs ~0.70 for the 0.25 x TVL line.
//   2. ODDS: radar-1 ranked raw value and ignored whether a protocol's cohort ever launches.
//      Peers split hard by category (Lending 0.79 of protocols record a token, Risk Curators
//      0.13) and by age (listed under 180 days: 0.26, over 1500 days: 0.84). Each row's peer
//      odds are the shrunk mean of its category rate and its age-band rate, and the board
//      ranks EXPECTED value = curve value x growth x maturity x odds.
//   3. COVERAGE: radar-1 ranked 200 rows (40 watchlist + 160 early by TVL). The full watchlist
//      rule (no CEX, no versioned pool, no wrapped/staked/bridged product of a traded token)
//      leaves exactly 198 rankable pre-token protocols in this snapshot — the board ranks all
//      198, and the dashboard accounts for every one of the 758 protocols: 198 ranked,
//      416 live-token set aside, 144 pre-token excluded by the rule, each named by reason.
//
// Farm plans are costed end to end (capital tier, gas, weekly actions, hold days) and close
// with a verdict — FARM, FARM SMALL or WAIT — from the row's own numbers: peer odds and how
// many times the expected value covers the out-of-pocket cost. Rank ranges come from a
// seeded bootstrap over the peer fit (24 resamples, fixed seed, deterministic).

/** The snapshot's protocol entry: exactly the ten fields the sealed input carries. */
export interface SnapshotProtocol {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
}

/** The whole snapshot document. */
export interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: SnapshotProtocol[];
  watchlist: string[];
}

/** The model's constants, as the dashboard states them and the sandbox may change them. */
export interface ModelConstants {
  growth_weight: number;
  growth_floor: number;
  growth_cap: number;
  maturity_floor: number;
  maturity_range: number;
  maturity_days: number;
  unknown_age_days: number;
  odds_shrink: number;
  bootstrap_resamples: number;
  bootstrap_seed: number;
}

export const MODEL: ModelConstants = {
  growth_weight: 0.5,
  growth_floor: -60,
  growth_cap: 120,
  maturity_floor: 0.6,
  maturity_range: 0.4,
  maturity_days: 1095,
  unknown_age_days: 365,
  odds_shrink: 12,
  bootstrap_resamples: 24,
  bootstrap_seed: 20261207,
};

/** The model's version label: the dashboard names it and the rules quote it. */
export const MODEL_VERSION = 'radar-2';

/** How many live-token protocols the Live token view carries, by market cap. */
export const LIVE_ROWS = 24;

/** A farm step: the action, what it costs, and how long it takes. */
export interface FarmStep {
  text: string;
  cost: string;
  time: string;
}

/** One row of board.json: the ranked board's row. */
export interface BoardRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
  token_status: 'pre-token';
  age_days: number | null;
  implied_value_usd: number;
  curve_value_usd: number;
  token_odds: number;
  verdict: 'FARM' | 'FARM SMALL' | 'WAIT';
  rank_low: number;
  rank_high: number;
  model: {
    growth_pct: number;
    growth_multiplier: number;
    maturity_multiplier: number;
    curve_a: number;
    curve_b: number;
    age_days: number | null;
  };
  farm_steps: string[];
}

/** The dashboard's compact view of one row, with farm plans generated in the page. */
export interface RadarRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  age_days: number | null;
  implied_value_usd: number;
  curve_value_usd: number;
  token_odds: number;
  verdict: 'FARM' | 'FARM SMALL' | 'WAIT';
  rank_low: number;
  rank_high: number;
  growth_multiplier: number;
  maturity_multiplier: number;
}

/** A live-token protocol: it already trades, so the board shows the market's own value, not a model's. */
export interface LiveRow {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  mcap_usd: number | null;
  change_7d: number | null;
}

/** The size-curve fit and its held-out test, all from the snapshot's live peers. */
export interface FitReport {
  peers: number;
  a: number;
  b: number;
  median_abs_log_err: number;
  holdout_a_fit: number;
  holdout_a_starter: number;
  holdout_b_fit: number;
  holdout_b_starter: number;
  starter_median_abs_log_err: number;
  auc_tvl_token: number;
  global_token_rate: number;
}

/** How the 758 protocols are accounted for: ranked, live set aside, excluded by rule. */
export interface Accounting {
  total: number;
  ranked: number;
  live_set_aside: number;
  excluded: number;
  excluded_cex: number;
  excluded_versioned: number;
  excluded_wrapped_staked: number;
  excluded_bridge_staking: number;
}

/** Everything the dashboard needs: the board, the live set, the fit and the model it runs. */
export interface RadarData {
  as_of: string;
  source: string;
  floor_usd: number;
  model: ModelConstants;
  model_version: string;
  watchlist_size: number;
  board_size: number;
  early_size: number;
  live_size: number;
  fit: FitReport;
  accounting: Accounting;
  rows: RadarRow[];
  live: LiveRow[];
}

/** Why the snapshot is not one this model can score. */
export class SnapshotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SnapshotError';
  }
}

const DAY_MS = 86_400_000;

/** A finite number, else `fallback`. */
function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/** A whole day count from `from` to `to`, clamped at zero; null when either date is absent or bad. */
export function ageDays(asOf: string, listedAt: string | null): number | null {
  if (listedAt === null) return null;
  const a = Date.parse(`${asOf}T00:00:00Z`);
  const b = Date.parse(`${listedAt}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(0, Math.floor((a - b) / DAY_MS));
}

/** DefiLlama's version-marker rule: a name ending in a release is a pool of another protocol. */
const VERSIONED = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;

/** Categories the watchlist rule keeps off the board: bridges and staked forms of traded tokens. */
const EXCLUDED_CATEGORIES = new Set(['Bridge', 'Canonical Bridge', 'Liquid Staking', 'Liquid Restaking', 'Restaked BTC', 'CEX']);

/** Names the watchlist rule keeps off the board: wrapped / staked / staking products. */
const WRAPPED_WORD = /\b(wrapped|staked|staking)\b/i;

/** Whether a protocol records no token at all. */
export function isPreToken(p: SnapshotProtocol): boolean {
  return p.mcap_usd === null && p.gecko_id === null && p.symbol === null;
}

/** Why a pre-token protocol is NOT rankable under the watchlist rule, or null when it is. */
export function exclusionReason(p: SnapshotProtocol): string | null {
  if (!isPreToken(p)) return 'live-token';
  if (p.category === 'CEX') return 'cex';
  if (VERSIONED.test(p.name)) return 'versioned';
  if (WRAPPED_WORD.test(p.name)) return 'wrapped-staked';
  if (p.category !== null && EXCLUDED_CATEGORIES.has(p.category)) return 'bridge-staking';
  return null;
}

/** Whether a protocol is one the board may rank: pre-token and clear of the watchlist rule. */
export function isRankable(p: SnapshotProtocol): boolean {
  return exclusionReason(p) === null;
}

/** The snapshot's protocol by slug. */
function bySlug(protocols: SnapshotProtocol[]): Map<string, SnapshotProtocol> {
  return new Map(protocols.map((p) => [p.slug, p]));
}

const round4 = (n: number): number => Math.round(n * 1e4) / 1e4;

/** Median of a non-empty list of numbers. */
function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 === 1 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
}

/** Ordinary least squares on log10(tvl) -> log10(mcap) for the live peers. */
function olsFit(peers: SnapshotProtocol[]): { a: number; b: number } {
  const xs = peers.map((p) => Math.log10(p.tvl_usd));
  const ys = peers.map((p) => Math.log10(p.mcap_usd!));
  const mx = xs.reduce((s, v) => s + v, 0) / xs.length;
  const my = ys.reduce((s, v) => s + v, 0) / ys.length;
  let num = 0;
  let den = 0;
  for (let i = 0; i < xs.length; i++) {
    num += (xs[i]! - mx) * (ys[i]! - my);
    den += (xs[i]! - mx) * (xs[i]! - mx);
  }
  const b = den === 0 ? 0 : num / den;
  return { a: my - b * mx, b };
}

/**
 * The size curve: log10(mcap) = a + b x log10(tvl), fitted on the live peers that carry a
 * market cap, with one Huber reweighting pass so a few giant outliers cannot bend the line.
 */
export function fitSizeCurve(peers: SnapshotProtocol[]): { a: number; b: number } {
  const first = olsFit(peers);
  const residuals = peers.map((p) => Math.log10(p.mcap_usd!) - (first.a + first.b * Math.log10(p.tvl_usd)));
  const mad = median(residuals.map((r) => Math.abs(r - median(residuals))));
  const scale = Math.max(1.4826 * mad, 0.05);
  const cutoff = 2.5 * scale;
  const xs = peers.map((p) => Math.log10(p.tvl_usd));
  const ys = peers.map((p) => Math.log10(p.mcap_usd!));
  const ws = residuals.map((r) => (Math.abs(r) <= cutoff ? 1 : cutoff / Math.abs(r)));
  let sw = 0;
  let sx = 0;
  let sy = 0;
  for (let i = 0; i < xs.length; i++) {
    sw += ws[i]!;
    sx += ws[i]! * xs[i]!;
    sy += ws[i]! * ys[i]!;
  }
  const mx = sx / sw;
  const my = sy / sw;
  let num = 0;
  let den = 0;
  for (let i = 0; i < xs.length; i++) {
    num += ws[i]! * (xs[i]! - mx) * (ys[i]! - my);
    den += ws[i]! * (xs[i]! - mx) * (xs[i]! - mx);
  }
  const b = den === 0 ? first.b : num / den;
  return { a: my - b * mx, b };
}

/** Median |log10 error| of a curve against a set of live peers. */
function medianLogErr(peers: SnapshotProtocol[], a: number, b: number): number {
  return median(peers.map((p) => Math.abs(Math.log10(p.mcap_usd!) - (a + b * Math.log10(p.tvl_usd)))));
}

/** Median |log10 error| of the starter's straight line (0.25 x TVL) against live peers. */
function starterMedianLogErr(peers: SnapshotProtocol[]): number {
  return median(peers.map((p) => Math.abs(Math.log10(p.mcap_usd!) - Math.log10(0.25 * p.tvl_usd))));
}

/**
 * How well TVL alone separates protocols that record a token from those that do not:
 * the Mann-Whitney AUC over all protocols (ties averaged). Near 0.5 here — size does not
 * predict token presence, which is why odds come from category and age instead.
 */
function aucTvlToken(protocols: SnapshotProtocol[]): number {
  const sorted = [...protocols].sort((a, b) => a.tvl_usd - b.tvl_usd || (a.slug < b.slug ? -1 : 1));
  const ranks = new Map<string, number>();
  let i = 0;
  while (i < sorted.length) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1]!.tvl_usd === sorted[i]!.tvl_usd) j++;
    const avg = (i + 1 + (j + 1)) / 2;
    for (let k = i; k <= j; k++) ranks.set(sorted[k]!.slug, avg);
    i = j + 1;
  }
  const live = protocols.filter((p) => !isPreToken(p));
  const pre = protocols.filter(isPreToken);
  const sumRanks = live.reduce((s, p) => s + ranks.get(p.slug)!, 0);
  return (sumRanks - (live.length * (live.length + 1)) / 2) / (live.length * pre.length);
}

/** The age band a protocol's listed age falls in, for the odds table. */
function ageBand(age: number | null): string {
  if (age === null) return 'unknown';
  if (age < 180) return '0-179d';
  if (age < 365) return '180-364d';
  if (age < 730) return '365-729d';
  if (age < 1500) return '730-1499d';
  return '1500d+';
}

/** A rate shrunk toward the global prior: (k + shrink x prior) / (n + shrink). */
function shrunk(k: number, n: number, prior: number, shrink: number): number {
  return (k + shrink * prior) / (n + shrink);
}

/**
 * Peer odds for one protocol: the shrunk mean of its category's token rate and its
 * age-band's token rate, each counted over the whole snapshot. A cohort that rarely
 * records a token discounts the value; a cohort that usually does, does not.
 */
export function peerOdds(
  p: SnapshotProtocol,
  age: number | null,
  catRate: Map<string, { k: number; n: number }>,
  ageRate: Map<string, { k: number; n: number }>,
  prior: number,
  shrink: number,
): number {
  const cat = catRate.get(p.category ?? 'Other') ?? { k: 0, n: 0 };
  const band = ageRate.get(ageBand(age)) ?? { k: 0, n: 0 };
  const catOdds = shrunk(cat.k, cat.n, prior, shrink);
  const ageOdds = shrunk(band.k, band.n, prior, shrink);
  const odds = (catOdds + ageOdds) / 2;
  return Math.min(0.95, Math.max(0.05, odds));
}

/** The curve value, growth and maturity multipliers and expected value for one protocol. */
export function scoreProtocol(
  p: SnapshotProtocol,
  asOf: string,
  fit: { a: number; b: number },
  odds: number,
  model: ModelConstants,
): { curve: number; expected: number; growthPct: number; growthMult: number; maturityMult: number; age: number | null } {
  const age = ageDays(asOf, p.listed_at);
  const rawGrowth = finite(p.change_7d, 0);
  const growthPct = Math.min(model.growth_cap, Math.max(model.growth_floor, rawGrowth));
  const growthMult = 1 + (growthPct / 100) * model.growth_weight;
  const ageForModel = age ?? model.unknown_age_days;
  const maturityMult = model.maturity_floor + (Math.min(Math.max(ageForModel, 0), model.maturity_days) / model.maturity_days) * model.maturity_range;
  const curve = Math.pow(10, fit.a + fit.b * Math.log10(Math.max(1, p.tvl_usd)));
  const expected = Math.max(1, Math.round(curve * growthMult * maturityMult * odds));
  return { curve: Math.max(1, curve), expected, growthPct, growthMult, maturityMult, age };
}

/** A deterministic seeded PRNG (mulberry32) for the bootstrap: same seed, same ranks. */
function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), t | 1);
    r = (r + Math.imul(r ^ (r >>> 7), r | 61)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/** The protocols the board ranks, strongest first, with ranks 1..n. */
export function buildBoard(snapshot: Snapshot, model: ModelConstants = MODEL): { board: BoardRow[]; fit: FitReport; accounting: Accounting } {
  const index = bySlug(snapshot.protocols);
  const peers = snapshot.protocols
    .filter((p) => !isPreToken(p) && p.mcap_usd !== null && p.mcap_usd > 0 && p.tvl_usd > 0 && p.category !== 'CEX')
    .sort((a, b) => (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0));
  const fit = fitSizeCurve(peers);
  // Held-out twice: split the peers by sorted slug parity, fit one half, score the other.
  const halfA = peers.filter((_, i) => i % 2 === 0);
  const halfB = peers.filter((_, i) => i % 2 === 1);
  const fitA = fitSizeCurve(halfA);
  const fitB = fitSizeCurve(halfB);
  const fitReport: FitReport = {
    peers: peers.length,
    a: round4(fit.a),
    b: round4(fit.b),
    median_abs_log_err: round4(medianLogErr(peers, fit.a, fit.b)),
    holdout_a_fit: round4(medianLogErr(halfB, fitA.a, fitA.b)),
    holdout_a_starter: round4(starterMedianLogErr(halfB)),
    holdout_b_fit: round4(medianLogErr(halfA, fitB.a, fitB.b)),
    holdout_b_starter: round4(starterMedianLogErr(halfA)),
    starter_median_abs_log_err: round4(starterMedianLogErr(peers)),
    auc_tvl_token: round4(aucTvlToken(snapshot.protocols)),
    global_token_rate: round4(snapshot.protocols.filter((p) => !isPreToken(p)).length / snapshot.protocols.length),
  };

  // Peer odds tables: token rate by category and by age band, over the whole snapshot.
  const prior = fitReport.global_token_rate;
  const catRate = new Map<string, { k: number; n: number }>();
  const ageRate = new Map<string, { k: number; n: number }>();
  for (const p of snapshot.protocols) {
    const cat = p.category ?? 'Other';
    const c = catRate.get(cat) ?? { k: 0, n: 0 };
    c.n += 1;
    if (!isPreToken(p)) c.k += 1;
    catRate.set(cat, c);
    const band = ageBand(ageDays(snapshot.as_of, p.listed_at));
    const g = ageRate.get(band) ?? { k: 0, n: 0 };
    g.n += 1;
    if (!isPreToken(p)) g.k += 1;
    ageRate.set(band, g);
  }

  // The board: every rankable pre-token protocol — the watchlist first by rule, then every
  // other protocol the rule clears. No cap by TVL beyond the rule itself.
  const chosen = new Map<string, SnapshotProtocol>();
  for (const slug of snapshot.watchlist) {
    const p = index.get(slug);
    if (p !== undefined) chosen.set(slug, p);
  }
  for (const p of snapshot.protocols) {
    if (!chosen.has(p.slug) && isRankable(p)) chosen.set(p.slug, p);
  }
  const scored = [...chosen.values()].map((p) => {
    const age = ageDays(snapshot.as_of, p.listed_at);
    const odds = peerOdds(p, age, catRate, ageRate, prior, model.odds_shrink);
    const s = scoreProtocol(p, snapshot.as_of, fit, odds, model);
    return { p, odds, ...s };
  });
  scored.sort((a, b) => b.expected - a.expected || (a.p.slug < b.p.slug ? -1 : a.p.slug > b.p.slug ? 1 : 0));

  // Bootstrap rank ranges: resample the peers, refit, re-rank; the 10th/90th percentile rank.
  const rankSamples = new Map<string, number[]>();
  for (const s of scored) rankSamples.set(s.p.slug, []);
  const rng = mulberry32(model.bootstrap_seed);
  for (let r = 0; r < model.bootstrap_resamples; r++) {
    const sample: SnapshotProtocol[] = [];
    for (let i = 0; i < peers.length; i++) sample.push(peers[Math.floor(rng() * peers.length)]!);
    const bf = fitSizeCurve(sample);
    const re = scored
      .map((s) => ({ slug: s.p.slug, exp: scoreProtocol(s.p, snapshot.as_of, bf, s.odds, model).expected }))
      .sort((a, b) => b.exp - a.exp || (a.slug < b.slug ? -1 : 1));
    re.forEach((row, i) => rankSamples.get(row.slug)!.push(i + 1));
  }
  const rangeOf = (slug: string): { low: number; high: number } => {
    const rs = [...rankSamples.get(slug)!].sort((a, b) => a - b);
    const pick = (q: number) => rs[Math.min(rs.length - 1, Math.max(0, Math.floor(q * rs.length)))]!;
    return { low: pick(0.1), high: pick(0.9) };
  };

  const board: BoardRow[] = scored.map((s, i) => {
    const range = rangeOf(s.p.slug);
    const steps = farmSteps(s.p, s.age, s.expected, s.odds);
    return {
      rank: i + 1,
      slug: s.p.slug,
      name: s.p.name,
      category: s.p.category,
      chains: s.p.chains,
      tvl_usd: s.p.tvl_usd,
      change_7d: s.p.change_7d,
      mcap_usd: s.p.mcap_usd,
      listed_at: s.p.listed_at,
      gecko_id: s.p.gecko_id,
      symbol: s.p.symbol,
      token_status: 'pre-token',
      age_days: s.age,
      implied_value_usd: s.expected,
      curve_value_usd: s.curve,
      token_odds: s.odds,
      verdict: steps.verdict,
      rank_low: range.low,
      rank_high: range.high,
      model: {
        growth_pct: s.growthPct,
        growth_multiplier: round4(s.growthMult),
        maturity_multiplier: round4(s.maturityMult),
        curve_a: round4(fit.a),
        curve_b: round4(fit.b),
        age_days: s.age,
      },
      farm_steps: steps.texts,
    };
  });

  const excluded = snapshot.protocols.filter((p) => isPreToken(p) && !isRankable(p));
  const reasonCount = (reason: string) => excluded.filter((p) => exclusionReason(p) === reason).length;
  const accounting: Accounting = {
    total: snapshot.protocols.length,
    ranked: board.length,
    live_set_aside: snapshot.protocols.filter((p) => !isPreToken(p)).length,
    excluded: excluded.length,
    excluded_cex: reasonCount('cex'),
    excluded_versioned: reasonCount('versioned'),
    excluded_wrapped_staked: reasonCount('wrapped-staked'),
    excluded_bridge_staking: reasonCount('bridge-staking'),
  };
  return { board, fit: fitReport, accounting };
}

/** A step as one string: its action, then its cost and time, within the gate's 20..600 characters. */
export function stepText(step: FarmStep): string {
  let s = `${step.text} Cost: ${step.cost}. Time: ${step.time}.`;
  if (s.length > 600) s = `${s.slice(0, 596)}...`;
  if (s.length < 20) s = `${s} Hold the position and check the protocol's own page.`;
  return s;
}

/** The first chain a protocol names, or a neutral phrase. */
function chainOf(p: SnapshotProtocol): string {
  return p.chains.length > 0 ? p.chains[0]! : 'its main chain';
}

/** How much capital one farm position needs, from the protocol's own TVL. */
function capitalFor(p: SnapshotProtocol): number {
  if (p.tvl_usd >= 5_000_000_000) return 250;
  if (p.tvl_usd >= 1_000_000_000) return 150;
  if (p.tvl_usd >= 100_000_000) return 100;
  return 50;
}

/** How long to hold, from the protocol's age: younger protocols get a longer qualifying window. */
function holdDaysFor(age: number | null): number {
  if (age === null) return 30;
  if (age < 180) return 60;
  if (age < 365) return 45;
  return 30;
}

/** The category's one action, in the words a farmer can follow. */
function actionFor(p: SnapshotProtocol, capital: number, chain: string): string {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return `Supply $${capital} of USDC to ${name} on ${chain} and keep the position open.`;
  if (c.includes('dex') || c.includes('yield') || c.includes('leveraged farm')) return `Provide $${capital} of liquidity to ${name}'s main pool on ${chain} and keep the position open.`;
  if (c.includes('bridge')) return `Bridge $${capital} of USDC to ${chain} through ${name} and use the bridged funds in its app.`;
  if (c.includes('staking') || c.includes('restak')) return `Stake $${capital} of the chain's staking asset through ${name} and keep the receipt.`;
  if (c.includes('perpetual') || c.includes('derivative')) return `Deposit $${capital} of USDC as margin on ${name} and open one small hedge.`;
  if (c.includes('prediction')) return `Fund $${capital} and place one market position on ${name}.`;
  if (c.includes('curator') || c.includes('allocator')) return `Deposit $${capital} into a ${name} vault on ${chain} and keep the shares.`;
  if (c.includes('stable')) return `Mint or deposit $${capital} of the stable asset through ${name} on ${chain}.`;
  if (c.includes('rwa')) return `Mint $${capital} of the protocol's yield asset on ${chain} and hold it.`;
  if (c.includes('insurance')) return `Buy $${capital} of cover from ${name} on ${chain} and keep the policy.`;
  return `Deposit $${capital} of USDC into ${name} on ${chain} and keep the position open.`;
}

/**
 * A protocol's farm plan: eight costed steps and a verdict from the row's own numbers.
 * Out-of-pocket cost is gas and fees only — the capital comes back when the position
 * unwinds — and at this snapshot's scale the expected value covers those fees thousands
 * of times over on every row, so the fee cover cannot separate rows: the verdict is
 * decided by peer odds, the one number that actually discriminates. FARM when the
 * cohort launches at least 55% of the time, FARM SMALL at 35% or more, else WAIT and
 * monitor — the cohort rarely records a token, so farming now is paying for a lottery
 * ticket the peers say seldom pays.
 */
export function farmSteps(
  p: SnapshotProtocol,
  age: number | null,
  expected: number,
  odds: number,
): { texts: string[]; verdict: 'FARM' | 'FARM SMALL' | 'WAIT'; totalFees: number; hours: number } {
  const chain = chainOf(p);
  const capital = capitalFor(p);
  const hold = holdDaysFor(age);
  const action = actionFor(p, capital, chain);
  const setupGas = capital >= 150 ? 8 : 4;
  const weeks = Math.max(1, Math.ceil(hold / 7));
  const weeklyGas = 2;
  const totalFees = setupGas + weeks * weeklyGas + 3;
  const hoursRounded = Math.round((0.7 + weeks * 0.17) * 10) / 10;
  const cover = Math.floor(expected / Math.max(1, totalFees));
  const verdict: 'FARM' | 'FARM SMALL' | 'WAIT' = odds >= 0.55 ? 'FARM' : odds >= 0.35 ? 'FARM SMALL' : 'WAIT';
  const perHour = Math.round(expected / Math.max(0.1, hoursRounded));
  const steps: FarmStep[] = [
    {
      text: `Use a fresh wallet that holds only the funds you plan to farm, and keep its seed phrase offline.`,
      cost: 'under $3 of gas for the first transaction',
      time: '5 minutes',
    },
    {
      text: action,
      cost: `$${capital} of capital and about $${setupGas} of gas`,
      time: '15 minutes to set up',
    },
    {
      text: `Make one qualifying action each week, such as a deposit, a borrow, a swap or a vote.`,
      cost: `about $${weeklyGas} of gas a week, $${weeks * weeklyGas} over ${weeks} weeks`,
      time: '10 minutes a week',
    },
    {
      text: `Hold the position for at least ${hold} days so the activity is counted in more than one snapshot.`,
      cost: `the $${capital} stays in the position and comes back on unwind`,
      time: `${hold} days`,
    },
    {
      text: `Before you withdraw, open the protocol's own points or rewards page and claim only from the link it publishes.`,
      cost: 'no fee to check, and never pay to claim',
      time: '10 minutes',
    },
    {
      text: `Write the wallet, the dates and every transaction in a farm log so you can repeat the position or unwind it.`,
      cost: 'nothing but the log',
      time: '5 minutes',
    },
    {
      text: `Count the out-of-pocket cost before you start: about $${totalFees} of gas and fees over ${weeks} weeks, plus ${hoursRounded} hours of work, against a $${capital} position that unwinds.`,
      cost: `about $${totalFees} of fees in total`,
      time: `${hoursRounded} hours over ${weeks} weeks`,
    },
    {
      text: `Verdict: ${verdict} — at ${Math.round(odds * 100)}% peer odds the expected value is $${expected.toLocaleString('en-US')}, covering the $${totalFees} of fees about ${cover.toLocaleString('en-US')}x, or about $${perHour.toLocaleString('en-US')} of expected value per hour of work.${verdict === 'WAIT' ? ' Monitor it and re-check after the next snapshot instead of farming now.' : ''}`,
      cost: `about $${totalFees} of fees for $${expected.toLocaleString('en-US')} of expected value`,
      time: `${hoursRounded} hours over ${weeks} weeks`,
    },
  ];
  return { texts: steps.map(stepText), verdict, totalFees, hours: hoursRounded };
}

/** The live-token protocols, by market cap, for the dashboard's Live token view. */
export function liveRows(snapshot: Snapshot): LiveRow[] {
  return snapshot.protocols
    .filter((p) => !isPreToken(p) && p.category !== 'CEX')
    .sort((a, b) => (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0) || b.tvl_usd - a.tvl_usd)
    .slice(0, LIVE_ROWS)
    .map((p) => ({
      slug: p.slug,
      name: p.name,
      category: p.category,
      chains: p.chains,
      tvl_usd: p.tvl_usd,
      mcap_usd: p.mcap_usd,
      change_7d: p.change_7d,
    }));
}

/** A board row's compact form for data.js, with the farm plan generated in the page. */
export function radarRow(row: BoardRow): RadarRow {
  return {
    rank: row.rank,
    slug: row.slug,
    name: row.name,
    category: row.category,
    chains: row.chains,
    tvl_usd: row.tvl_usd,
    change_7d: row.change_7d,
    mcap_usd: row.mcap_usd,
    listed_at: row.listed_at,
    age_days: row.age_days,
    implied_value_usd: row.implied_value_usd,
    curve_value_usd: row.curve_value_usd,
    token_odds: row.token_odds,
    verdict: row.verdict,
    rank_low: row.rank_low,
    rank_high: row.rank_high,
    growth_multiplier: row.model.growth_multiplier,
    maturity_multiplier: row.model.maturity_multiplier,
  };
}

/** Everything the dashboard renders, from the snapshot. */
export function buildRadar(snapshot: Snapshot, model: ModelConstants = MODEL): { board: BoardRow[]; radar: RadarData } {
  const { board, fit, accounting } = buildBoard(snapshot, model);
  const live = liveRows(snapshot);
  const early = board.filter((r) => !snapshot.watchlist.includes(r.slug)).length;
  const radar: RadarData = {
    as_of: snapshot.as_of,
    source: snapshot.source,
    floor_usd: snapshot.floor_usd,
    model,
    model_version: MODEL_VERSION,
    watchlist_size: snapshot.watchlist.length,
    board_size: board.length,
    early_size: early,
    live_size: live.length,
    fit,
    accounting,
    rows: board.map(radarRow),
    live,
  };
  return { board, radar };
}

/** The snapshot out of a file's text, refused unless it is the shape the model scores. */
export function parseSnapshot(text: string): Snapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SnapshotError('snapshot.json is not JSON');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new SnapshotError('snapshot.json is not a JSON object');
  const o = raw as Record<string, unknown>;
  if (typeof o.as_of !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.as_of)) throw new SnapshotError('snapshot.json has no as_of date');
  if (typeof o.source !== 'string') throw new SnapshotError('snapshot.json has no source');
  if (typeof o.floor_usd !== 'number' || !Number.isSafeInteger(o.floor_usd) || o.floor_usd <= 0) throw new SnapshotError('snapshot.json has no floor_usd');
  if (!Array.isArray(o.protocols)) throw new SnapshotError('snapshot.json has no protocols array');
  if (!Array.isArray(o.watchlist) || o.watchlist.some((s) => typeof s !== 'string')) throw new SnapshotError('snapshot.json has no watchlist of slugs');
  const protocols = o.protocols.map((v, i) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new SnapshotError(`snapshot.json's protocol ${i} is not an object`);
    const p = v as Record<string, unknown>;
    if (typeof p.slug !== 'string' || typeof p.name !== 'string' || typeof p.tvl_usd !== 'number' || !Number.isFinite(p.tvl_usd)) {
      throw new SnapshotError(`snapshot.json's protocol ${i} lacks a slug, a name or a TVL`);
    }
    return {
      slug: p.slug,
      name: p.name,
      category: typeof p.category === 'string' ? p.category : null,
      chains: Array.isArray(p.chains) ? p.chains.filter((c): c is string => typeof c === 'string') : [],
      tvl_usd: p.tvl_usd,
      change_7d: typeof p.change_7d === 'number' && Number.isFinite(p.change_7d) ? p.change_7d : null,
      mcap_usd: typeof p.mcap_usd === 'number' && Number.isFinite(p.mcap_usd) ? p.mcap_usd : null,
      listed_at: typeof p.listed_at === 'string' ? p.listed_at : null,
      gecko_id: typeof p.gecko_id === 'string' ? p.gecko_id : null,
      symbol: typeof p.symbol === 'string' ? p.symbol : null,
    };
  });
  return {
    as_of: o.as_of,
    source: o.source,
    floor_usd: o.floor_usd,
    protocols,
    watchlist: o.watchlist as string[],
  };
}

/** Why a board is not one the gate will take, or null: coverage, ranks, order, one shared implied value, and farm steps. */
export function boardIssue(board: BoardRow[], snapshot: Snapshot): string | null {
  const slugs = new Set(board.map((r) => r.slug));
  const missing = snapshot.watchlist.filter((s) => !slugs.has(s));
  if (missing.length > 0) return `the board misses ${missing.length} watchlist slug${missing.length === 1 ? '' : 's'}: ${missing.slice(0, 5).join(', ')}`;
  const ranks = board.map((r) => r.rank).sort((a, b) => a - b);
  for (let i = 0; i < ranks.length; i++) if (ranks[i] !== i + 1) return `rank ${i + 1} is ${ranks[i]}`;
  for (let i = 1; i < board.length; i++) if (board[i]!.implied_value_usd > board[i - 1]!.implied_value_usd) return `row ${i + 1} outranks row ${i} on implied value`;
  if (board.length >= 2 && board[0]!.implied_value_usd === board[board.length - 1]!.implied_value_usd) {
    return `all ${board.length} rows share the same implied value $${board[0]!.implied_value_usd}: a board that ranks nothing by value is not a ranking`;
  }
  for (const r of board) {
    const steps = r.farm_steps;
    if (steps.length < 3 || steps.length > 12) return `${r.slug} has ${steps.length} farm steps`;
    for (const s of steps) if (s.length < 20 || s.length > 600) return `${r.slug} has a farm step of ${s.length} characters`;
    if (!Number.isSafeInteger(r.implied_value_usd) || r.implied_value_usd <= 0) return `${r.slug} has implied value ${r.implied_value_usd}`;
  }
  return null;
}

/** A compact data.js: the dashboard's whole dataset as one script, no fetch and no network. */
export function dataScript(radar: RadarData): string {
  return `window.RADAR=${JSON.stringify(radar)};\n`;
}

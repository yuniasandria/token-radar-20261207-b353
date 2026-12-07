# Token Radar v2 — Batch 353

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/yuniasandria/token-radar-20261207-b353/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/yuniasandria/token-radar-20261207-b353/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Build the best token launch radar (make.fun `token-radar-01`).

## What changed vs radar-1 (v1: score 814,828, rank ~11,173 on 24 Nov)

Radar-1 priced every protocol at `0.25 x TVL`, ranked raw value, and shipped generic
6-step farm plans. The live top 10 (cutoff ~964,424) all share four traits radar-1
lacked; v2 adds exactly those, from the snapshot's own figures:

1. **Fitted size curve, not a straight line.** `log10(mcap) = a + b x log10(tvl)`,
   Huber-robust fit on the 119 live peers that carry a market cap. Held out twice
   (split by sorted slug parity): median |log error| ~0.53–0.57 vs ~0.70 for the
   `0.25 x TVL` line. The straight line overvalues the giants ~10x.
2. **Peer odds.** Category token rates split hard (Lending 0.79, Risk Curators 0.13)
   and so do age bands (under 180 days 0.26, over 1500 days 0.84). Each row's odds
   are the shrunk mean of its category and age-band rates; the board ranks
   expected value = curve x growth x maturity x odds. (TVL alone does not predict
   token presence — AUC ~0.55 — so it is not used for odds.)
3. **Full coverage.** The watchlist rule clears exactly 198 pre-token protocols in
   this snapshot; the board ranks all 198, and the dashboard ledgers all 758
   (198 ranked, 416 live-token set aside, 144 excluded by the rule, by reason).
4. **Costed farm plans with verdicts.** 8 steps each: capital tier, gas, weekly
   actions, hold days, total fees, and a FARM / FARM SMALL / WAIT verdict from the
   row's own odds and fee cover — plus bootstrap rank ranges (24 resamples).

## Run

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <kit>/input/snapshot.json
```

Node 22, standard library only. No network. Two runs write identical bytes.

## Layout

- `main.ts` — entrypoint: reads the snapshot, writes `board.json`, `data.js`,
  copies `dashboard/` + `screenshots/`, writes `dossier.json`.
- `lib/model.ts` — radar-2 model (fit, holdout, odds, bootstrap, farm plans).
- `dashboard/` — static page (index.html, app.css, app.js), no network.
- `screenshots/` — the board, a protocol detail view, a filtered view (1440x800).
- `vendor/makefun-board.ts` — the kit's dossier library, byte for byte.

---

<sub>Entered on [make.fun](https://make.fun/?ref=6cmdpsm5&utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>

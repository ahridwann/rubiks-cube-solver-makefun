# Rubik's Cube solver — make.fun bounty, 6 December 2026

Entry for **"Build the best Rubik's Cube solver, 6 December 2026"**
(`rubiks-cube-solver-01-run-20261206`), account **@ler**. One program, `main.ts`,
answers 10 scrambled cubes in one run (Node 22, `node /bot/main.ts`).

## Algorithm

Kociemba's two-phase algorithm (cubejs 1.3.2, via the kit's two-phase 1.0.0
baseline — see NOTICE.md), driven harder than the baseline in three ways:

1. **Three axes × inverse.** The two-phase subgroup is defined with respect to
   one face pair (U/D). The same cube is also solved with the R/L pair and the
   F/B pair as the subgroup axis (whole-cube rotations, verified against the
   kit's cube model), and with the inverse cube (whose solution, inverted,
   solves the original). The best of the six variants wins — typically 1–2
   moves shorter than the single-axis answer.
2. **Seeded restarts.** The move order inside the search is shuffled with a
   fixed seed (mulberry32), so restarts enumerate phase-1 sequences
   differently and find different first solutions.
3. **Targeted phase-1 depth.** Short solutions live at phase-1 depth ~10–12,
   so the budgeted searches start phase 1 at depth 10 instead of 0.

Phases per cube (all budgets are fixed **node counts**, never the clock):

| Phase | What | Budget |
|---|---|---|
| A | First two-phase solution (≤ 22 moves), all 6 variants | — (always an answer) |
| B | Search for ≤ 20 moves, phase-1 depth ≥ 10, seeds 0 and 1, all variants | 2,000,000 nodes per run |
| C | If still above 19 moves: search for ≤ 19 moves, seed 0 | 1,000,000 nodes per run |

Determinism: no wall-clock, environment, randomness, or file reads outside
`/bot`, `/input`, `/output` influence the output. Two runs produce
byte-identical `solution.txt` files (verified).

## Results (measured with the kit's own checker, `program/scorer/checker/check.mjs`)

| Set | Mean moves | Mean points | Total score (max 1,000,000) | Runtime |
|---|---|---|---|---|
| Practice set (kit) | 19.10 | 700.9 | **700,906** | ~18 s |
| Random set A (own generator, same rules) | 19.10 | 701.5 | 701,458 | ~18 s |
| Random set B | 18.40 | 721.3 | 721,305 | ~17 s |
| Random set C | 19.10 | 717.8 | 717,843 | ~18 s |

Practice-set detail (par in brackets): i001 19 (16), i002 20 (14), i003 20 (15),
i004 19 (14), i005 19 (16), i006 19 (14), i007 20 (16), i008 19 (15),
i009 20 (15), i010 16 (15). Every solution was verified to solve its cube by
an independent replay with the kit's checker.

Reference points: the house baseline (two-phase, first solution ≤ 22 moves)
scores **585,405** on the practice set. The leaders at reading time were tied
at 838,982 — this entry does not reach that; it beats the house baseline by
about 115,000 points. Getting under par (14–16 moves) on most cubes would need
a true optimal search (pattern databases / IDA*), which does not fit the 1 MiB
repo limit and 60 s budget in plain JavaScript: a prototype IDA* with the
pruning-table heuristic reached only h ≈ 7–11 and burned 2M nodes without
finding an 18-move solution, so it was left out.

## Files

| File | What |
|---|---|
| `main.ts` | Entry point (plain JavaScript in a `.ts` file): driver, rotations, phases |
| `cube.mjs` | Cubie model and the 18 moves (kit baseline, MIT) |
| `twophase.mjs` | Kociemba two-phase search + tables (kit baseline, MIT, with seeded-order / d1-window additions) |
| `LICENSE`, `NOTICE.md` | MIT licence; attribution for cubejs / make.fun two-phase 1.0.0 |

Repo size: ~33 KB (limit 1,048,576 bytes). No dependencies, no network, no
writes outside `/output`.

## Run locally

```sh
# practice set (from the kit)
MAKEFUN_INPUT_DIR=<kit>/practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Status

Built and tested locally only. **Not submitted** to make.fun, no GitHub repo
created, no wallet connected. Submission needs a separate owner approval.

// Rubik's Cube solver entry for make.fun "Build the best Rubik's Cube solver,
// 6 December 2026" (rubiks-cube-solver-01-run-20261206).
//
// Strategy (all work is budgeted by fixed node counts, never by the clock, so two
// runs are byte-identical):
//   Phase A — a first two-phase solution (<= 22 moves) for every variant, so every
//             cube always has a valid answer, whatever the later phases find.
//   Phase B — a budgeted two-phase search for solutions of <= 20 moves, starting
//             phase 1 at depth 10 (short solutions live at phase-1 depth ~10-12),
//             over all variants, with two seeded move orders.
//   Phase C — for cubes still above 19 moves, one more budgeted search for <= 19.
// A "variant" is the cube solved as-is or inverted, seen from one of three axes
// (U/D, R/L, F/B as the two-phase subgroup's axis): the two-phase search is
// asymmetric in its axis and in the cube/inverse, so the best of the six is
// typically 1-2 moves shorter than the single-axis answer.
//
// The two-phase search itself is Kociemba's algorithm as cubejs 1.3.2 implements
// it (twophase.mjs, MIT, see NOTICE); the multi-axis / inverse / seeded-restart
// driver and the phase-1-depth targeting are this entry's own work.
//
// Input:  /input/<id>/cube.txt (54-letter Kociemba facelet string), ids i001..i010
// Output: /output/<id>/solution.txt, moves space-separated, half-turn metric.
// Env (the kit's contract): MAKEFUN_INPUT_DIR, MAKEFUN_OUTPUT_DIR.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// ------------------------------------------------------------------ rotations
// Whole-cube rotations, as facelet permutations + face maps (verified against the
// kit's cube model: rotating a solved cube stays solved, and rotate-then-move ==
// move-then-rotate for every one of the 18 moves on random cubes).
// Rz: about the F axis; the R/L pair becomes the new U/D. Rx: about the R axis;
// the F/B pair becomes the new U/D.
const FACES = 'URFDLB';
const ID = { faceMap: [0, 1, 2, 3, 4, 5], perm: Array.from({ length: 54 }, (_, i) => i) };
const Rz = {
  faceMap: [4, 0, 2, 1, 3, 5],
  perm: [42, 39, 36, 43, 40, 37, 44, 41, 38, 6, 3, 0, 7, 4, 1, 8, 5, 2, 24, 21, 18, 25, 22, 19, 26, 23, 20, 15, 12, 9, 16, 13, 10, 17, 14, 11, 33, 30, 27, 34, 31, 28, 35, 32, 29, 47, 50, 53, 46, 49, 52, 45, 48, 51],
};
const Rx = {
  faceMap: [2, 1, 3, 5, 4, 0],
  perm: [18, 19, 20, 21, 22, 23, 24, 25, 26, 15, 12, 9, 16, 13, 10, 17, 14, 11, 27, 28, 29, 30, 31, 32, 33, 34, 35, 53, 52, 51, 50, 49, 48, 47, 46, 45, 38, 41, 44, 37, 40, 43, 36, 39, 42, 8, 7, 6, 5, 4, 3, 2, 1, 0],
};
const AXES = [ID, Rz, Rx];

/** The facelet string of the cube relabelled by rotation R. */
function relabel(s, R) {
  const out = new Array(54);
  for (let i = 0; i < 54; i++) out[R.perm[i]] = FACES[R.faceMap[FACES.indexOf(s[i])]];
  return out.join('');
}

/** Moves found on the relabelled cube, mapped back to the original cube's faces. */
function mapMovesBack(moves, R) {
  const inv = new Array(6);
  for (let f = 0; f < 6; f++) inv[R.faceMap[f]] = f;
  return moves.map((m) => inv[(m / 3) | 0] * 3 + (m % 3));
}

/** The inverse cube (cubie level). */
function invertCube(c) {
  const inv = new Cube();
  for (let i = 0; i < 8; i++) { inv.cp[c.cp[i]] = i; inv.co[c.cp[i]] = (3 - c.co[i]) % 3; }
  for (let i = 0; i < 12; i++) { inv.ep[c.ep[i]] = i; inv.eo[c.ep[i]] = c.eo[i]; }
  return inv;
}

/** The inverse of a move sequence (reversed, each move inverted). */
function invertMoves(moves) {
  return moves.slice().reverse().map((m) => ((m / 3) | 0) * 3 + (m % 3 === 0 ? 2 : m % 3 === 2 ? 0 : 1));
}

// ------------------------------------------------------------------ budgets
// Node budgets (deterministic work units, ~21M nodes/s on the build machine).
const NODES_B = 2000000; // per phase-B run (target <= 20)
const NODES_C = 1000000; // per phase-C run (target <= 19)
const D1MIN = 10; // phase-1 depth where short solutions live

initTables();

for (const id of readdirSync(I).sort()) {
  const facelets = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  const cube = Cube.fromFacelets(facelets);
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  let best = null;

  const consider = (moves) => {
    if (moves && (!best || moves.length < best.length)) best = moves;
  };

  for (const R of AXES) {
    const rc = Cube.fromFacelets(relabel(facelets, R));
    for (const inv of [false, true]) {
      const target = inv ? invertCube(rc) : rc;
      // Phase A: a first solution, always.
      const f = solve(target, { maxLength: 22, first: true, seed: 0 });
      if (f.moves) {
        let mv = mapMovesBack(f.moves, R);
        if (inv) mv = invertMoves(mv);
        consider(mv);
      }
      // Phase B: budgeted search for <= 20 moves, two seeded move orders.
      for (const seed of [0, 1]) {
        const r = solve(target, { maxLength: 20, nodes: NODES_B, seed, d1min: D1MIN });
        if (r.moves) {
          let mv = mapMovesBack(r.moves, R);
          if (inv) mv = invertMoves(mv);
          consider(mv);
        }
      }
      // Phase C: only while the cube is still above 19 moves.
      if (!best || best.length > 19) {
        const r = solve(target, { maxLength: 19, nodes: NODES_C, seed: 0, d1min: D1MIN });
        if (r.moves) {
          let mv = mapMovesBack(r.moves, R);
          if (inv) mv = invertMoves(mv);
          consider(mv);
        }
      }
    }
  }

  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (best ?? []).map(moveName).join(' ') + '\n');
}

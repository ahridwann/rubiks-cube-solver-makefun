# NOTICE

This entry's driver (`main.ts`: multi-axis / inverse / seeded-restart search) is
original work by the entrant, MIT licensed (see LICENSE).

The two-phase solver it builds on (`cube.mjs`, `twophase.mjs`) is derived from
make.fun's own reference program two-phase 1.0.0 (MIT, Copyright (c) 2026
make.fun), itself derived from cubejs 1.3.2 (MIT, Copyright (c) 2013-2017 Petri
Lehtinen, Copyright (c) 2018 Ludovic Fernandez, https://github.com/ldez/cubejs):
the cubie model and face turns (`cube.mjs`, from cubejs `src/cube.coffee`) and the
two-phase coordinates, move and pruning tables and search (`twophase.mjs`, from
cubejs `src/solve.coffee`), ported to ES modules.

Modifications made to the two-phase code in this entry (all in `twophase.mjs`):
seeded move-order shuffles for restarts, a phase-1 depth window (`d1min` /
`d1max`), and exports of the tables/coordinates used by the driver. No other
behaviour of the search was changed.

cubejs's licence, word for word:

Copyright (c) 2013-2017 Petri Lehtinen <petri@digip.org>
Copyright (c) 2018 Ludovic Fernandez

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

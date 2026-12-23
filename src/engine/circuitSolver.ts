import {
  CellSimulationResult,
  CircuitCell,
  CircuitGrid,
  CircuitSimulation,
  DiagnosticMessage,
  Direction,
  Rotation,
  WireEdgeFlow,
} from '../types/circuit';

export const GRID_ROWS = 5;
export const GRID_COLS = 7;

export const DIRS: Direction[] = ['N', 'E', 'S', 'W'];

export const OPPOSITE_DIR: Record<Direction, Direction> = {
  N: 'S',
  S: 'N',
  E: 'W',
  W: 'E',
};

export const DIR_OFFSET: Record<Direction, { dr: number; dc: number }> = {
  N: { dr: -1, dc: 0 },
  E: { dr: 0, dc: 1 },
  S: { dr: 1, dc: 0 },
  W: { dr: 0, dc: -1 },
};

export function cellKey(row: number, col: number): string {
  return `${row},${col}`;
}

export function createEmptyGrid(): CircuitGrid {
  return Array.from({ length: GRID_ROWS }, () =>
    Array.from({ length: GRID_COLS }, () => null)
  );
}

export function cloneGrid(grid: CircuitGrid): CircuitGrid {
  return grid.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

/**
 * Returns [terminalA, terminalB] directions for 2-terminal components.
 * For batteries: terminalA is Negative (-), terminalB is Positive (+).
 */
export function getComponentTerminals(
  cell: CircuitCell
): [Direction, Direction] | null {
  if (cell.type === 'wire') return null;
  switch (cell.rotation) {
    case 0:
      return ['W', 'E'];
    case 90:
      return ['N', 'S'];
    case 180:
      return ['E', 'W'];
    case 270:
      return ['S', 'N'];
  }
}

export function cellHasPort(cell: CircuitCell | null, dir: Direction): boolean {
  if (!cell) return false;
  if (cell.type === 'wire') return true;
  const terms = getComponentTerminals(cell);
  return terms ? terms[0] === dir || terms[1] === dir : false;
}

export function getConnectedDirs(
  grid: CircuitGrid,
  row: number,
  col: number
): Direction[] {
  const cell = grid[row]?.[col];
  if (!cell) return [];
  const connected: Direction[] = [];
  for (const dir of DIRS) {
    if (!cellHasPort(cell, dir)) continue;
    const nr = row + DIR_OFFSET[dir].dr;
    const nc = col + DIR_OFFSET[dir].dc;
    const neighbor = grid[nr]?.[nc] ?? null;
    if (cellHasPort(neighbor, OPPOSITE_DIR[dir])) {
      connected.push(dir);
    }
  }
  return connected;
}

/**
 * Suggests a helpful initial rotation when placing a 2-terminal component
 * based on adjacent existing wires/components.
 */
export function suggestRotation(
  grid: CircuitGrid,
  row: number,
  col: number
): Rotation {
  const hasN = cellHasPort(grid[row - 1]?.[col] ?? null, 'S');
  const hasS = cellHasPort(grid[row + 1]?.[col] ?? null, 'N');
  const hasW = cellHasPort(grid[row]?.[col - 1] ?? null, 'E');
  const hasE = cellHasPort(grid[row]?.[col + 1] ?? null, 'W');

  const verticalScore = (hasN ? 1 : 0) + (hasS ? 1 : 0);
  const horizontalScore = (hasW ? 1 : 0) + (hasE ? 1 : 0);

  if (verticalScore > horizontalScore) {
    return 90;
  }
  return 0;
}

interface LinearEdge {
  u: number;
  v: number;
  resistance: number;
  emf?: number; // voltage rise from u -> v (positive means v is higher than u)
  meta?:
    | { kind: 'wireEdge'; r1: number; c1: number; dir1: Direction; r2: number; c2: number; dir2: Direction }
    | { kind: 'component'; row: number; col: number };
}

/**
 * Dense Gaussian elimination with partial pivoting for Ax = b.
 */
function solveLinearSystem(A: number[][], b: number[]): number[] {
  const n = b.length;
  if (n === 0) return [];
  const M = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxAbs = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const val = Math.abs(M[r][col]);
      if (val > maxAbs) {
        maxAbs = val;
        pivotRow = r;
      }
    }

    if (maxAbs < 1e-12) {
      continue;
    }

    if (pivotRow !== col) {
      const tmp = M[col];
      M[col] = M[pivotRow];
      M[pivotRow] = tmp;
    }

    const pivot = M[col][col];
    for (let r = col + 1; r < n; r++) {
      const factor = M[r][col] / pivot;
      if (Math.abs(factor) < 1e-15) continue;
      M[r][col] = 0;
      for (let k = col + 1; k <= n; k++) {
        M[r][k] -= factor * M[col][k];
      }
    }
  }

  const x = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let sum = M[r][n];
    for (let k = r + 1; k < n; k++) {
      sum -= M[r][k] * x[k];
    }
    const diag = M[r][r];
    x[r] = Math.abs(diag) > 1e-12 ? sum / diag : 0;
  }
  return x;
}

interface PassResult {
  nodeVoltages: number[];
  edges: LinearEdge[];
  edgeCurrents: number[]; // positive from u -> v
  compEdgeIndex: Map<string, number>;
  cellPortNodes: Map<string, Partial<Record<Direction, number>>>;
}

const R_WIRE_EDGE = 0.001;
const R_BATTERY_INT = 0.01;
const R_CLOSED_SWITCH = 0.005;
const R_FUSE_INTACT = 0.005;
const R_AMMETER = 0.005;

function runNodalPass(
  grid: CircuitGrid,
  blownFuseKeys: Set<string>
): PassResult {
  let nextNodeId = 0;
  const cellPortNodes = new Map<string, Partial<Record<Direction, number>>>();
  const batteryNegNodes: number[] = [];

  // Allocate electrical nodes:
  // - Wire cell gets 1 shared node across all its ports.
  // - 2-terminal component gets 2 distinct nodes (termA and termB).
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const cell = grid[r][c];
      if (!cell) continue;
      const key = cellKey(r, c);
      if (cell.type === 'wire') {
        const nid = nextNodeId++;
        cellPortNodes.set(key, { N: nid, E: nid, S: nid, W: nid });
      } else {
        const terms = getComponentTerminals(cell)!;
        const nodeA = nextNodeId++;
        const nodeB = nextNodeId++;
        cellPortNodes.set(key, { [terms[0]]: nodeA, [terms[1]]: nodeB });
        if (cell.type === 'battery') {
          batteryNegNodes.push(nodeA);
        }
      }
    }
  }

  const edges: LinearEdge[] = [];
  const compEdgeIndex = new Map<string, number>();

  // Add inter-cell connection edges (only check E and S to avoid duplicates)
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const cell = grid[r][c];
      if (!cell) continue;
      const key = cellKey(r, c);
      const ports = cellPortNodes.get(key)!;

      for (const dir of ['E', 'S'] as Direction[]) {
        if (!cellHasPort(cell, dir)) continue;
        const nr = r + DIR_OFFSET[dir].dr;
        const nc = c + DIR_OFFSET[dir].dc;
        const neighbor = grid[nr]?.[nc] ?? null;
        const opp = OPPOSITE_DIR[dir];
        if (!neighbor || !cellHasPort(neighbor, opp)) continue;

        const nPorts = cellPortNodes.get(cellKey(nr, nc))!;
        const u = ports[dir]!;
        const v = nPorts[opp]!;
        edges.push({
          u,
          v,
          resistance: R_WIRE_EDGE,
          meta: { kind: 'wireEdge', r1: r, c1: c, dir1: dir, r2: nr, c2: nc, dir2: opp },
        });
      }
    }
  }

  // Add internal component branches
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const cell = grid[r][c];
      if (!cell || cell.type === 'wire') continue;
      const key = cellKey(r, c);
      const terms = getComponentTerminals(cell)!;
      const ports = cellPortNodes.get(key)!;
      const u = ports[terms[0]]!;
      const v = ports[terms[1]]!;

      if (cell.type === 'battery') {
        const idx = edges.length;
        edges.push({
          u,
          v,
          resistance: R_BATTERY_INT,
          emf: cell.voltage ?? 6,
          meta: { kind: 'component', row: r, col: c },
        });
        compEdgeIndex.set(key, idx);
      } else if (cell.type === 'bulb' || cell.type === 'resistor') {
        const idx = edges.length;
        edges.push({
          u,
          v,
          resistance: Math.max(0.1, cell.resistance ?? 10),
          meta: { kind: 'component', row: r, col: c },
        });
        compEdgeIndex.set(key, idx);
      } else if (cell.type === 'switch') {
        if (!cell.isOpen) {
          const idx = edges.length;
          edges.push({
            u,
            v,
            resistance: R_CLOSED_SWITCH,
            meta: { kind: 'component', row: r, col: c },
          });
          compEdgeIndex.set(key, idx);
        }
      } else if (cell.type === 'fuse') {
        if (!blownFuseKeys.has(key)) {
          const idx = edges.length;
          edges.push({
            u,
            v,
            resistance: R_FUSE_INTACT,
            meta: { kind: 'component', row: r, col: c },
          });
          compEdgeIndex.set(key, idx);
        }
      } else if (cell.type === 'ammeter') {
        const idx = edges.length;
        edges.push({
          u,
          v,
          resistance: R_AMMETER,
          meta: { kind: 'component', row: r, col: c },
        });
        compEdgeIndex.set(key, idx);
      }
    }
  }

  const numNodes = nextNodeId;
  if (numNodes === 0) {
    return {
      nodeVoltages: [],
      edges,
      edgeCurrents: [],
      compEdgeIndex,
      cellPortNodes,
    };
  }

  // Find connected components so each isolated island gets one grounded reference node
  const adj: number[][] = Array.from({ length: numNodes }, () => []);
  for (const e of edges) {
    adj[e.u].push(e.v);
    adj[e.v].push(e.u);
  }

  const visited = new Array<boolean>(numNodes).fill(false);
  const groundedNodes = new Set<number>();
  const batteryNegSet = new Set<number>(batteryNegNodes);

  for (let i = 0; i < numNodes; i++) {
    if (visited[i]) continue;
    const queue = [i];
    visited[i] = true;
    const component: number[] = [];
    while (queue.length > 0) {
      const curr = queue.shift()!;
      component.push(curr);
      for (const nxt of adj[curr]) {
        if (!visited[nxt]) {
          visited[nxt] = true;
          queue.push(nxt);
        }
      }
    }
    // Prefer grounding a battery negative terminal in this component
    const preferredGround = component.find((n) => batteryNegSet.has(n)) ?? component[0];
    groundedNodes.add(preferredGround);
  }

  // Map non-grounded nodes to matrix indices 0..m-1
  const nodeToVar = new Array<number>(numNodes).fill(-1);
  let m = 0;
  for (let i = 0; i < numNodes; i++) {
    if (!groundedNodes.has(i)) {
      nodeToVar[i] = m++;
    }
  }

  const G: number[][] = Array.from({ length: m }, () => new Array<number>(m).fill(0));
  const rhs = new Array<number>(m).fill(0);

  for (const e of edges) {
    const g = 1 / e.resistance;
    const iu = nodeToVar[e.u];
    const iv = nodeToVar[e.v];

    if (iu !== -1) G[iu][iu] += g;
    if (iv !== -1) G[iv][iv] += g;
    if (iu !== -1 && iv !== -1) {
      G[iu][iv] -= g;
      G[iv][iu] -= g;
    }

    // Battery EMF: Vv - Vu = emf - I_int * R => Norton equivalent current source I_n = emf * g from u -> v
    if (e.emf) {
      const inorton = e.emf * g;
      if (iu !== -1) rhs[iu] -= inorton;
      if (iv !== -1) rhs[iv] += inorton;
    }
  }

  const solved = solveLinearSystem(G, rhs);
  const nodeVoltages = new Array<number>(numNodes).fill(0);
  for (let i = 0; i < numNodes; i++) {
    if (nodeToVar[i] !== -1) {
      nodeVoltages[i] = solved[nodeToVar[i]];
    }
  }

  // Compute branch currents (positive from u -> v)
  const edgeCurrents = edges.map((e) => {
    const vu = nodeVoltages[e.u];
    const vv = nodeVoltages[e.v];
    if (e.emf) {
      // Internal current from u (-) to v (+) inside battery:
      // vv - vu = emf - I * R  =>  I = (emf - (vv - vu)) / R
      return (e.emf - (vv - vu)) / e.resistance;
    }
    return (vu - vv) / e.resistance;
  });

  return {
    nodeVoltages,
    edges,
    edgeCurrents,
    compEdgeIndex,
    cellPortNodes,
  };
}

/**
 * Full DC Physics Simulation with 2-pass fuse protection and educational diagnostics.
 */
export function simulateCircuit(grid: CircuitGrid): CircuitSimulation {
  // Pass 1: all fuses intact
  const pass1 = runNodalPass(grid, new Set<string>());

  // Detect any fuse exceeding its maxCurrent rating
  const blownFuseKeys = new Set<string>();
  const fuseMaxMap = new Map<string, number>();

  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const cell = grid[r][c];
      if (!cell || cell.type !== 'fuse') continue;
      const key = cellKey(r, c);
      const maxI = cell.maxCurrent ?? 1.5;
      fuseMaxMap.set(key, maxI);
      const edgeIdx = pass1.compEdgeIndex.get(key);
      if (edgeIdx !== undefined) {
        const currentMag = Math.abs(pass1.edgeCurrents[edgeIdx]);
        if (currentMag > maxI + 0.02) {
          blownFuseKeys.add(key);
        }
      }
    }
  }

  // Pass 2: if any fuse blew, re-solve with blown fuses opened
  const activePass =
    blownFuseKeys.size > 0 ? runNodalPass(grid, blownFuseKeys) : pass1;

  // Build per-cell results
  const cells: Record<string, CellSimulationResult> = {};
  const edgeFlowsByCell = new Map<string, WireEdgeFlow[]>();

  const pushFlow = (r: number, c: number, dir: Direction, currentOut: number) => {
    const key = cellKey(r, c);
    let arr = edgeFlowsByCell.get(key);
    if (!arr) {
      arr = [];
      edgeFlowsByCell.set(key, arr);
    }
    arr.push({ dir, currentOut });
  };

  for (let i = 0; i < activePass.edges.length; i++) {
    const e = activePass.edges[i];
    const curr = activePass.edgeCurrents[i];
    if (e.meta?.kind === 'wireEdge') {
      pushFlow(e.meta.r1, e.meta.c1, e.meta.dir1, curr);
      pushFlow(e.meta.r2, e.meta.c2, e.meta.dir2, -curr);
    }
  }

  const SHORT_THRESHOLD = 12; // Amps — unmistakable short circuit
  const shortedCellSet = new Set<string>();
  const burnoutCells: Array<{ row: number; col: number }> = [];
  const blownFuseCells: Array<{ row: number; col: number }> = [];
  const openSwitchCells: Array<{ row: number; col: number }> = [];
  const batteryCells: CircuitCell[] = [];
  const bulbCells: CircuitCell[] = [];

  let totalBatteryCurrent = 0;
  let totalSourceVoltage = 0;
  let totalPower = 0;
  let litBulbsCount = 0;
  let brightBulbsCount = 0;
  let hasAnyComponent = false;

  // Check wire edges for short-circuit currents
  for (let i = 0; i < activePass.edges.length; i++) {
    const e = activePass.edges[i];
    const currMag = Math.abs(activePass.edgeCurrents[i]);
    if (currMag > SHORT_THRESHOLD) {
      if (e.meta?.kind === 'wireEdge') {
        shortedCellSet.add(cellKey(e.meta.r1, e.meta.c1));
        shortedCellSet.add(cellKey(e.meta.r2, e.meta.c2));
      } else if (e.meta?.kind === 'component') {
        shortedCellSet.add(cellKey(e.meta.row, e.meta.col));
      }
    }
  }

  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const cell = grid[r][c];
      if (!cell) continue;
      hasAnyComponent = true;
      const key = cellKey(r, c);
      const connectedDirs = getConnectedDirs(grid, r, c);
      const flows = edgeFlowsByCell.get(key) ?? [];
      const portNodes = activePass.cellPortNodes.get(key) ?? {};
      const portVoltages: Partial<Record<Direction, number>> = {};
      for (const d of DIRS) {
        const nid = portNodes[d];
        if (nid !== undefined) {
          portVoltages[d] = activePass.nodeVoltages[nid];
        }
      }

      if (cell.type === 'wire') {
        const maxWireI = flows.reduce((acc, f) => Math.max(acc, Math.abs(f.currentOut)), 0);
        cells[key] = {
          row: r,
          col: c,
          voltageDrop: 0,
          current: maxWireI,
          currentMag: maxWireI,
          power: 0,
          brightness: 0,
          isLit: false,
          isBright: false,
          isBurnedOut: false,
          isBlown: false,
          isShorted: shortedCellSet.has(key),
          connectedDirs,
          edgeFlows: flows,
          portVoltages,
        };
        continue;
      }

      const terms = getComponentTerminals(cell)!;
      const vA = activePass.nodeVoltages[portNodes[terms[0]]!] ?? 0;
      const vB = activePass.nodeVoltages[portNodes[terms[1]]!] ?? 0;
      const voltageDrop = Math.abs(vB - vA);

      const edgeIdx = activePass.compEdgeIndex.get(key);
      const current = edgeIdx !== undefined ? activePass.edgeCurrents[edgeIdx] : 0;
      const currentMag = Math.abs(current);
      const power = voltageDrop * currentMag;

      let brightness = 0;
      let isLit = false;
      let isBright = false;
      let isBurnedOut = false;
      const isBlown = blownFuseKeys.has(key);

      if (cell.type === 'battery') {
        batteryCells.push(cell);
        if (current > 0.01) {
          totalBatteryCurrent += current;
          totalPower += (cell.voltage ?? 6) * current;
        }
        totalSourceVoltage = Math.max(totalSourceVoltage, cell.voltage ?? 6);
      } else if (cell.type === 'bulb') {
        bulbCells.push(cell);
        const ratedV = cell.ratedVoltage ?? 6;
        const maxI = cell.maxCurrent ?? 1.25;
        const minGlowI = cell.minGlowCurrent ?? 0.08;

        if (currentMag > maxI + 0.02) {
          isBurnedOut = true;
          burnoutCells.push({ row: r, col: c });
        } else if (currentMag >= minGlowI) {
          isLit = true;
          litBulbsCount++;
          // Brightness curve based on fraction of rated voltage (visual perception is nonlinear)
          const ratio = voltageDrop / ratedV;
          brightness = Math.min(1.25, Math.max(0.22, Math.pow(ratio, 0.85)));
          if (ratio >= 0.72) {
            isBright = true;
            brightBulbsCount++;
          }
        }
      } else if (cell.type === 'switch' && cell.isOpen) {
        openSwitchCells.push({ row: r, col: c });
      } else if (cell.type === 'fuse' && isBlown) {
        blownFuseCells.push({ row: r, col: c });
      }

      cells[key] = {
        row: r,
        col: c,
        voltageDrop,
        current,
        currentMag,
        power,
        brightness,
        isLit,
        isBright,
        isBurnedOut,
        isBlown,
        isShorted: shortedCellSet.has(key),
        connectedDirs,
        edgeFlows: flows,
        portVoltages,
      };
    }
  }

  const hasShortCircuit = shortedCellSet.size > 0;
  const hasBurnout = burnoutCells.length > 0;
  const hasBlownFuse = blownFuseCells.length > 0;

  // Detect battery polarity cancellation: 2+ batteries in the same connected circuit where net current is ~0 despite forming a closed loop with loads
  let hasPolarityConflict = false;
  if (batteryCells.length >= 2 && !hasShortCircuit && !hasBlownFuse) {
    // Check if batteries have nearly zero current while both terminals of each battery are connected to neighbors
    const allBatteriesWired = batteryCells.every((b) => {
      const res = cells[cellKey(b.row, b.col)];
      return res && res.connectedDirs.length === 2;
    });
    const allZeroCurrent = batteryCells.every((b) => {
      const res = cells[cellKey(b.row, b.col)];
      return res && res.currentMag < 0.02;
    });
    // Also check if any battery has negative current (being reverse-charged by a stronger opposing battery)
    const anyReverseCharged = batteryCells.some((b) => {
      const res = cells[cellKey(b.row, b.col)];
      return res && res.current < -0.05;
    });

    if (anyReverseCharged) {
      hasPolarityConflict = true;
    } else if (allBatteriesWired && allZeroCurrent && openSwitchCells.length === 0) {
      // Test if flipping the second battery produces current!
      const testGrid = cloneGrid(grid);
      const b2 = testGrid[batteryCells[1].row][batteryCells[1].col]!;
      b2.rotation = ((b2.rotation + 180) % 360) as Rotation;
      const testPass = runNodalPass(testGrid, new Set<string>());
      const b2Idx = testPass.compEdgeIndex.get(cellKey(b2.row, b2.col));
      if (b2Idx !== undefined && Math.abs(testPass.edgeCurrents[b2Idx]) > 0.05) {
        hasPolarityConflict = true;
      }
    }
  }

  // Compute effective total source voltage (sum of series batteries if contributing)
  const activeBatteries = batteryCells.filter(
    (b) => (cells[cellKey(b.row, b.col)]?.current ?? 0) > 0.01
  );
  if (activeBatteries.length > 0) {
    // Equivalent voltage = Total power supplied / max single branch or total current
    // For series batteries, currents are equal so totalPower / current = V1 + V2!
    // For parallel identical batteries, totalPower / totalBatteryCurrent = V!
    const maxBatI = Math.max(
      ...activeBatteries.map((b) => cells[cellKey(b.row, b.col)].currentMag)
    );
    const allEqualI = activeBatteries.every(
      (b) => Math.abs(cells[cellKey(b.row, b.col)].currentMag - maxBatI) < 0.05
    );
    if (activeBatteries.length > 1 && allEqualI && totalBatteryCurrent > 0.01) {
      // Check if in series (same loop current) vs parallel (identical voltage)
      // In series: sum of battery EMFs gives total voltage = totalPower / maxBatI
      totalSourceVoltage = totalPower / maxBatI;
    } else if (totalBatteryCurrent > 0.01) {
      totalSourceVoltage = totalPower / totalBatteryCurrent;
    }
  }

  const hasClosedLoop =
    !hasShortCircuit &&
    !hasBlownFuse &&
    batteryCells.some((b) => (cells[cellKey(b.row, b.col)]?.currentMag ?? 0) > 0.02);

  // For series batteries, totalBatteryCurrent summed each battery's current; normalize to true circuit current when batteries are in series
  let displayTotalCurrent = totalBatteryCurrent;
  if (activeBatteries.length > 1 && !hasShortCircuit) {
    const firstI = cells[cellKey(activeBatteries[0].row, activeBatteries[0].col)].currentMag;
    const isSeriesBatteries =
      activeBatteries.every(
        (b) => Math.abs(cells[cellKey(b.row, b.col)].currentMag - firstI) < 0.05
      ) && Math.abs(totalSourceVoltage - activeBatteries.reduce((s, b) => s + (b.voltage ?? 6), 0)) < 0.5;
    if (isSeriesBatteries) {
      displayTotalCurrent = firstI;
    }
  }

  const equivalentResistance =
    hasClosedLoop && displayTotalCurrent > 0.01
      ? totalSourceVoltage / displayTotalCurrent
      : null;

  // Generate Constructivist Real-Time Diagnostics
  const diagnostics: DiagnosticMessage[] = [];

  if (!hasAnyComponent) {
    diagnostics.push({
      type: 'EMPTY',
      severity: 'info',
      title: '工作台準備就緒',
      explanation: '請從下方元件盤選擇電池、導線與燈泡，點擊或拖曳至方格上拼湊電路。',
      guidingQuestion: '想想看：讓燈泡發光至少需要哪三個基本要素？',
      knowledgeId: 'closed-loop',
      affectedCells: [],
    });
  } else if (hasShortCircuit) {
    const affected = Array.from(shortedCellSet).map((k) => {
      const [row, col] = k.split(',').map(Number);
      return { row, col };
    });
    diagnostics.push({
      type: 'SHORT_CIRCUIT',
      severity: 'error',
      title: '偵測到危險短路（Short Circuit）',
      explanation:
        '電池正負極之間存在幾乎零電阻的導線捷徑，大量電流直接繞過負載湧回電池，可能導致過熱與危險。',
      guidingQuestion: '檢查看看高亮度警示的導線路徑：電流是不是找到了一條不必經過燈泡或電阻就能回到負極的捷徑？',
      knowledgeId: 'short-circuit-fuse',
      affectedCells: affected,
    });
  } else if (hasBlownFuse) {
    diagnostics.push({
      type: 'FUSE_BLOWN',
      severity: 'error',
      title: '保險絲已熔斷（自動斷電保護）',
      explanation:
        '通過保險絲的電流超過額定上限（1.5A），保險絲主動熔斷以保護電路與電池。這通常是短路或並聯過多低電阻路徑造成的。',
      guidingQuestion: '排除異常的短路導線或過載支路後，保險絲就會恢復導通狀態。找找哪條路徑讓總電流暴增了？',
      knowledgeId: 'short-circuit-fuse',
      affectedCells: blownFuseCells,
    });
  } else if (hasBurnout) {
    diagnostics.push({
      type: 'BULB_BURNOUT',
      severity: 'error',
      title: '燈泡過載燒毀（電流過大）',
      explanation:
        '根據歐姆定律 I = V / R，加在燈泡兩端的電壓過高或迴路總電阻過小，導致通過燈絲的電流超過安全上限。',
      guidingQuestion: '如果不換電池，我們可以「串聯」什麼元件來增加迴路總電阻並分擔多餘電壓？',
      knowledgeId: 'ohms-law',
      affectedCells: burnoutCells,
    });
  } else if (hasPolarityConflict) {
    diagnostics.push({
      type: 'POLARITY_CONFLICT',
      severity: 'warning',
      title: '電池極性相抵（正負極方向衝突）',
      explanation:
        '兩顆電池以「正極對正極」或「負極對負極」反向連接，彼此的電動勢互相抵消，導致電流無法有效推動。',
      guidingQuestion: '點擊其中一顆電池並旋轉 180°，讓電池以「正極接負極（＋接－）」順向串聯試試看！',
      knowledgeId: 'battery-series-polarity',
      affectedCells: batteryCells.map((b) => ({ row: b.row, col: b.col })),
    });
  } else if (batteryCells.length === 0) {
    diagnostics.push({
      type: 'OPEN_CIRCUIT',
      severity: 'warning',
      title: '缺少電源（電池）',
      explanation: '電路中還沒有放入電池，因此沒有推動電荷流動的電位差（電壓）。',
      guidingQuestion: '在元件盤中選擇電池並加入迴路中，觀察電壓如何驅動電流。',
      knowledgeId: 'voltage-concept',
      affectedCells: [],
    });
  } else if (!hasClosedLoop) {
    if (openSwitchCells.length > 0) {
      diagnostics.push({
        type: 'SWITCH_OPEN',
        severity: 'info',
        title: '開關目前為斷開狀態（OFF）',
        explanation:
          '電路中的開關處於切斷位置，迴路未閉合，因此電流為 0 A。這是開關控制電器通斷的正常物理現象。',
        guidingQuestion: '點擊開關元件將其切換為「閉合（ON）」，觀察電流是否能順利流經整條迴路！',
        knowledgeId: 'closed-loop',
        affectedCells: openSwitchCells,
      });
    } else {
      // Find disconnected terminals to help the student
      const looseCells: Array<{ row: number; col: number }> = [];
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          const cell = grid[r][c];
          if (!cell) continue;
          const conn = getConnectedDirs(grid, r, c);
          if (cell.type !== 'wire' && conn.length < 2) {
            looseCells.push({ row: r, col: c });
          } else if (cell.type === 'wire' && conn.length < 2) {
            looseCells.push({ row: r, col: c });
          }
        }
      }
      diagnostics.push({
        type: 'OPEN_CIRCUIT',
        severity: 'warning',
        title: '斷路：迴路尚未完全閉合',
        explanation:
          '電流必須從電池正極（＋）出發，經過完整無缺口的導線與元件，最終回到電池負極（－）才能形成電流。',
        guidingQuestion: '檢查元件的兩端接點方向是否都接上導線了？（點擊元件可旋轉方向）',
        knowledgeId: 'closed-loop',
        affectedCells: looseCells,
      });
    }
  } else {
    // Circuit is safely running! Check if any bulbs are very dim
    const dimBulbs = bulbCells.filter((b) => {
      const res = cells[cellKey(b.row, b.col)];
      return res && !res.isBright && res.currentMag > 0.01;
    });
    if (dimBulbs.length > 0 && brightBulbsCount === 0) {
      diagnostics.push({
        type: 'DIM_WARNING',
        severity: 'info',
        title: '電路已通電（燈泡偏暗）',
        explanation:
          '迴路已經閉合且有電流通過，但燈泡分得的電壓低於額定標準，因此呈現微亮狀態（常見於串聯分壓或電池電壓不足）。',
        guidingQuestion: '開啟「電學數值」檢視燈泡兩端的電壓（V）與電流（A），思考是否符合本關卡目標？',
        knowledgeId: 'series-circuit',
        affectedCells: dimBulbs.map((b) => ({ row: b.row, col: b.col })),
      });
    } else {
      diagnostics.push({
        type: 'NOMINAL',
        severity: 'success',
        title: '電路運作正常且穩定',
        explanation: `迴路已閉合，總輸出電流 ${displayTotalCurrent.toFixed(2)} A，無短路或過載風險。`,
        guidingQuestion: '觀察各元件的電壓與電流分布，確認是否完全符合本關卡的所有物理目標！',
        knowledgeId: 'ohms-law',
        affectedCells: [],
      });
    }
  }

  return {
    cells,
    hasShortCircuit,
    hasBurnout,
    hasBlownFuse,
    hasPolarityConflict,
    hasClosedLoop,
    totalBatteryCurrent: displayTotalCurrent,
    totalSourceVoltage,
    totalPower,
    equivalentResistance,
    litBulbsCount,
    brightBulbsCount,
    totalBulbsCount: bulbCells.length,
    diagnostics,
    primaryDiagnostic: diagnostics[0],
  };
}

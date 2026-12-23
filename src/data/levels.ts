import {
  cellKey,
  cloneGrid,
  GRID_COLS,
  GRID_ROWS,
  simulateCircuit,
} from '../engine/circuitSolver';
import {
  CircuitCell,
  CircuitGrid,
  CircuitSimulation,
  LevelDefinition,
  LevelObjectiveStatus,
} from '../types/circuit';

function collectCells(
  grid: CircuitGrid,
  predicate: (c: CircuitCell) => boolean
): CircuitCell[] {
  const out: CircuitCell[] = [];
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const cell = grid[r][c];
      if (cell && predicate(cell)) out.push(cell);
    }
  }
  return out;
}

/**
 * Helper: runs a counterfactual simulation with all switches set to specified states.
 */
function simWithSwitchStates(
  grid: CircuitGrid,
  openMap: Record<string, boolean>
): CircuitSimulation {
  const copy = cloneGrid(grid);
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const cell = copy[r][c];
      if (cell && cell.type === 'switch') {
        const k = cellKey(r, c);
        if (k in openMap) {
          cell.isOpen = openMap[k];
        }
      }
    }
  }
  return simulateCircuit(copy);
}

export const LEVELS: LevelDefinition[] = [
  // =========================================================================
  // LEVEL 1: Basic Closed Circuit
  // =========================================================================
  {
    id: 1,
    chapter: '第一章：迴路與基本元件',
    title: '點亮第一盞燈',
    subtitle: '認識閉合迴路與電流方向',
    difficulty: '基礎',
    realWorldContext: '手電筒內部最核心的結構，就是由電池、導線與燈泡所組成的完整迴路。',
    missionBrief: '將 6V 電池與 1 顆標準燈泡用導線連成一個完整的閉合迴路，讓燈泡穩定亮起。',
    constructivistPrompt:
      '試著先只接上電池的一端，觀察燈泡會不會亮？思考為什麼電流一定要「走得出去，也回得來」。',
    reflectionSummary:
      '你剛剛親手驗證了「閉合迴路（Closed Circuit）」原理：電荷必須在電池提供的電位差驅動下，從正極流出、經過燈泡燈絲做功發光，並完整回到負極，才能持續形成電流。',
    relatedKnowledgeIds: ['closed-loop', 'current-concept', 'voltage-concept'],
    parComponents: 8,
    maxBaseScore: 100,
    allowedTools: [
      { toolId: 'select' },
      { toolId: 'wire' },
      { toolId: 'eraser' },
      { toolId: 'battery_6v', maxCount: 1 },
      { toolId: 'bulb_std', maxCount: 1 },
    ],
    initialCells: [
      {
        row: 2,
        col: 1,
        type: 'battery',
        variant: '6v',
        rotation: 270,
        voltage: 6,
        label: '6V',
        locked: true,
      },
      {
        row: 2,
        col: 5,
        type: 'bulb',
        variant: 'std',
        rotation: 90,
        resistance: 10,
        ratedVoltage: 6,
        maxCurrent: 1.1,
        minGlowCurrent: 0.1,
        label: '6V燈',
      },
    ],
    hints: [
      '選取「導線」工具，在方格上按住並拖曳，即可快速畫出從電池頂端（＋）通往燈泡頂端的導線。',
      '別忘了燈泡底部也要用導線連回電池底端（－），形成一個封閉的矩形迴路。',
    ],
    evaluate: (grid, sim) => {
      const bulbs = collectCells(grid, (c) => c.type === 'bulb');
      const noFault = !sim.hasShortCircuit && !sim.hasBurnout;
      const lit = sim.brightBulbsCount >= 1 && bulbs.length === 1;

      const objectives: LevelObjectiveStatus[] = [
        {
          id: 'safe',
          text: '電路無短路或過載異常',
          passed: noFault,
        },
        {
          id: 'closed',
          text: '形成完整閉合迴路（有穩定電流通過）',
          passed: sim.hasClosedLoop,
        },
        {
          id: 'lit',
          text: '標準燈泡獲得 6.0V 電壓並明亮發光',
          passed: noFault && lit,
        },
      ];

      const passed = objectives.every((o) => o.passed);
      return {
        passed,
        objectives,
        feedback: passed
          ? '太棒了！完整的閉合迴路讓 0.60A 的穩定電流順利點亮燈泡。'
          : '請確認電池正負兩極都經由導線連接到燈泡兩端，形成沒有缺口的迴路。',
      };
    },
  },

  // =========================================================================
  // LEVEL 2: Switch Control in Series
  // =========================================================================
  {
    id: 2,
    chapter: '第一章：迴路與基本元件',
    title: '房間電燈開關',
    subtitle: '串聯開關控制迴路通斷',
    difficulty: '基礎',
    realWorldContext: '牆壁上的電燈開關其實是「串聯」在電線路徑中的機械斷路器，切斷任一點就能讓整條迴路斷電。',
    missionBrief: '在 6V 電池與標準燈泡的迴路中串聯 1 個開關，使開關閉合時燈泡全亮、斷開時燈泡完全熄滅。',
    constructivistPrompt:
      '想一想：如果把開關「並聯」在燈泡旁邊，閉合開關會發生什麼危險？（提示：電流最愛走零電阻捷徑！）',
    reflectionSummary:
      '控制開關必須與被控制的電器「串聯」在同一條電流路徑上。開關切斷時形成「斷路（Open Circuit）」，整條路徑電流瞬間歸零。',
    relatedKnowledgeIds: ['closed-loop', 'short-circuit-fuse'],
    parComponents: 10,
    maxBaseScore: 120,
    allowedTools: [
      { toolId: 'select' },
      { toolId: 'wire' },
      { toolId: 'eraser' },
      { toolId: 'battery_6v', maxCount: 1 },
      { toolId: 'bulb_std', maxCount: 1 },
      { toolId: 'switch', maxCount: 1 },
    ],
    initialCells: [
      {
        row: 2,
        col: 1,
        type: 'battery',
        variant: '6v',
        rotation: 270,
        voltage: 6,
        label: '6V',
        locked: true,
      },
      {
        row: 2,
        col: 5,
        type: 'bulb',
        variant: 'std',
        rotation: 90,
        resistance: 10,
        ratedVoltage: 6,
        maxCurrent: 1.1,
        minGlowCurrent: 0.1,
        label: '6V燈',
        locked: true,
      },
    ],
    hints: [
      '把「開關」放在上方或下方的導線路徑中間，讓所有流向燈泡的電流都必須經過開關。',
      '完成後，點擊開關測試切換 ON / OFF，確認關閉時燈泡會熄滅、開啟時燈泡會全亮。',
    ],
    evaluate: (grid, sim) => {
      const switches = collectCells(grid, (c) => c.type === 'switch');
      const hasSwitch = switches.length === 1;

      let controlsProperly = false;
      let onSafeAndBright = false;
      let offTurnsOut = false;

      if (hasSwitch) {
        const swKey = cellKey(switches[0].row, switches[0].col);
        const simOn = simWithSwitchStates(grid, { [swKey]: false });
        const simOff = simWithSwitchStates(grid, { [swKey]: true });
        onSafeAndBright =
          !simOn.hasShortCircuit && !simOn.hasBurnout && simOn.brightBulbsCount >= 1;
        offTurnsOut =
          !simOff.hasShortCircuit && simOff.litBulbsCount === 0;
        controlsProperly = onSafeAndBright && offTurnsOut;
      }

      const objectives: LevelObjectiveStatus[] = [
        {
          id: 'has-switch',
          text: '在迴路中置入 1 個控制開關',
          passed: hasSwitch,
        },
        {
          id: 'on-bright',
          text: '開關閉合（ON）時無短路且燈泡全亮',
          passed: onSafeAndBright,
        },
        {
          id: 'off-dark',
          text: '開關斷開（OFF）時能完全切斷燈泡電流',
          passed: offTurnsOut,
        },
        {
          id: 'live-on',
          text: '將開關保持於閉合（ON）狀態點亮燈泡',
          passed: controlsProperly && !sim.hasShortCircuit && sim.brightBulbsCount >= 1,
        },
      ];

      const passed = objectives.every((o) => o.passed);
      return {
        passed,
        objectives,
        feedback: passed
          ? '驗證通過！你已成功將開關串聯在主迴路上，可以安全控制房間照明。'
          : !hasSwitch
            ? '請從元件盤加入 1 個「單刀開關」串聯到迴路中。'
            : !offTurnsOut
              ? '開關斷開時燈泡仍然亮著，代表電流繞過了開關！請把開關串聯在必經路徑上。'
              : '請確認開關開啟（ON）時燈泡正常發光且沒有短路。',
      };
    },
  },

  // =========================================================================
  // LEVEL 3: Series Bulbs & Voltage Division
  // =========================================================================
  {
    id: 3,
    chapter: '第二章：串聯電路的奧秘',
    title: '串聯雙燈與分壓現象',
    subtitle: '觀察串聯總電阻相加與均分電壓',
    difficulty: '基礎',
    realWorldContext: '早期聖誕燈串採用串聯設計：總電壓被所有燈泡分攤，且只要其中一顆燒斷，整串燈就會同時熄滅。',
    missionBrief:
      '將 2 顆標準燈泡「串聯」在 6V 電池與安培計的單一迴路中，觀察每顆燈泡分得的電壓（各約 3.0V）與總電流（約 0.30A）。',
    constructivistPrompt:
      '比較看看：第 1 關單顆燈泡電流是 0.60A，現在串聯 2 顆相同燈泡後，安培計的讀數變成多少？為什麼兩顆燈都變暗了？',
    reflectionSummary:
      '在串聯電路中，電流處處相等（I = I₁ = I₂），總電阻相加（R總 = 10Ω + 10Ω = 20Ω），導致總電流減半為 0.30A，且兩顆相同燈泡平分了 6V 電源電壓（各得 3.0V）。',
    relatedKnowledgeIds: ['series-circuit', 'kvl-law', 'ohms-law'],
    parComponents: 11,
    maxBaseScore: 140,
    allowedTools: [
      { toolId: 'select' },
      { toolId: 'wire' },
      { toolId: 'eraser' },
      { toolId: 'battery_6v', maxCount: 1 },
      { toolId: 'bulb_std', maxCount: 2 },
      { toolId: 'ammeter', maxCount: 1 },
    ],
    initialCells: [
      {
        row: 2,
        col: 1,
        type: 'battery',
        variant: '6v',
        rotation: 270,
        voltage: 6,
        label: '6V',
        locked: true,
      },
      {
        row: 0,
        col: 3,
        type: 'ammeter',
        variant: 'digital',
        rotation: 0,
        label: 'A',
        locked: true,
      },
    ],
    hints: [
      '從電池正極出發，經過上方固定的「數位安培計」，接著依序串接第 1 顆燈泡與第 2 顆燈泡，最後連回電池負極。',
      '兩顆燈泡必須在同一條單一迴路上（不能分叉成並聯），這樣它們的電壓才會平分為各 3.0V。',
    ],
    evaluate: (grid, sim) => {
      const bulbs = collectCells(grid, (c) => c.type === 'bulb');
      const ammeters = collectCells(grid, (c) => c.type === 'ammeter');
      const noFault = !sim.hasShortCircuit && !sim.hasBurnout;

      const twoBulbs = bulbs.length === 2;
      const bulbResults = bulbs.map((b) => sim.cells[cellKey(b.row, b.col)]);
      const bothLit = twoBulbs && bulbResults.every((r) => r && r.isLit);

      // In series across 6V (two 10Ω bulbs): each bulb gets ~3.0V and same current ~0.30A
      const voltageDivided =
        bothLit &&
        bulbResults.every(
          (r) => r.voltageDrop >= 2.6 && r.voltageDrop <= 3.4
        );
      const sameCurrent =
        bothLit &&
        Math.abs(bulbResults[0].currentMag - bulbResults[1].currentMag) < 0.04 &&
        bulbResults[0].currentMag >= 0.25 &&
        bulbResults[0].currentMag <= 0.35;

      const ammeterReadsSeries =
        ammeters.length >= 1 &&
        ammeters.some((a) => {
          const ar = sim.cells[cellKey(a.row, a.col)];
          return ar && ar.currentMag >= 0.25 && ar.currentMag <= 0.35;
        });

      const objectives: LevelObjectiveStatus[] = [
        {
          id: 'two-bulbs',
          text: '接上 2 顆標準燈泡且皆通電發光',
          passed: noFault && bothLit,
        },
        {
          id: 'series-v',
          text: '展現串聯分壓：兩顆燈泡各分得約 3.0V 電壓',
          passed: noFault && voltageDivided,
        },
        {
          id: 'series-i',
          text: '串聯電流相等：安培計與兩燈電流皆約 0.30A',
          passed: noFault && sameCurrent && ammeterReadsSeries,
        },
      ];

      const passed = objectives.every((o) => o.passed);
      return {
        passed,
        objectives,
        feedback: passed
          ? '觀察精準！串聯使總電阻加倍（20Ω），電流降為 0.30A，兩顆燈泡各分得 3.0V。'
          : !voltageDivided && bothLit
            ? '兩顆燈泡似乎各拿到接近 6V（這是並聯喔！）。請改成單一路徑依序串接兩顆燈泡。'
            : '請將 2 顆燈泡與安培計接成單一串聯迴路。',
      };
    },
  },

  // =========================================================================
  // LEVEL 4: Ohm's Law & Current Limiting Resistor
  // =========================================================================
  {
    id: 4,
    chapter: '第二章：串聯電路的奧秘',
    title: '歐姆定律與限流保護',
    subtitle: '利用串聯電阻保護精密指示燈',
    difficulty: '進階',
    realWorldContext: '電子電路中的 LED 或精密指示燈若直接接上 9V 電池會瞬間燒毀，工程師必用歐姆定律計算並串聯「限流電阻」。',
    missionBrief:
      '畫面上有一顆耐流上限僅 0.42A 的「3V 精密指示燈（10Ω）」與 9V 電池。請串聯適當的電阻，使電流安全控制在 0.20A～0.35A 之間並點亮指示燈！',
    constructivistPrompt:
      '試算歐姆定律 I = V / R總：已知 V = 9V、燈泡電阻 = 10Ω，若要讓電流 I 降到 0.30A，總電阻 R總 應該是多少歐姆？需要再串聯多少 Ω 的電阻？',
    reflectionSummary:
      '根據歐姆定律 I = V / (R燈 + R限流)，當串聯 20Ω 電阻後，總電阻增至 30Ω，電流安全降至 9V / 30Ω = 0.30A，電阻幫指示燈分攤了 6.0V 的多餘電壓！',
    relatedKnowledgeIds: ['ohms-law', 'resistance-concept', 'series-circuit'],
    parComponents: 10,
    maxBaseScore: 160,
    allowedTools: [
      { toolId: 'select' },
      { toolId: 'wire' },
      { toolId: 'eraser' },
      { toolId: 'battery_9v', maxCount: 1 },
      { toolId: 'bulb_delicate', maxCount: 1 },
      { toolId: 'resistor_10', maxCount: 2 },
      { toolId: 'resistor_20', maxCount: 2 },
    ],
    initialCells: [
      {
        row: 2,
        col: 1,
        type: 'battery',
        variant: '9v',
        rotation: 270,
        voltage: 9,
        label: '9V',
        locked: true,
      },
      {
        row: 2,
        col: 5,
        type: 'bulb',
        variant: 'delicate',
        rotation: 90,
        resistance: 10,
        ratedVoltage: 3,
        maxCurrent: 0.42,
        minGlowCurrent: 0.12,
        label: '3V燈',
        locked: true,
      },
    ],
    hints: [
      '直接連接 9V 電池會讓電流高達 0.90A（9V ÷ 10Ω），遠超精密燈 0.42A 上限而燒毀！',
      '串聯 1 顆 20Ω 電阻（或 2 顆 10Ω 電阻），總電阻變為 10Ω + 20Ω = 30Ω，電流正好是 9V ÷ 30Ω = 0.30A！',
    ],
    evaluate: (grid, sim) => {
      const bulbs = collectCells(grid, (c) => c.type === 'bulb');
      const resistors = collectCells(grid, (c) => c.type === 'resistor');
      const bulbRes = bulbs[0] ? sim.cells[cellKey(bulbs[0].row, bulbs[0].col)] : null;

      const noFault = !sim.hasShortCircuit && !sim.hasBurnout;
      const hasResistor = resistors.length >= 1;
      const safeRange =
        !!bulbRes &&
        bulbRes.isLit &&
        !bulbRes.isBurnedOut &&
        bulbRes.currentMag >= 0.2 &&
        bulbRes.currentMag <= 0.36;

      const objectives: LevelObjectiveStatus[] = [
        {
          id: 'no-burn',
          text: '保護精密指示燈不燒毀（電流 ≤ 0.42A）',
          passed: noFault && sim.hasClosedLoop,
        },
        {
          id: 'use-resistor',
          text: '在迴路中串聯限流電阻分擔多餘電壓',
          passed: hasResistor && resistors.some((r) => (sim.cells[cellKey(r.row, r.col)]?.currentMag ?? 0) > 0.1),
        },
        {
          id: 'target-current',
          text: '指示燈穩定發光且電流落在 0.20A～0.35A',
          passed: noFault && safeRange,
          detail: bulbRes ? `目前 ${bulbRes.currentMag.toFixed(2)}A` : undefined,
        },
      ];

      const passed = objectives.every((o) => o.passed);
      return {
        passed,
        objectives,
        feedback: passed
          ? `精準計算！目前迴路電流 ${bulbRes?.currentMag.toFixed(2)}A，精密指示燈在安全額定電壓下明亮發光。`
          : sim.hasBurnout
            ? '電流過大導致精密燈燒毀了！請增加串聯電阻的歐姆值來降低電流。'
            : '請將限流電阻與精密燈串聯在 9V 迴路中，使電流落在 0.20A～0.35A 之間。',
      };
    },
  },

  // =========================================================================
  // LEVEL 5: Series Batteries & Polarity
  // =========================================================================
  {
    id: 5,
    chapter: '第二章：串聯電路的奧秘',
    title: '電池串聯升壓實驗',
    subtitle: '正負相接疊加電動勢與極性辨識',
    difficulty: '進階',
    realWorldContext: '遙控器或手電筒電池槽會把多顆 1.5V 電池頭尾相接（＋接－），將電壓疊加起來驅動需要較高電壓的裝置。',
    missionBrief:
      '高功率 12V 探照燈（20Ω）單靠 1 顆 6V 電池只會暗淡微亮。請串聯 2 顆 6V 電池以輸出 12V 電壓，使探照燈達到全亮狀態！',
    constructivistPrompt:
      '注意電池上的「＋」與「－」標記！試試看如果兩顆電池正極對正極接在一起會發生什麼現象？',
    reflectionSummary:
      '電池「順向串聯（＋接－）」時，總電動勢等於各電池電壓之和（V總 = 6V + 6V = 12V），成功以 0.60A 驅動高功率探照燈；若反向相接則電動勢彼此抵消！',
    relatedKnowledgeIds: ['battery-series-polarity', 'voltage-concept', 'power-concept'],
    parComponents: 11,
    maxBaseScore: 160,
    allowedTools: [
      { toolId: 'select' },
      { toolId: 'wire' },
      { toolId: 'eraser' },
      { toolId: 'battery_6v', maxCount: 2 },
      { toolId: 'bulb_high', maxCount: 1 },
    ],
    initialCells: [
      {
        row: 1,
        col: 1,
        type: 'battery',
        variant: '6v',
        rotation: 270,
        voltage: 6,
        label: '6V',
        locked: true,
      },
      {
        row: 2,
        col: 5,
        type: 'bulb',
        variant: 'high',
        rotation: 90,
        resistance: 20,
        ratedVoltage: 12,
        maxCurrent: 1.0,
        minGlowCurrent: 0.12,
        label: '12V燈',
        locked: true,
      },
    ],
    hints: [
      '左側已固定 1 顆 6V 電池（正極朝上、負極朝下）。請把第 2 顆 6V 電池放在它正下方或上方導線上。',
      '確保兩顆電池呈現「＋接－」的同方向串聯（點擊電池後按「旋轉」調整極性），探照燈兩端就會達到 12.0V！',
    ],
    evaluate: (grid, sim) => {
      const batteries = collectCells(grid, (c) => c.type === 'battery');
      const bulbs = collectCells(grid, (c) => c.type === 'bulb');
      const bulbRes = bulbs[0] ? sim.cells[cellKey(bulbs[0].row, bulbs[0].col)] : null;

      const noFault = !sim.hasShortCircuit && !sim.hasBurnout && !sim.hasPolarityConflict;
      const twoBatteries = batteries.length === 2;
      const reached12V = !!bulbRes && bulbRes.voltageDrop >= 11.2 && bulbRes.isBright;

      const objectives: LevelObjectiveStatus[] = [
        {
          id: 'two-bat',
          text: '在電路中接入 2 顆 6V 電池',
          passed: twoBatteries,
        },
        {
          id: 'no-polarity',
          text: '電池極性正確順向串聯（無反向抵消）',
          passed: twoBatteries && noFault && sim.hasClosedLoop,
        },
        {
          id: 'bright-12v',
          text: '12V 探照燈獲得約 12.0V 電壓並全亮',
          passed: noFault && reached12V,
          detail: bulbRes ? `目前 ${bulbRes.voltageDrop.toFixed(1)}V` : undefined,
        },
      ];

      const passed = objectives.every((o) => o.passed);
      return {
        passed,
        objectives,
        feedback: passed
          ? '升壓成功！兩顆 6V 電池順向串聯輸出 12.0V，探照燈綻放全亮度光芒（7.2W）。'
          : sim.hasPolarityConflict
            ? '偵測到電池極性相反抵消！請旋轉其中一顆電池，使正極連接另一顆的負極。'
            : '請將兩顆 6V 電池順向串聯以提供 12V 電壓給探照燈。',
      };
    },
  },

  // =========================================================================
  // LEVEL 6: Parallel Bulbs & Current Division
  // =========================================================================
  {
    id: 6,
    chapter: '第三章：並聯與居家配電',
    title: '並聯雙燈全亮奇蹟',
    subtitle: '探索並聯等壓特性與支路分流（KCL）',
    difficulty: '進階',
    realWorldContext: '街道上的路燈與家中所有插座皆採用「並聯」接法，確保每盞燈都能獲得完整電壓而不會越接越暗。',
    missionBrief:
      '將 2 顆標準燈泡「並聯」在 6V 電池兩端，讓兩顆燈泡各自獲得 6.0V 電壓並同時全亮，並觀察主幹總電流（1.20A）等於兩支路電流之和！',
    constructivistPrompt:
      '對照第 3 關（串聯總電流 0.30A）與本關（並聯總電流 1.20A）：為什麼增加一條並聯支路，總電流反而「變大」而不是變小？',
    reflectionSummary:
      '並聯電路就像拓寬了高速公路車道！每條支路各自享有完整的 6.0V 電源電壓，總等效電阻反而減半（5Ω），因此主幹總電流為各支路之和（I總 = 0.60A + 0.60A = 1.20A），完美驗證克希荷夫電流定律（KCL）。',
    relatedKnowledgeIds: ['parallel-circuit', 'kcl-law', 'household-wiring'],
    parComponents: 14,
    maxBaseScore: 180,
    allowedTools: [
      { toolId: 'select' },
      { toolId: 'wire' },
      { toolId: 'eraser' },
      { toolId: 'battery_6v', maxCount: 1 },
      { toolId: 'bulb_std', maxCount: 2 },
      { toolId: 'ammeter', maxCount: 1 },
    ],
    initialCells: [
      {
        row: 2,
        col: 1,
        type: 'battery',
        variant: '6v',
        rotation: 270,
        voltage: 6,
        label: '6V',
        locked: true,
      },
      {
        row: 2,
        col: 3,
        type: 'bulb',
        variant: 'std',
        rotation: 90,
        resistance: 10,
        ratedVoltage: 6,
        maxCurrent: 1.1,
        minGlowCurrent: 0.1,
        label: '燈1',
        locked: true,
      },
      {
        row: 2,
        col: 5,
        type: 'bulb',
        variant: 'std',
        rotation: 90,
        resistance: 10,
        ratedVoltage: 6,
        maxCurrent: 1.1,
        minGlowCurrent: 0.1,
        label: '燈2',
        locked: true,
      },
    ],
    hints: [
      '用導線在最上方（第 1 列）拉出一條橫向「正極匯流排」，同時連接電池頂端、燈1 頂端與燈2 頂端。',
      '再用導線在最下方（第 5 列）拉出「負極匯流排」，同時連回電池底端，兩條獨立的垂直並聯支路就完成囉！',
    ],
    evaluate: (grid, sim) => {
      const bulbs = collectCells(grid, (c) => c.type === 'bulb');
      const noFault = !sim.hasShortCircuit && !sim.hasBurnout;
      const bulbResults = bulbs.map((b) => sim.cells[cellKey(b.row, b.col)]);

      const bothFullVoltage =
        bulbs.length === 2 &&
        bulbResults.every(
          (r) => r && r.isBright && r.voltageDrop >= 5.5 && r.voltageDrop <= 6.3
        );
      const totalCurrentDoubled = sim.totalBatteryCurrent >= 1.1 && sim.totalBatteryCurrent <= 1.35;

      const objectives: LevelObjectiveStatus[] = [
        {
          id: 'safe',
          text: '電路無短路異常',
          passed: noFault && sim.hasClosedLoop,
        },
        {
          id: 'both-6v',
          text: '兩顆燈泡皆處於並聯，各自獲得約 6.0V 並全亮',
          passed: noFault && bothFullVoltage,
        },
        {
          id: 'kcl-sum',
          text: '主幹總電流為兩支路之和（約 1.20A）',
          passed: noFault && totalCurrentDoubled,
          detail: `目前總電流 ${sim.totalBatteryCurrent.toFixed(2)}A`,
        },
      ];

      const passed = objectives.every((o) => o.passed);
      return {
        passed,
        objectives,
        feedback: passed
          ? '太出色了！兩條並聯支路互不搶壓，各自獲得 6.0V 全亮度，主幹電流匯流為 1.20A！'
          : '請確認兩顆燈泡分別接在獨立的並聯支路上，讓各自兩端都直接連向電池正負極。',
      };
    },
  },

  // =========================================================================
  // LEVEL 7: Independent Room Switches (Parallel Branches)
  // =========================================================================
  {
    id: 7,
    chapter: '第三章：並聯與居家配電',
    title: '客廳與臥室獨立控制',
    subtitle: '並聯分路開關的獨立運作設計',
    difficulty: '進階',
    realWorldContext: '家中關掉臥室電燈時，客廳電燈依然照常發亮——這靠的是「並聯支路＋各自串聯支路開關」。',
    missionBrief:
      '建造一個包含 2 顆標準燈泡與 2 個開關的並聯電路，使每個開關都能「獨立控制」自己那間房間的燈泡，互不影響另一盞燈！',
    constructivistPrompt:
      '思考一下：開關應該放在共用的主幹導線上，還是各自放在燈泡所屬的垂直支路中？',
    reflectionSummary:
      '將開關串聯在「各自的並聯支路」內，切斷其中一條支路只會讓該支路電流歸零，另一條並聯支路仍維持 6.0V 閉合迴路，這正是現代建築照明配電的標準做法。',
    relatedKnowledgeIds: ['household-wiring', 'parallel-circuit', 'kcl-law'],
    parComponents: 16,
    maxBaseScore: 200,
    allowedTools: [
      { toolId: 'select' },
      { toolId: 'wire' },
      { toolId: 'eraser' },
      { toolId: 'battery_6v', maxCount: 1 },
      { toolId: 'bulb_std', maxCount: 2 },
      { toolId: 'switch', maxCount: 2 },
    ],
    initialCells: [
      {
        row: 2,
        col: 0,
        type: 'battery',
        variant: '6v',
        rotation: 270,
        voltage: 6,
        label: '6V',
        locked: true,
      },
      {
        row: 2,
        col: 3,
        type: 'bulb',
        variant: 'std',
        rotation: 90,
        resistance: 10,
        ratedVoltage: 6,
        maxCurrent: 1.1,
        minGlowCurrent: 0.1,
        label: '客廳',
        locked: true,
      },
      {
        row: 2,
        col: 6,
        type: 'bulb',
        variant: 'std',
        rotation: 90,
        resistance: 10,
        ratedVoltage: 6,
        maxCurrent: 1.1,
        minGlowCurrent: 0.1,
        label: '臥室',
        locked: true,
      },
    ],
    hints: [
      '在第 3 欄（客廳燈上方或下方）串聯第 1 個開關（旋轉為垂直方向 90°）。',
      '在第 6 欄（臥室燈上方或下方）串聯第 2 個開關（垂直方向），並用上下兩條導線匯流排接回電池正負極。',
    ],
    evaluate: (grid, sim) => {
      const bulbs = collectCells(grid, (c) => c.type === 'bulb');
      const switches = collectCells(grid, (c) => c.type === 'switch');

      let allOnBright = false;
      let independentControl = false;

      if (bulbs.length === 2 && switches.length === 2) {
        const s0 = cellKey(switches[0].row, switches[0].col);
        const s1 = cellKey(switches[1].row, switches[1].col);
        const b0 = cellKey(bulbs[0].row, bulbs[0].col);
        const b1 = cellKey(bulbs[1].row, bulbs[1].col);

        const simBothOn = simWithSwitchStates(grid, { [s0]: false, [s1]: false });
        const simOnlyS0Off = simWithSwitchStates(grid, { [s0]: true, [s1]: false });
        const simOnlyS1Off = simWithSwitchStates(grid, { [s0]: false, [s1]: true });

        allOnBright =
          !simBothOn.hasShortCircuit &&
          !simBothOn.hasBurnout &&
          simBothOn.cells[b0]?.isBright &&
          simBothOn.cells[b1]?.isBright &&
          simBothOn.cells[b0].voltageDrop >= 5.5 &&
          simBothOn.cells[b1].voltageDrop >= 5.5;

        // Check that opening s0 turns off exactly 1 bulb (and the other stays bright),
        // and opening s1 turns off the OTHER bulb (and the first stays bright)
        const s0ControlsB0 =
          !simOnlyS0Off.hasShortCircuit &&
          !simOnlyS0Off.cells[b0]?.isLit &&
          simOnlyS0Off.cells[b1]?.isBright;
        const s1ControlsB1 =
          !simOnlyS1Off.hasShortCircuit &&
          simOnlyS1Off.cells[b0]?.isBright &&
          !simOnlyS1Off.cells[b1]?.isLit;

        const s0ControlsB1 =
          !simOnlyS0Off.hasShortCircuit &&
          simOnlyS0Off.cells[b0]?.isBright &&
          !simOnlyS0Off.cells[b1]?.isLit;
        const s1ControlsB0 =
          !simOnlyS1Off.hasShortCircuit &&
          !simOnlyS1Off.cells[b0]?.isLit &&
          simOnlyS1Off.cells[b1]?.isBright;

        independentControl =
          (s0ControlsB0 && s1ControlsB1) || (s0ControlsB1 && s1ControlsB0);
      }

      const objectives: LevelObjectiveStatus[] = [
        {
          id: 'two-sw',
          text: '配置 2 個獨立支路開關',
          passed: switches.length === 2,
        },
        {
          id: 'all-bright',
          text: '兩開關皆閉合時，客廳與臥室燈皆 6.0V 全亮',
          passed: allOnBright,
        },
        {
          id: 'independent',
          text: '切斷任一開關僅熄滅該房間燈泡，另一房間維持全亮',
          passed: independentControl,
        },
        {
          id: 'current-active',
          text: '無短路且目前電路正常通電',
          passed: !sim.hasShortCircuit && !sim.hasBurnout && sim.brightBulbsCount >= 1,
        },
      ];

      const passed = objectives.every((o) => o.passed);
      return {
        passed,
        objectives,
        feedback: passed
          ? '完美配電！兩組房間開關完全獨立運作，這就是真實居家並聯照明的核心結構。'
          : !independentControl && switches.length === 2
            ? '目前有開關同時影響了兩盞燈，或是無法關掉任一盞燈。請確認每個開關都分別串聯在各自的燈泡支路上！'
            : '請在客廳與臥室兩條並聯支路上各串聯 1 個開關。',
      };
    },
  },

  // =========================================================================
  // LEVEL 8: Master Switch + Main Fuse (Series-Parallel Combination)
  // =========================================================================
  {
    id: 8,
    chapter: '第三章：並聯與居家配電',
    title: '總開關與分路保護',
    subtitle: '串並聯混聯：主幹控制與保險絲配置',
    difficulty: '進階',
    realWorldContext: '配電箱裡有「總開關」與「無熔絲開關（保險絲）」，它們都串聯在進入屋內的主幹電線上，負責一鍵斷電與總電流保護。',
    missionBrief:
      '建立串並聯混聯電路：將 1 個「總開關」與 1 個「安全保險絲（1.5A）」串聯於主幹，同時保護並控制後方 2 顆並聯全亮的標準燈泡！',
    constructivistPrompt:
      '主幹上的保險絲承載的是單顆燈泡電流（0.6A），還是兩顆並聯燈泡的總電流（1.2A）？這代表過多並聯電器為什麼會跳電！',
    reflectionSummary:
      '你完成了經典的「串並聯混聯」設計：總開關與保險絲位於主幹，流經它們的是各並聯分路的總電流（1.20A < 1.5A 安全範圍），既能一鍵切斷全屋電源，也能在過載時統一保護！',
    relatedKnowledgeIds: ['series-parallel', 'short-circuit-fuse', 'household-wiring'],
    parComponents: 16,
    maxBaseScore: 220,
    allowedTools: [
      { toolId: 'select' },
      { toolId: 'wire' },
      { toolId: 'eraser' },
      { toolId: 'battery_6v', maxCount: 1 },
      { toolId: 'bulb_std', maxCount: 2 },
      { toolId: 'switch', maxCount: 1 },
      { toolId: 'fuse', maxCount: 1 },
    ],
    initialCells: [
      {
        row: 2,
        col: 0,
        type: 'battery',
        variant: '6v',
        rotation: 270,
        voltage: 6,
        label: '6V',
        locked: true,
      },
      {
        row: 2,
        col: 4,
        type: 'bulb',
        variant: 'std',
        rotation: 90,
        resistance: 10,
        ratedVoltage: 6,
        maxCurrent: 1.1,
        minGlowCurrent: 0.1,
        label: '燈A',
        locked: true,
      },
      {
        row: 2,
        col: 6,
        type: 'bulb',
        variant: 'std',
        rotation: 90,
        resistance: 10,
        ratedVoltage: 6,
        maxCurrent: 1.1,
        minGlowCurrent: 0.1,
        label: '燈B',
        locked: true,
      },
    ],
    hints: [
      '把「開關」與「保險絲」放在電池右側、還沒有分岔到燈A與燈B之前的「主幹導線」（例如第 0 列第 1～2 格，或第 4 列第 1～2 格）。',
      '主幹通過開關與保險絲後，再分岔並聯接到燈A（第 4 欄）與燈B（第 6 欄）。',
    ],
    evaluate: (grid, sim) => {
      const bulbs = collectCells(grid, (c) => c.type === 'bulb');
      const switches = collectCells(grid, (c) => c.type === 'switch');
      const fuses = collectCells(grid, (c) => c.type === 'fuse');

      let masterWorks = false;
      let fuseOnMainTrunk = false;
      let bothParallelBright = false;

      if (bulbs.length === 2 && switches.length === 1 && fuses.length === 1) {
        const swKey = cellKey(switches[0].row, switches[0].col);
        const fuseKey = cellKey(fuses[0].row, fuses[0].col);
        const b0 = cellKey(bulbs[0].row, bulbs[0].col);
        const b1 = cellKey(bulbs[1].row, bulbs[1].col);

        const simOn = simWithSwitchStates(grid, { [swKey]: false });
        const simOff = simWithSwitchStates(grid, { [swKey]: true });

        bothParallelBright =
          !simOn.hasShortCircuit &&
          !simOn.hasBlownFuse &&
          !simOn.hasBurnout &&
          simOn.cells[b0]?.isBright &&
          simOn.cells[b1]?.isBright &&
          simOn.cells[b0].voltageDrop >= 5.4 &&
          simOn.cells[b1].voltageDrop >= 5.4;

        masterWorks =
          bothParallelBright &&
          !simOff.hasShortCircuit &&
          simOff.litBulbsCount === 0;

        const fuseI = simOn.cells[fuseKey]?.currentMag ?? 0;
        fuseOnMainTrunk =
          bothParallelBright &&
          !simOn.cells[fuseKey]?.isBlown &&
          fuseI >= 1.05 &&
          fuseI <= 1.4;
      }

      const objectives: LevelObjectiveStatus[] = [
        {
          id: 'parallel-bulbs',
          text: '兩顆燈泡並聯且各達約 6.0V 全亮',
          passed: bothParallelBright,
        },
        {
          id: 'master-sw',
          text: '總開關能同時切斷兩顆燈泡電源',
          passed: masterWorks,
        },
        {
          id: 'main-fuse',
          text: '保險絲串聯於主幹（承載總電流約 1.20A 且未熔斷）',
          passed: fuseOnMainTrunk,
        },
        {
          id: 'live-on',
          text: '目前總開關為閉合狀態並點亮兩燈',
          passed:
            masterWorks &&
            fuseOnMainTrunk &&
            !sim.hasBlownFuse &&
            sim.brightBulbsCount === 2,
        },
      ];

      const passed = objectives.every((o) => o.passed);
      return {
        passed,
        objectives,
        feedback: passed
          ? '主幹防護到位！總開關與保險絲精準守護總電流 1.20A 的雙路並聯照明。'
          : !fuseOnMainTrunk && fuses.length === 1
            ? '保險絲目前沒有放在「主幹」上（通過它的電流不到兩燈總和 1.2A），請移至分岔前的主幹路徑！'
            : '請將總開關與保險絲串聯在主幹路徑上，再並聯分岔給兩顆燈泡。',
      };
    },
  },

  // =========================================================================
  // LEVEL 9: Troubleshooting Short Circuit & Fuse Recovery
  // =========================================================================
  {
    id: 9,
    chapter: '第四章：安全防護與綜合挑戰',
    title: '排除短路與保險絲復原',
    subtitle: '電路檢修：診斷異常路徑並修復供電',
    difficulty: '挑戰',
    realWorldContext: '電線外皮破損相碰會造成短路跳電！電工師傅必須讀懂電路結構，移除短路點才能讓保險絲安全復歸。',
    missionBrief:
      '這個實驗台因誤接了一條「零電阻短路捷徑」，導致主幹保險絲熔斷、所有燈泡熄滅！請找出並移除多餘的短路導線（或錯誤路徑），讓兩顆並聯燈泡恢復安全全亮。',
    constructivistPrompt:
      '觀察右上角的即時診斷提示：為什麼保險絲一通電就瞬間熔斷？從電池正極一路追蹤到負極，看看哪一條垂直路徑「沒有經過任何負載」就直接連通了！',
    reflectionSummary:
      '短路會讓迴路等效電阻趨近於零，根據 I = V/R 瞬間引發極大電流，幸好主幹保險絲先一步熔斷保護了電源。移除無負載捷徑後，電路立刻恢復 1.20A 安全運作！',
    relatedKnowledgeIds: ['short-circuit-fuse', 'ohms-law', 'kcl-law'],
    parComponents: 14,
    maxBaseScore: 240,
    allowedTools: [
      { toolId: 'select' },
      { toolId: 'wire' },
      { toolId: 'eraser' },
    ],
    initialCells: [
      // Battery on left
      {
        row: 2,
        col: 0,
        type: 'battery',
        variant: '6v',
        rotation: 270,
        voltage: 6,
        label: '6V',
        locked: true,
      },
      // Top main trunk with Fuse
      { row: 1, col: 0, type: 'wire', variant: 'copper', rotation: 0 },
      { row: 0, col: 0, type: 'wire', variant: 'copper', rotation: 0 },
      {
        row: 0,
        col: 1,
        type: 'fuse',
        variant: '1.5a',
        rotation: 0,
        maxCurrent: 1.5,
        label: '1.5A',
        locked: true,
      },
      { row: 0, col: 2, type: 'wire', variant: 'copper', rotation: 0 },
      { row: 0, col: 3, type: 'wire', variant: 'copper', rotation: 0 },
      { row: 0, col: 4, type: 'wire', variant: 'copper', rotation: 0 },
      { row: 0, col: 5, type: 'wire', variant: 'copper', rotation: 0 },
      // Bottom return bus
      { row: 3, col: 0, type: 'wire', variant: 'copper', rotation: 0 },
      { row: 4, col: 0, type: 'wire', variant: 'copper', rotation: 0 },
      { row: 4, col: 1, type: 'wire', variant: 'copper', rotation: 0 },
      { row: 4, col: 2, type: 'wire', variant: 'copper', rotation: 0 },
      { row: 4, col: 3, type: 'wire', variant: 'copper', rotation: 0 },
      { row: 4, col: 4, type: 'wire', variant: 'copper', rotation: 0 },
      { row: 4, col: 5, type: 'wire', variant: 'copper', rotation: 0 },
      // Branch 1: Bulb 1 at col 3
      { row: 1, col: 3, type: 'wire', variant: 'copper', rotation: 0 },
      {
        row: 2,
        col: 3,
        type: 'bulb',
        variant: 'std',
        rotation: 90,
        resistance: 10,
        ratedVoltage: 6,
        maxCurrent: 1.1,
        minGlowCurrent: 0.1,
        label: '燈1',
        locked: true,
      },
      { row: 3, col: 3, type: 'wire', variant: 'copper', rotation: 0 },
      // Branch 2: Bulb 2 at col 5
      { row: 1, col: 5, type: 'wire', variant: 'copper', rotation: 0 },
      {
        row: 2,
        col: 5,
        type: 'bulb',
        variant: 'std',
        rotation: 90,
        resistance: 10,
        ratedVoltage: 6,
        maxCurrent: 1.1,
        minGlowCurrent: 0.1,
        label: '燈2',
        locked: true,
      },
      { row: 3, col: 5, type: 'wire', variant: 'copper', rotation: 0 },
      // THE FAULT: Accidental short-circuit wire column at col 2!
      { row: 1, col: 2, type: 'wire', variant: 'copper', rotation: 0 },
      { row: 2, col: 2, type: 'wire', variant: 'copper', rotation: 0 },
      { row: 3, col: 2, type: 'wire', variant: 'copper', rotation: 0 },
    ],
    hints: [
      '仔細看第 3 欄（燈1 左邊那一排直向導線）：它直接把上方正極匯流排與下方負極匯流排連通，完全繞過了燈泡！',
      '使用「移除工具」把那排沒有經過任何元件的直向短路導線清掉，保險絲就會立即復原！',
    ],
    evaluate: (grid, sim) => {
      const fuses = collectCells(grid, (c) => c.type === 'fuse');
      const fuseKey = fuses[0] ? cellKey(fuses[0].row, fuses[0].col) : '';
      const fuseIntact = fuseKey ? !sim.cells[fuseKey]?.isBlown && (sim.cells[fuseKey]?.currentMag ?? 0) > 1.0 : false;

      const objectives: LevelObjectiveStatus[] = [
        {
          id: 'no-short',
          text: '完全排除零電阻短路路徑',
          passed: !sim.hasShortCircuit && !sim.hasBlownFuse,
        },
        {
          id: 'fuse-ok',
          text: '保險絲恢復導通且電流小於 1.5A 上限',
          passed: fuseIntact,
        },
        {
          id: 'bulbs-restored',
          text: '兩顆並聯燈泡皆恢復 6.0V 明亮供電',
          passed: !sim.hasShortCircuit && !sim.hasBlownFuse && sim.brightBulbsCount === 2,
        },
      ];

      const passed = objectives.every((o) => o.passed);
      return {
        passed,
        objectives,
        feedback: passed
          ? '檢修完成！短路路徑已徹底清除，保險絲順利復原並恢復雙燈穩定供電。'
          : '保險絲仍處於熔斷或斷路狀態，請找出並移除沒有經過燈泡就直接連通正負匯流排的導線！',
      };
    },
  },

  // =========================================================================
  // LEVEL 10: Capstone — Smart Classroom Dual-Zone Lighting System
  // =========================================================================
  {
    id: 10,
    chapter: '第四章：安全防護與綜合挑戰',
    title: '智慧教室雙區照明系統',
    subtitle: '綜合應用：9V 電源、總開關、並聯分路與限流保護',
    difficulty: '挑戰',
    realWorldContext: '真實工程系統往往同時包含不同規格的負載：主照明燈需要高亮度，而精密狀態指示燈需要限流電阻保護，並由統一總開關管理。',
    missionBrief:
      '使用 9V 電源設計完整電路：① 主幹配置 1 個總開關；② 並聯兩條支路：支路 A 為「標準主燈」（可承受 9V / 0.9A 全亮），支路 B 為「3V 精密指示燈」且必須串聯 20Ω 電阻限流保護不燒毀！',
    constructivistPrompt:
      '綜合你前面學到的所有定律：9V 並聯下，標準燈（10Ω）電流是 0.90A（安全且極亮），而精密指示燈（10Ω，限流 0.42A）串聯 20Ω 後電流是多少？主幹總電流又是多少？',
    reflectionSummary:
      '恭喜通關全套實驗！你同時運用了歐姆定律（I = 9V/30Ω = 0.30A 保護精密支路）、並聯等壓與 KCL 分流（總電流 0.90A + 0.30A = 1.20A），以及主幹串聯總開關控制，真正以工程師思維建構出安全可靠的混合電路！',
    relatedKnowledgeIds: [
      'series-parallel',
      'ohms-law',
      'kcl-law',
      'household-wiring',
    ],
    parComponents: 19,
    maxBaseScore: 300,
    allowedTools: [
      { toolId: 'select' },
      { toolId: 'wire' },
      { toolId: 'eraser' },
      { toolId: 'battery_9v', maxCount: 1 },
      { toolId: 'switch', maxCount: 1 },
      { toolId: 'bulb_std', maxCount: 1 },
      { toolId: 'bulb_delicate', maxCount: 1 },
      { toolId: 'resistor_20', maxCount: 1 },
      { toolId: 'resistor_10', maxCount: 2 },
    ],
    initialCells: [
      {
        row: 2,
        col: 0,
        type: 'battery',
        variant: '9v',
        rotation: 270,
        voltage: 9,
        label: '9V',
        locked: true,
      },
    ],
    hints: [
      '先在電池上方或下方主幹處放置 1 個「單刀開關」，確保總開關切斷時後方兩條支路都會斷電。',
      '支路 A（例如第 3 欄）放 1 顆「標準燈泡」直接並聯在 9V 上；支路 B（例如第 5 欄或第 6 欄）將「3V 精密指示燈」與「20Ω 電阻」垂直串聯在一起再並聯接上主幹！',
    ],
    evaluate: (grid, sim) => {
      const stdBulbs = collectCells(
        grid,
        (c) => c.type === 'bulb' && c.variant === 'std'
      );
      const delBulbs = collectCells(
        grid,
        (c) => c.type === 'bulb' && c.variant === 'delicate'
      );
      const switches = collectCells(grid, (c) => c.type === 'switch');

      let masterWorks = false;
      let stdBright = false;
      let delProtected = false;

      if (stdBulbs.length === 1 && delBulbs.length === 1 && switches.length === 1) {
        const swKey = cellKey(switches[0].row, switches[0].col);
        const stdKey = cellKey(stdBulbs[0].row, stdBulbs[0].col);
        const delKey = cellKey(delBulbs[0].row, delBulbs[0].col);

        const simOn = simWithSwitchStates(grid, { [swKey]: false });
        const simOff = simWithSwitchStates(grid, { [swKey]: true });

        const stdRes = simOn.cells[stdKey];
        const delRes = simOn.cells[delKey];

        stdBright =
          !simOn.hasShortCircuit &&
          !simOn.hasBurnout &&
          !!stdRes &&
          stdRes.isBright &&
          stdRes.voltageDrop >= 7.5;

        delProtected =
          !simOn.hasShortCircuit &&
          !simOn.hasBurnout &&
          !!delRes &&
          delRes.isLit &&
          !delRes.isBurnedOut &&
          delRes.currentMag >= 0.2 &&
          delRes.currentMag <= 0.38;

        masterWorks =
          stdBright &&
          delProtected &&
          !simOff.hasShortCircuit &&
          simOff.litBulbsCount === 0;
      }

      const objectives: LevelObjectiveStatus[] = [
        {
          id: 'std-branch',
          text: '支路 A：標準主燈以並聯全亮運作（≥ 7.5V）',
          passed: stdBright,
        },
        {
          id: 'del-branch',
          text: '支路 B：精密指示燈串聯電阻保護不燒毀且穩定發光',
          passed: delProtected,
        },
        {
          id: 'master-sw',
          text: '主幹總開關可同時控制兩條支路通斷',
          passed: masterWorks,
        },
        {
          id: 'live-ok',
          text: '目前總開關閉合、無任何短路或燒毀',
          passed:
            masterWorks &&
            !sim.hasShortCircuit &&
            !sim.hasBurnout &&
            sim.litBulbsCount === 2,
        },
      ];

      const passed = objectives.every((o) => o.passed);
      return {
        passed,
        objectives,
        feedback: passed
          ? '工程師級的完美實作！你已完整掌握串聯限流、並聯配電與總開關控制的整合設計。'
          : sim.hasBurnout
            ? '精密指示燈燒毀了！請確認它在自己的並聯支路中串聯了 20Ω 電阻。'
            : '請建立總開關主幹，並聯標準主燈支路與「精密燈＋20Ω 電阻」保護支路。',
      };
    },
  },
];

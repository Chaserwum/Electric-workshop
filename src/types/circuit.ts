export type Direction = 'N' | 'E' | 'S' | 'W';
export type Rotation = 0 | 90 | 180 | 270;

export type ComponentType =
  | 'wire'
  | 'battery'
  | 'bulb'
  | 'resistor'
  | 'switch'
  | 'fuse'
  | 'ammeter';

export type ToolId =
  | 'select'
  | 'wire'
  | 'eraser'
  | 'battery_3v'
  | 'battery_6v'
  | 'battery_9v'
  | 'bulb_std'
  | 'bulb_delicate'
  | 'bulb_high'
  | 'resistor_10'
  | 'resistor_20'
  | 'switch'
  | 'fuse'
  | 'ammeter';

export interface CircuitCell {
  id: string;
  row: number;
  col: number;
  type: ComponentType;
  variant: string;
  rotation: Rotation;
  label?: string;
  /** Battery EMF in Volts */
  voltage?: number;
  /** Bulb or Resistor resistance in Ohms */
  resistance?: number;
  /** Bulb rated voltage for full brightness */
  ratedVoltage?: number;
  /** Bulb maximum safe current in Amps before burnout */
  maxCurrent?: number;
  /** Bulb minimum visible glow current in Amps */
  minGlowCurrent?: number;
  /** Switch open/closed state */
  isOpen?: boolean;
  /** Fixed cells cannot be deleted/moved by the student (used in troubleshooting levels) */
  locked?: boolean;
}

export type CircuitGrid = (CircuitCell | null)[][];

export interface WireEdgeFlow {
  dir: Direction;
  /** Positive means conventional current flows OUT of this cell toward `dir` */
  currentOut: number;
}

export interface CellSimulationResult {
  row: number;
  col: number;
  /** Voltage drop across 2-terminal element (Volts, magnitude) */
  voltageDrop: number;
  /** Signed current from terminal A -> terminal B (Amps) */
  current: number;
  /** Magnitude of current (Amps) */
  currentMag: number;
  /** Power dissipated or supplied (Watts) */
  power: number;
  /** Bulb normalized brightness 0..1.3 */
  brightness: number;
  /** Whether bulb is visibly lit */
  isLit: boolean;
  /** Whether bulb is brightly lit (>= 70% rated voltage) */
  isBright: boolean;
  /** Whether bulb burned out due to overcurrent */
  isBurnedOut: boolean;
  /** Whether fuse melted/blew */
  isBlown: boolean;
  /** Whether this cell is part of a short circuit path */
  isShorted: boolean;
  /** Connected directions on this cell */
  connectedDirs: Direction[];
  /** Per-direction current flow for animating electrons/current */
  edgeFlows: WireEdgeFlow[];
  /** Node voltage average / port voltages for inspection */
  portVoltages: Partial<Record<Direction, number>>;
}

export type DiagnosticType =
  | 'EMPTY'
  | 'SHORT_CIRCUIT'
  | 'FUSE_BLOWN'
  | 'BULB_BURNOUT'
  | 'POLARITY_CONFLICT'
  | 'OPEN_CIRCUIT'
  | 'SWITCH_OPEN'
  | 'DIM_WARNING'
  | 'NOMINAL';

export type DiagnosticSeverity = 'error' | 'warning' | 'info' | 'success';

export interface DiagnosticMessage {
  type: DiagnosticType;
  severity: DiagnosticSeverity;
  title: string;
  explanation: string;
  guidingQuestion: string;
  knowledgeId: string;
  affectedCells: Array<{ row: number; col: number }>;
}

export interface CircuitSimulation {
  cells: Record<string, CellSimulationResult>;
  hasShortCircuit: boolean;
  hasBurnout: boolean;
  hasBlownFuse: boolean;
  hasPolarityConflict: boolean;
  hasClosedLoop: boolean;
  totalBatteryCurrent: number;
  totalSourceVoltage: number;
  totalPower: number;
  equivalentResistance: number | null;
  litBulbsCount: number;
  brightBulbsCount: number;
  totalBulbsCount: number;
  diagnostics: DiagnosticMessage[];
  primaryDiagnostic: DiagnosticMessage;
}

export interface LevelObjectiveStatus {
  id: string;
  text: string;
  passed: boolean;
  detail?: string;
}

export interface LevelEvaluation {
  passed: boolean;
  objectives: LevelObjectiveStatus[];
  feedback: string;
}

export interface PaletteAllowance {
  toolId: ToolId;
  maxCount?: number; // undefined = unlimited
}

export interface LevelDefinition {
  id: number;
  chapter: string;
  title: string;
  subtitle: string;
  difficulty: '基礎' | '進階' | '挑戰';
  realWorldContext: string;
  missionBrief: string;
  constructivistPrompt: string;
  reflectionSummary: string;
  relatedKnowledgeIds: string[];
  parComponents: number; // ideal non-wire component + wire count for 3-star efficiency
  maxBaseScore: number;
  allowedTools: PaletteAllowance[];
  initialCells: Array<Omit<CircuitCell, 'id'>>;
  hints: string[];
  evaluate: (grid: CircuitGrid, sim: CircuitSimulation) => LevelEvaluation;
}

export interface ConceptQuiz {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export type KnowledgeCategory =
  | '基礎概念'
  | '物理定律'
  | '電路拓撲'
  | '安全防護'
  | '生活應用';

export interface KnowledgeArticle {
  id: string;
  title: string;
  englishTitle: string;
  category: KnowledgeCategory;
  summary: string;
  formula?: string;
  formulaNote?: string;
  analogyTitle: string;
  analogy: string;
  corePrinciples: string[];
  misconception: {
    myth: string;
    truth: string;
  };
  inquiryTask: string;
  relatedLevelId?: number;
  quiz: ConceptQuiz;
}

export interface LevelRecord {
  completed: boolean;
  bestScore: number;
  stars: 0 | 1 | 2 | 3;
  attempts: number;
  hintsUsed: number;
  bestCellCount: number;
  completedAt?: string;
}

export interface MistakeStats {
  shortCircuits: number;
  openCircuits: number;
  overloads: number;
  polarityConflicts: number;
}

export interface PlayerProgress {
  levelRecords: Record<number, LevelRecord>;
  masteredKnowledgeIds: string[];
  knowledgeScore: number;
  mistakeStats: MistakeStats;
  totalVerifications: number;
  firstTryClears: number;
}

export type AppView = 'levels' | 'play' | 'sandbox' | 'knowledge' | 'stats';

import { CircuitCell, ComponentType, Rotation, ToolId } from '../types/circuit';

export interface ToolSpec {
  id: ToolId;
  name: string;
  shortName: string;
  specText: string;
  description: string;
  category: 'tool' | 'source' | 'load' | 'control';
  componentType?: ComponentType;
  defaults?: Partial<CircuitCell>;
}

export const TOOL_CATALOG: Record<ToolId, ToolSpec> = {
  select: {
    id: 'select',
    name: '選取 / 操作',
    shortName: '選取',
    specText: '檢查・切換・旋轉',
    description: '點擊元件檢視電壓與電流數值、旋轉方向或切換開關狀態。',
    category: 'tool',
  },
  wire: {
    id: 'wire',
    name: '銅質導線',
    shortName: '導線',
    specText: 'R ≈ 0 Ω',
    description: '點擊或拖曳於方格上自動串接相鄰元件與轉角節點。',
    category: 'tool',
    componentType: 'wire',
    defaults: { type: 'wire', variant: 'copper' },
  },
  eraser: {
    id: 'eraser',
    name: '移除工具',
    shortName: '移除',
    specText: '清除元件',
    description: '點擊或拖曳移除非鎖定的導線與元件。',
    category: 'tool',
  },
  battery_3v: {
    id: 'battery_3v',
    name: '3V 乾電池',
    shortName: '3V 電池',
    specText: '3.0 V',
    description: '提供 3 伏特直流電動勢，適合低壓實驗與多顆電池串聯。',
    category: 'source',
    componentType: 'battery',
    defaults: { type: 'battery', variant: '3v', voltage: 3, label: '3V' },
  },
  battery_6v: {
    id: 'battery_6v',
    name: '6V 直流電源',
    shortName: '6V 電池',
    specText: '6.0 V',
    description: '標準實驗室 6 伏特直流電源，可穩定驅動標準燈泡。',
    category: 'source',
    componentType: 'battery',
    defaults: { type: 'battery', variant: '6v', voltage: 6, label: '6V' },
  },
  battery_9v: {
    id: 'battery_9v',
    name: '9V 高壓電池',
    shortName: '9V 電池',
    specText: '9.0 V',
    description: '較高電壓的 9 伏特電源，連接低耐壓燈泡時需搭配電阻限流。',
    category: 'source',
    componentType: 'battery',
    defaults: { type: 'battery', variant: '9v', voltage: 9, label: '9V' },
  },
  bulb_std: {
    id: 'bulb_std',
    name: '標準燈泡',
    shortName: '標準燈泡',
    specText: '6V・10Ω',
    description: '額定 6V、電阻 10Ω，安全上限 1.1A，適合串聯與並聯觀察。',
    category: 'load',
    componentType: 'bulb',
    defaults: {
      type: 'bulb',
      variant: 'std',
      resistance: 10,
      ratedVoltage: 6,
      maxCurrent: 1.1,
      minGlowCurrent: 0.1,
      label: '6V燈',
    },
  },
  bulb_delicate: {
    id: 'bulb_delicate',
    name: '精密指示燈',
    shortName: '精密燈',
    specText: '3V・10Ω・限0.4A',
    description: '耐流較低的精密小燈泡（上限 0.40A），直接接高壓會燒毀，需串聯電阻保護。',
    category: 'load',
    componentType: 'bulb',
    defaults: {
      type: 'bulb',
      variant: 'delicate',
      resistance: 10,
      ratedVoltage: 3,
      maxCurrent: 0.42,
      minGlowCurrent: 0.12,
      label: '3V燈',
    },
  },
  bulb_high: {
    id: 'bulb_high',
    name: '高功率探照燈',
    shortName: '探照燈',
    specText: '12V・20Ω',
    description: '需較高電壓（額定 12V）才會明亮發光的探照燈泡，單顆 6V 僅微亮。',
    category: 'load',
    componentType: 'bulb',
    defaults: {
      type: 'bulb',
      variant: 'high',
      resistance: 20,
      ratedVoltage: 12,
      maxCurrent: 1.0,
      minGlowCurrent: 0.12,
      label: '12V燈',
    },
  },
  resistor_10: {
    id: 'resistor_10',
    name: '10Ω 碳膜電阻',
    shortName: '10Ω 電阻',
    specText: '10 Ω',
    description: '提供 10 歐姆固定電阻，用於分壓與限制迴路電流。',
    category: 'load',
    componentType: 'resistor',
    defaults: { type: 'resistor', variant: '10', resistance: 10, label: '10Ω' },
  },
  resistor_20: {
    id: 'resistor_20',
    name: '20Ω 限流電阻',
    shortName: '20Ω 電阻',
    specText: '20 Ω',
    description: '提供 20 歐姆較大電阻，能大幅降低串聯迴路中的電流強度。',
    category: 'load',
    componentType: 'resistor',
    defaults: { type: 'resistor', variant: '20', resistance: 20, label: '20Ω' },
  },
  switch: {
    id: 'switch',
    name: '單刀開關',
    shortName: '開關',
    specText: 'ON / OFF',
    description: '可手動點擊切換通斷狀態，控制整條主幹或單一支路的電流。',
    category: 'control',
    componentType: 'switch',
    defaults: { type: 'switch', variant: 'spst', isOpen: false, label: '開關' },
  },
  fuse: {
    id: 'fuse',
    name: '安全保險絲',
    shortName: '保險絲',
    specText: '上限 1.5A',
    description: '串聯於主幹電路中，當電流超過 1.5A 時自動熔斷保護整體電路。',
    category: 'control',
    componentType: 'fuse',
    defaults: { type: 'fuse', variant: '1.5a', maxCurrent: 1.5, label: '1.5A' },
  },
  ammeter: {
    id: 'ammeter',
    name: '數位安培計',
    shortName: '安培計',
    specText: '串聯測 I',
    description: '極低內阻的電流感測元件，串聯在路徑上可即時顯示精確安培讀數。',
    category: 'control',
    componentType: 'ammeter',
    defaults: { type: 'ammeter', variant: 'digital', label: 'A' },
  },
};

export const SANDBOX_TOOLS: ToolId[] = [
  'select',
  'wire',
  'eraser',
  'battery_3v',
  'battery_6v',
  'battery_9v',
  'bulb_std',
  'bulb_delicate',
  'bulb_high',
  'resistor_10',
  'resistor_20',
  'switch',
  'fuse',
  'ammeter',
];

let cellCounter = 1;

export function createCellFromTool(
  toolId: ToolId,
  row: number,
  col: number,
  rotation: Rotation = 0
): CircuitCell | null {
  const spec = TOOL_CATALOG[toolId];
  if (!spec || !spec.componentType || !spec.defaults) return null;
  return {
    id: `cell_${Date.now()}_${cellCounter++}`,
    row,
    col,
    rotation,
    type: spec.componentType,
    variant: spec.defaults.variant ?? 'default',
    label: spec.defaults.label,
    voltage: spec.defaults.voltage,
    resistance: spec.defaults.resistance,
    ratedVoltage: spec.defaults.ratedVoltage,
    maxCurrent: spec.defaults.maxCurrent,
    minGlowCurrent: spec.defaults.minGlowCurrent,
    isOpen: spec.defaults.isOpen,
  };
}

export function getCellToolId(cell: CircuitCell): ToolId {
  if (cell.type === 'wire') return 'wire';
  if (cell.type === 'battery') {
    if (cell.variant === '3v') return 'battery_3v';
    if (cell.variant === '9v') return 'battery_9v';
    return 'battery_6v';
  }
  if (cell.type === 'bulb') {
    if (cell.variant === 'delicate') return 'bulb_delicate';
    if (cell.variant === 'high') return 'bulb_high';
    return 'bulb_std';
  }
  if (cell.type === 'resistor') {
    return cell.variant === '20' ? 'resistor_20' : 'resistor_10';
  }
  if (cell.type === 'switch') return 'switch';
  if (cell.type === 'fuse') return 'fuse';
  return 'ammeter';
}

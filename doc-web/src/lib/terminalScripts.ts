export type TerminalScenarioId = 'tour' | 'clack' | 'minimal';

export interface AutoInputStep {
  /** Raw terminal keystrokes or ANSI escape sequence pushed into MoonBit CallbackTerminal */
  data: string;
  /** Delay in milliseconds before sending this step */
  delayMs: number;
  /** Whether to feed character-by-character like human typing */
  typewriter?: boolean;
  /** Delay per character when typewriter is true */
  charDelayMs?: number;
}

export interface TerminalScenario {
  id: TerminalScenarioId;
  label: string;
  command: string;
  caption: string;
  minimal: boolean;
  autoSteps?: AutoInputStep[];
}

/**
 * Scripted keystrokes fed into the REAL MoonBit `cmd/web_demo` wizard to showcase:
 * text input -> select -> Shift+Tab StepBack (with preserved value) -> re-submit ->
 * live core/async Spinner -> note summary card -> outro.
 */
export const TOUR_AUTO_STEPS: AutoInputStep[] = [
  { data: 'my-clack', delayMs: 650, typewriter: true, charDelayMs: 68 },
  { data: '\r', delayMs: 420 },
  { data: '\x1b[B', delayMs: 720 },
  // Shift+Tab triggers StepBack to the previous step with preserved state
  { data: '\x1b[Z', delayMs: 720 },
  { data: '-cli', delayMs: 560, typewriter: true, charDelayMs: 72 },
  { data: '\r', delayMs: 420 },
  { data: '\x1b[B', delayMs: 640 },
  { data: '\r', delayMs: 560 },
];

export const TERMINAL_SCENARIOS: TerminalScenario[] = [
  {
    id: 'tour',
    label: 'tour',
    command: 'clack wizard · StepBack + Spinner + Note',
    caption:
      'MoonBit 现场运行自动演示：输入、按 Shift+Tab 返回修改、加载动画与结果卡片（随时敲键盘接管）',
    minimal: false,
    autoSteps: TOUR_AUTO_STEPS,
  },
  {
    id: 'clack',
    label: 'clack',
    command: 'moon run cmd/demo --theme clack',
    caption:
      'Clack 默认风格（可直接操作）：输入包名、↑↓ 选目标、Shift+Tab 返回上一步、Ctrl+C 取消',
    minimal: false,
  },
  {
    id: 'minimal',
    label: 'minimal',
    command: 'moon run cmd/demo --theme minimal',
    caption:
      'Minimal 极简风格（可直接操作）：业务代码一行不改，直接切换成紧凑单行样式',
    minimal: true,
  },
];

export function getScenarioById(id: TerminalScenarioId): TerminalScenario {
  return TERMINAL_SCENARIOS.find((s) => s.id === id) ?? TERMINAL_SCENARIOS[0];
}

/** Detects whether the rendered wizard output has reached a terminal end state. */
export function isDemoFinishedChunk(chunk: string): boolean {
  return chunk.includes('Demo complete!') || chunk.includes('Operation cancelled');
}

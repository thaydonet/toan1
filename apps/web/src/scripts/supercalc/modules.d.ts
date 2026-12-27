declare module './engine' {
  export interface SolutionStep {
    title: string;
    explanation?: string;
    latex?: string;
  }
  export interface ComputeResult {
    value: string;
    latex?: string;
    detail?: string;
    fullHtml?: string;
    steps?: SolutionStep[];
    interpretedAs?: string;
    aiSource?: 'rule' | 'llm' | 'ocr';
    extractedText?: string;
    aiNote?: string;
    error?: boolean;
  }
  export function compute(raw: string): ComputeResult;
}

declare module './ui' {
  import type { ComputeResult } from './engine';
  export type ViewMode = 'answer-first' | 'steps-first';
  export interface ChatUIOptions {
    viewMode?: ViewMode;
    onFillInput?: (text: string) => void;
    onRetryWithAi?: (raw: string, msgEl: HTMLElement) => void;
  }
  export interface ChatUI {
    appendUserMsg: (text: string) => void;
    appendUserImageMsg: (previewUrl: string, caption?: string) => void;
    appendTyping: (label?: string) => HTMLElement;
    appendBotMsg: (query: string, result: ComputeResult) => HTMLElement;
    setViewMode: (mode: ViewMode) => void;
    getViewMode: () => ViewMode;
  }
  export function createChatUI(chatArea: HTMLElement, opts?: ChatUIOptions): ChatUI;
}

declare module './format' {
  import type { ComputeResult } from './engine';
  export function toVectorArray(val: unknown): number[] | null;
  export function formatResult(val: unknown, expr?: string, extraDetail?: string): ComputeResult;
  export function roundNice(n: number): number;
  export function floatToFrac(x: number, maxDen?: number): string | null;
  export function escHtml(s: string): string;
  export function suggestName(name: string): string | null;
  export function friendlyError(msg: string, raw: string): string;
}

declare module './slash-menu' {
  export interface SlashMenuController {
    onKeyDown: (e: KeyboardEvent) => boolean;
    close: () => void;
    refresh?: () => void;
  }
  export function setupSlashMenu(
    input: HTMLTextAreaElement,
    opts: { autoResize: () => void },
  ): SlashMenuController;
}

declare module 'nerdamer/nerdamer.core.js';
declare module 'nerdamer/Algebra.js';
declare module 'nerdamer/Calculus.js';

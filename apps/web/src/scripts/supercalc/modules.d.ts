declare module './engine' {
  export interface ComputeResult {
    value: string;
    latex?: string;
    detail?: string;
    fullHtml?: string;
    error?: boolean;
  }
  export function compute(raw: string): ComputeResult;
}

declare module './ui' {
  import type { ComputeResult } from './engine';
  export interface ChatUI {
    appendUserMsg: (text: string) => void;
    appendTyping: () => HTMLElement;
    appendBotMsg: (query: string, result: ComputeResult) => void;
  }
  export function createChatUI(chatArea: HTMLElement): ChatUI;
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

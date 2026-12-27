import { compute } from './engine';
import { loadCore, loadKatex } from './libs';
import { createChatUI } from './ui';
import type { ViewMode } from './types';
import { setupSlashMenu } from './slash-menu';
import { setupMathKeyboard } from './keyboard';
import {
  compressImageForOcr,
  hasPersonalAiKey,
  shouldTryAiFallback,
  translateMathWithAI,
} from './ai-translate';
import { getGeminiUserConfig, saveGeminiUserConfig } from '../../lib/exam/geminiService';

let initialized = false;

function scheduleInit() {
  if (initialized) return;
  if (!document.getElementById('chatArea') || !document.getElementById('mathInput')) return;

  initialized = true;
  // Thư viện được bundle cục bộ; nạp song song rồi mới khởi tạo giao diện.
  Promise.all([loadCore(), loadKatex()])
    .then(initCalc)
    .catch((e) => {
      initialized = false;
      console.error('Không tải được thư viện toán:', e);
    });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', scheduleInit);
} else {
  scheduleInit();
}
window.addEventListener('load', scheduleInit);

function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .trim();
}

const HISTORY_KEY = 'toan1_supercalc_history';
const VIEW_MODE_KEY = 'toan1_supercalc_view_mode';
const MAX_HISTORY = 50;

function loadViewMode(): ViewMode {
  try {
    return localStorage.getItem(VIEW_MODE_KEY) === 'steps-first' ? 'steps-first' : 'answer-first';
  } catch {
    return 'answer-first';
  }
}

function saveViewMode(mode: ViewMode) {
  try {
    localStorage.setItem(VIEW_MODE_KEY, mode);
  } catch {
    // Ignore storage quota errors
  }
}

function loadCommandHistory(): string[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === 'string' && item.trim() !== '');
  } catch {
    return [];
  }
}

function saveCommandHistory(history: string[]) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(-MAX_HISTORY)));
  } catch {
    // Ignore storage quota errors
  }
}

function isCaretOnFirstLine(el: HTMLTextAreaElement): boolean {
  const pos = el.selectionStart ?? 0;
  return !el.value.slice(0, pos).includes('\n');
}

function isCaretOnLastLine(el: HTMLTextAreaElement): boolean {
  const pos = el.selectionEnd ?? el.value.length;
  return !el.value.slice(pos).includes('\n');
}

function initCalc() {
  const shell = document.querySelector<HTMLElement>('.gm-shell');
  const chatArea = document.getElementById('chatArea');
  const welcomeHero = document.getElementById('welcomeHero');
  const input = document.getElementById('mathInput') as HTMLTextAreaElement | null;
  const sendBtn = document.getElementById('sendBtn');
  const clearBtn = document.getElementById('clearBtn');
  const newChatBtn = document.getElementById('newChatBtn');
  const sidebar = document.getElementById('gmSidebar');
  const sidebarBackdrop = document.getElementById('sidebarBackdrop');
  const sidebarToggleBtn = document.getElementById('sidebarToggleBtn');
  const mobileSidebarBtn = document.getElementById('mobileSidebarBtn');
  const sidebarCloseBtn = document.getElementById('sidebarCloseBtn');
  const sidebarSearch = document.getElementById('sidebarSearch') as HTMLInputElement | null;
  const slashTriggerBtn = document.getElementById('slashTriggerBtn');
  const viewModeSwitch = document.getElementById('viewModeSwitch');
  const mathKeyboardBtn = document.getElementById('mathKeyboardBtn') as HTMLButtonElement | null;
  const mathKeyboardPanel = document.getElementById('mathKeyboardPanel');
  const mathPreview = document.getElementById('mathPreview');
  const ocrUploadBtn = document.getElementById('ocrUploadBtn');
  const ocrFileInput = document.getElementById('ocrFileInput') as HTMLInputElement | null;
  const aiConfigBtn = document.getElementById('aiConfigBtn');
  const aiConfigDot = document.getElementById('aiConfigDot');
  const aiConfigModal = document.getElementById('aiConfigModal');
  const aiKeyInput = document.getElementById('aiKeyInput') as HTMLInputElement | null;
  const aiKeySaveBtn = document.getElementById('aiKeySaveBtn');
  const aiKeyClearBtn = document.getElementById('aiKeyClearBtn');
  const aiModalStatus = document.getElementById('aiModalStatus');

  if (!chatArea || !input || !sendBtn) return;

  const initialViewMode = loadViewMode();

  function fillInput(text: string) {
    if (!input) return;
    input.value = text;
    autoResize();
    input.focus();
    const end = input.value.length;
    input.setSelectionRange(end, end);
    keyboard?.updatePreview();
  }

  async function runAiTranslation(
    raw: string,
    typingEl: HTMLElement,
    fallbackError?: ReturnType<typeof compute>,
  ) {
    try {
      const tr = await translateMathWithAI({ text: raw });
      typingEl.remove();
      if (tr.supported && tr.command) {
        const solved = compute(tr.command);
        if (!solved.error) {
          chat.appendBotMsg(raw, {
            ...solved,
            interpretedAs: tr.command,
            aiSource: 'llm',
            extractedText: tr.extractedText || undefined,
            aiNote: tr.note || undefined,
          });
          chatArea!.scrollTop = chatArea!.scrollHeight;
          return;
        }
        chat.appendBotMsg(raw, {
          value: `⚠️ AI đề xuất lệnh "${tr.command}" nhưng bộ giải báo lỗi: ${solved.value}`,
          error: true,
        });
        fillInput(tr.command);
        chatArea!.scrollTop = chatArea!.scrollHeight;
        return;
      }
      chat.appendBotMsg(
        raw,
        fallbackError ?? {
          value: `⚠️ ${tr.note || 'AI chưa chuyển được đề bài này sang lệnh giải tự động.'}`,
          error: true,
        },
      );
      chatArea!.scrollTop = chatArea!.scrollHeight;
    } catch (err) {
      typingEl.remove();
      const msg = err instanceof Error ? err.message : String(err);
      chat.appendBotMsg(
        raw,
        fallbackError
          ? {
              value: `${fallbackError.value}\n(${msg})`,
              error: true,
            }
          : { value: `⚠️ ${msg}`, error: true },
      );
      chatArea!.scrollTop = chatArea!.scrollHeight;
    }
  }

  const chat = createChatUI(chatArea, {
    viewMode: initialViewMode,
    onFillInput: fillInput,
    onRetryWithAi: (rawText: string) => {
      const typingEl = chat.appendTyping('Đang phân tích đề bài bằng AI...');
      void runAiTranslation(rawText, typingEl);
    },
  });

  function syncAiDot() {
    if (aiConfigDot) {
      aiConfigDot.hidden = !hasPersonalAiKey();
    }
  }
  syncAiDot();

  function openAiModal() {
    if (!aiConfigModal || !aiKeyInput) return;
    aiKeyInput.value = getGeminiUserConfig().apiKey;
    if (aiModalStatus) {
      aiModalStatus.textContent = hasPersonalAiKey()
        ? 'Đang dùng Gemini API Key cá nhân (lưu cục bộ trên trình duyệt).'
        : 'Chưa nhập key cá nhân — sẽ dùng máy chủ TOAN1 nếu đã cấu hình.';
    }
    aiConfigModal.hidden = false;
    aiKeyInput.focus();
  }

  function closeAiModal() {
    if (aiConfigModal) aiConfigModal.hidden = true;
  }

  aiConfigBtn?.addEventListener('click', openAiModal);
  aiConfigModal?.querySelectorAll('[data-ai-close]').forEach((el) => {
    el.addEventListener('click', closeAiModal);
  });
  aiKeySaveBtn?.addEventListener('click', () => {
    const key = aiKeyInput?.value.trim() ?? '';
    const cfg = getGeminiUserConfig();
    saveGeminiUserConfig({ apiKey: key, model: cfg.model });
    syncAiDot();
    if (aiModalStatus) {
      aiModalStatus.textContent = key ? '✅ Đã lưu Gemini API Key cá nhân.' : 'Đã xóa key cá nhân.';
    }
    setTimeout(closeAiModal, 500);
  });
  aiKeyClearBtn?.addEventListener('click', () => {
    const cfg = getGeminiUserConfig();
    saveGeminiUserConfig({ apiKey: '', model: cfg.model });
    if (aiKeyInput) aiKeyInput.value = '';
    syncAiDot();
    if (aiModalStatus) aiModalStatus.textContent = 'Đã xóa Gemini API Key cá nhân.';
  });

  function syncViewModeButtons(mode: ViewMode) {
    viewModeSwitch?.querySelectorAll<HTMLButtonElement>('[data-view-mode]').forEach((btn) => {
      const active = btn.dataset.viewMode === mode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  syncViewModeButtons(initialViewMode);
  viewModeSwitch?.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-view-mode]');
    if (!btn) return;
    const mode: ViewMode = btn.dataset.viewMode === 'steps-first' ? 'steps-first' : 'answer-first';
    saveViewMode(mode);
    syncViewModeButtons(mode);
    chat.setViewMode(mode);
  });
  const commandHistory = loadCommandHistory();
  let historyIndex = -1;
  let draftInput = '';

  function autoResize() {
    if (!input) return;
    input.style.height = 'auto';
    input.style.height = `${Math.min(input.scrollHeight, 140)}px`;
  }

  input.addEventListener('input', () => {
    historyIndex = -1;
    autoResize();
  });

  const slash = setupSlashMenu(input, { autoResize });
  const keyboard =
    mathKeyboardPanel && mathKeyboardBtn && mathPreview
      ? setupMathKeyboard({
          container: mathKeyboardPanel,
          input,
          toggleBtn: mathKeyboardBtn,
          previewEl: mathPreview,
          autoResize,
          onSubmit: () => handleSend(),
        })
      : null;

  async function handleOcrImage(file: Blob) {
    if (!chatArea) return;
    if (welcomeHero) welcomeHero.hidden = true;
    try {
      const compressed = await compressImageForOcr(file);
      chat.appendUserImageMsg(compressed.previewUrl, 'Ảnh đề toán');
      const typingEl = chat.appendTyping('Đang đọc đề từ ảnh...');
      try {
        const tr = await translateMathWithAI({
          image: { mimeType: compressed.mimeType, data: compressed.data },
        });
        typingEl.remove();
        if (tr.supported && tr.command) {
          const solved = compute(tr.command);
          if (!solved.error) {
            chat.appendBotMsg(tr.extractedText || tr.command, {
              ...solved,
              interpretedAs: tr.command,
              aiSource: 'ocr',
              extractedText: tr.extractedText || undefined,
              aiNote: tr.note || undefined,
            });
            chatArea.scrollTop = chatArea.scrollHeight;
            return;
          }
          fillInput(tr.command);
          chat.appendBotMsg(tr.extractedText || tr.command, {
            value: `⚠️ Đã đọc được lệnh "${tr.command}" nhưng chưa giải tự động được: ${solved.value}. Hãy chỉnh lại ở ô nhập bên dưới.`,
            error: true,
          });
          chatArea.scrollTop = chatArea.scrollHeight;
          return;
        }
        if (tr.extractedText) {
          fillInput(tr.extractedText);
        }
        chat.appendBotMsg(tr.extractedText || 'Ảnh đề toán', {
          value: `⚠️ ${tr.note || 'Chưa chuyển được bài toán trong ảnh thành lệnh giải tự động.'}${tr.extractedText ? `\nĐề đọc được: "${tr.extractedText}"` : ''}`,
          error: true,
        });
        chatArea.scrollTop = chatArea.scrollHeight;
      } catch (err) {
        typingEl.remove();
        const msg = err instanceof Error ? err.message : String(err);
        chat.appendBotMsg('Ảnh đề toán', { value: `⚠️ ${msg}`, error: true });
        chatArea.scrollTop = chatArea.scrollHeight;
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      chat.appendBotMsg('Ảnh đề toán', { value: `⚠️ ${msg}`, error: true });
      chatArea.scrollTop = chatArea.scrollHeight;
    }
  }

  ocrUploadBtn?.addEventListener('click', () => {
    ocrFileInput?.click();
  });
  ocrFileInput?.addEventListener('change', () => {
    const file = ocrFileInput.files?.[0];
    ocrFileInput.value = '';
    if (file) {
      void handleOcrImage(file);
    }
  });
  input.addEventListener('paste', (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of Array.from(items)) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          void handleOcrImage(file);
          return;
        }
      }
    }
  });

  function closeMobileDrawer() {
    sidebar?.classList.remove('is-mobile-open');
    sidebarBackdrop?.classList.remove('is-open');
  }

  function resetConversation() {
    if (!chatArea || !input) return;
    chatArea.querySelectorAll('.sc-msg, .sc-divider').forEach((el) => el.remove());
    if (welcomeHero) welcomeHero.hidden = false;
    input.value = '';
    input.style.height = 'auto';
    slash.close();
    closeMobileDrawer();
    input.focus();
  }

  function insertIntoInput(text: string, focus = true) {
    if (!input) return;
    const start = input.selectionStart ?? input.value.length;
    const end = input.selectionEnd ?? input.value.length;
    const before = input.value.slice(0, start);
    const after = input.value.slice(end);
    input.value = `${before}${text}${after}`;
    const caret = start + text.length;
    input.setSelectionRange(caret, caret);
    autoResize();
    if (focus) input.focus();
  }

  function handleSend() {
    if (!input || !chatArea) return;
    const raw = input.value.trim();
    if (!raw) return;

    if (welcomeHero) welcomeHero.hidden = true;
    if (commandHistory[commandHistory.length - 1] !== raw) {
      commandHistory.push(raw);
      if (commandHistory.length > MAX_HISTORY) {
        commandHistory.shift();
      }
      saveCommandHistory(commandHistory);
    }
    historyIndex = -1;
    draftInput = '';
    chat.appendUserMsg(raw);
    input.value = '';
    input.style.height = 'auto';
    slash.close();
    keyboard?.updatePreview();
    input.focus();

    const typingEl = chat.appendTyping();

    setTimeout(() => {
      const result = compute(raw);
      if (result.error && shouldTryAiFallback(raw, result)) {
        const lbl = typingEl.querySelector('.sc-typing');
        if (lbl) {
          const span = document.createElement('span');
          span.className = 'sc-typing-label';
          span.textContent = 'Đang phân tích đề bài bằng AI...';
          lbl.appendChild(span);
        }
        void runAiTranslation(raw, typingEl, result);
        return;
      }
      typingEl.remove();
      chat.appendBotMsg(raw, result);
      chatArea.scrollTop = chatArea.scrollHeight;
    }, 180);
  }

  input.addEventListener('keydown', (e) => {
    if (slash.onKeyDown(e)) return;

    if (e.key === 'ArrowUp' && commandHistory.length > 0) {
      if (historyIndex !== -1 || isCaretOnFirstLine(input)) {
        e.preventDefault();
        if (historyIndex === -1) {
          draftInput = input.value;
        }
        if (historyIndex < commandHistory.length - 1) {
          historyIndex += 1;
        }
        input.value = commandHistory[commandHistory.length - 1 - historyIndex] ?? '';
        autoResize();
        const end = input.value.length;
        input.setSelectionRange(end, end);
      }
      return;
    }

    if (e.key === 'ArrowDown' && historyIndex !== -1) {
      if (isCaretOnLastLine(input)) {
        e.preventDefault();
        historyIndex -= 1;
        if (historyIndex === -1) {
          input.value = draftInput;
        } else {
          input.value = commandHistory[commandHistory.length - 1 - historyIndex] ?? '';
        }
        autoResize();
        const end = input.value.length;
        input.setSelectionRange(end, end);
      }
      return;
    }

    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  });

  sendBtn.addEventListener('click', handleSend);
  clearBtn?.addEventListener('click', resetConversation);
  newChatBtn?.addEventListener('click', resetConversation);

  sidebarToggleBtn?.addEventListener('click', () => {
    shell?.classList.toggle('is-collapsed');
  });

  mobileSidebarBtn?.addEventListener('click', () => {
    sidebar?.classList.add('is-mobile-open');
    sidebarBackdrop?.classList.add('is-open');
  });

  sidebarCloseBtn?.addEventListener('click', closeMobileDrawer);
  sidebarBackdrop?.addEventListener('click', closeMobileDrawer);

  // Welcome chips: run immediately for instant Gemini-style response
  chatArea.addEventListener('click', (e) => {
    const chip = (e.target as HTMLElement).closest<HTMLElement>('.sc-chip');
    if (chip?.dataset.expr) {
      input.value = chip.dataset.expr;
      autoResize();
      handleSend();
    }
  });

  // Left sidebar command click / double-click / quick run
  sidebar?.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    const runBtn = target.closest<HTMLElement>('.gm-cmd-run');
    if (runBtn?.dataset.cmd) {
      e.stopPropagation();
      input.value = runBtn.dataset.cmd;
      autoResize();
      closeMobileDrawer();
      handleSend();
      return;
    }

    const cmdBtn = target.closest<HTMLElement>('.gm-cmd-btn');
    if (cmdBtn?.dataset.cmd) {
      input.value = cmdBtn.dataset.cmd;
      autoResize();
      closeMobileDrawer();
      input.focus();
    }
  });

  sidebar?.addEventListener('dblclick', (e) => {
    const cmdBtn = (e.target as HTMLElement).closest<HTMLElement>('.gm-cmd-btn');
    if (cmdBtn?.dataset.cmd) {
      input.value = cmdBtn.dataset.cmd;
      autoResize();
      closeMobileDrawer();
      handleSend();
    }
  });

  // Live filter in left sidebar
  sidebarSearch?.addEventListener('input', () => {
    const query = normalizeText(sidebarSearch.value);
    const groups = sidebar?.querySelectorAll<HTMLDetailsElement>('.gm-cmd-group') ?? [];
    groups.forEach((group) => {
      const items = group.querySelectorAll<HTMLElement>('.gm-cmd-row');
      let visibleCount = 0;
      items.forEach((row) => {
        const hay = normalizeText(row.dataset.search ?? row.textContent ?? '');
        const match = !query || hay.includes(query);
        row.hidden = !match;
        if (match) visibleCount += 1;
      });
      group.hidden = visibleCount === 0;
      if (query && visibleCount > 0) {
        group.open = true;
      }
    });
  });

  // Prompt box slash trigger & quick math template buttons
  slashTriggerBtn?.addEventListener('click', () => {
    if (!input.value.endsWith('/')) {
      const prefix = input.value && !input.value.endsWith('\n') ? '\n/' : '/';
      insertIntoInput(prefix);
    } else {
      input.focus();
    }
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });

  document.querySelectorAll<HTMLElement>('[data-insert]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const snippet = btn.dataset.insert;
      if (!snippet) return;
      insertIntoInput(snippet);
    });
  });
}

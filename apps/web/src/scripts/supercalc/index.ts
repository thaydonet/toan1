import { compute } from './engine';
import { loadCore, loadKatex } from './libs';
import { createChatUI } from './ui';
import { setupSlashMenu } from './slash-menu';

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
const MAX_HISTORY = 50;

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

  if (!chatArea || !input || !sendBtn) return;

  const chat = createChatUI(chatArea);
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
    input.focus();

    const typingEl = chat.appendTyping();

    setTimeout(() => {
      typingEl.remove();
      const result = compute(raw);
      chat.appendBotMsg(raw, result);
      chatArea.scrollTop = chatArea.scrollHeight;
    }, 240);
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

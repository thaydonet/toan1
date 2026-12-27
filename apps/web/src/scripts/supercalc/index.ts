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
import { apiRequest } from '../../lib/api-client';
import { AUTH_UPDATED_EVENT, getStoredUser } from '../../lib/auth';
import { createHistoryManager } from './history';
import { buildShareUrl, classifyMathTopic } from './platform-links';

let initialized = false;
let libsReadyPromise: Promise<void> | null = null;
let libsLoaded = false;

function ensureLibsReady(): Promise<void> {
  if (!libsReadyPromise) {
    libsReadyPromise = Promise.all([loadCore(), loadKatex()])
      .then(() => {
        libsLoaded = true;
      })
      .catch((err) => {
        libsReadyPromise = null;
        throw err;
      });
  }
  return libsReadyPromise;
}

function scheduleIdlePrefetch() {
  const ric = (
    window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => void;
    }
  ).requestIdleCallback;
  const run = () => {
    void ensureLibsReady().catch((e) => {
      console.error('Không tải trước được thư viện toán:', e);
    });
  };
  if (typeof ric === 'function') {
    ric(run, { timeout: 1200 });
  } else {
    setTimeout(run, 150);
  }
}

function scheduleInit() {
  if (initialized) return;
  if (!document.getElementById('chatArea') || !document.getElementById('mathInput')) return;

  initialized = true;
  // Khởi tạo giao diện ngay lập tức (0ms) để tối ưu INP/TBT; nạp thư viện toán ở nền.
  initCalc();
  scheduleIdlePrefetch();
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
    const saved = localStorage.getItem(VIEW_MODE_KEY);
    if (saved === 'steps-first' || saved === 'hints-only') return saved;
    return 'answer-first';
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
  const sidebarTabCommands = document.getElementById('sidebarTabCommands');
  const sidebarTabHistory = document.getElementById('sidebarTabHistory');
  const sidebarSearchWrap = document.getElementById('sidebarSearchWrap');
  const sidebarCommandsPane = document.getElementById('sidebarCommandsPane');
  const sidebarHistoryPane = document.getElementById('sidebarHistoryPane');
  const histFilterAll = document.getElementById('histFilterAll');
  const histFilterFav = document.getElementById('histFilterFav');
  const historySyncStatus = document.getElementById('historySyncStatus');
  const historyList = document.getElementById('historyList');
  const assignClassModal = document.getElementById('assignClassModal');
  const assignClassInput = document.getElementById('assignClassInput') as HTMLInputElement | null;
  const assignTitleInput = document.getElementById('assignTitleInput') as HTMLInputElement | null;
  const assignDueInput = document.getElementById('assignDueInput') as HTMLInputElement | null;
  const assignDescInput = document.getElementById('assignDescInput') as HTMLTextAreaElement | null;
  const assignSubmitBtn = document.getElementById('assignSubmitBtn') as HTMLButtonElement | null;
  const assignModalStatus = document.getElementById('assignModalStatus');

  if (!chatArea || !input || !sendBtn) return;

  const historyManager = createHistoryManager();
  let historyFavOnly = false;
  let pendingAssignUrl = '';

  function canCurrentUserAssign(): boolean {
    const user = getStoredUser();
    return Boolean(user && (user.role === 'teacher' || user.role === 'admin'));
  }

  function renderHistoryPanel() {
    if (!historyList) return;
    if (historySyncStatus) {
      historySyncStatus.textContent = historyManager.isSyncedUser()
        ? 'Đã đồng bộ với tài khoản TOAN1'
        : 'Đang lưu cục bộ trên thiết bị (đăng nhập để đồng bộ)';
    }
    const items = historyManager.list(historyFavOnly);
    historyList.innerHTML = '';
    if (items.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'gm-history-empty';
      empty.textContent = historyFavOnly
        ? 'Chưa có bài toán yêu thích nào.'
        : 'Chưa có lịch sử giải toán.';
      historyList.appendChild(empty);
      return;
    }

    items.forEach((it) => {
      const row = document.createElement('div');
      row.className = 'gm-history-item';

      const mainBtn = document.createElement('button');
      mainBtn.type = 'button';
      mainBtn.className = 'gm-history-main';
      const qEl = document.createElement('div');
      qEl.className = 'gm-history-q';
      qEl.textContent = it.query;
      const aEl = document.createElement('div');
      aEl.className = 'gm-history-a';
      aEl.textContent = it.resultValue;
      mainBtn.append(qEl, aEl);
      mainBtn.addEventListener('click', () => {
        if (!input) return;
        input.value = it.query;
        autoResize();
        closeMobileDrawer();
        handleSend();
      });

      const favBtn = document.createElement('button');
      favBtn.type = 'button';
      favBtn.className = `gm-history-icon${it.isFavorite ? ' is-fav' : ''}`;
      favBtn.textContent = it.isFavorite ? '★' : '☆';
      favBtn.title = it.isFavorite ? 'Bỏ yêu thích' : 'Đánh dấu yêu thích';
      favBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        void historyManager.toggleFavorite(it.id).then((isFav) => {
          chat.syncFavoriteButton(it.id, isFav);
          renderHistoryPanel();
        });
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'gm-history-icon';
      delBtn.textContent = '🗑';
      delBtn.title = 'Xóa khỏi lịch sử';
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        void historyManager.remove(it.id).then(renderHistoryPanel);
      });

      row.append(mainBtn, favBtn, delBtn);
      historyList.appendChild(row);
    });
  }

  function recordAndAppendBot(raw: string, result: ReturnType<typeof compute>) {
    let historyId: string | undefined;
    if (!result.error) {
      const meta = classifyMathTopic(raw, result);
      const saved = historyManager.recordSolve({
        query: raw,
        interpretedAs: result.interpretedAs,
        resultValue: result.value,
        resultLatex: result.latex,
        topic: meta.topic,
      });
      historyId = saved.id;
      renderHistoryPanel();
      chat.appendBotMsg(raw, result, historyId);
      if (saved.isFavorite) {
        chat.syncFavoriteButton(saved.id, true);
      }
    } else {
      chat.appendBotMsg(raw, result);
    }
    chatArea!.scrollTop = chatArea!.scrollHeight;
  }

  function openAssignModal(query: string, result: ReturnType<typeof compute>) {
    if (!assignClassModal) return;
    pendingAssignUrl = buildShareUrl(query, {
      origin: window.location.origin,
      stepsFirst: chat.getViewMode() === 'steps-first',
    });
    if (assignTitleInput) assignTitleInput.value = `Luyện giải: ${query.trim()}`.slice(0, 120);
    if (assignDescInput) {
      assignDescInput.value = `Bài toán: ${query.trim()}\nMở lời giải tham khảo: ${pendingAssignUrl}${result.value ? `\n(Gợi ý đáp số: ${result.value})` : ''}`;
    }
    if (assignModalStatus) assignModalStatus.textContent = '';
    assignClassModal.hidden = false;
    assignClassInput?.focus();
  }

  function closeAssignModal() {
    if (assignClassModal) assignClassModal.hidden = true;
  }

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
          recordAndAppendBot(raw, {
            ...solved,
            interpretedAs: tr.command,
            aiSource: 'llm',
            extractedText: tr.extractedText || undefined,
            aiNote: tr.note || undefined,
          });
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
    canAssignClass: canCurrentUserAssign(),
    onFillInput: fillInput,
    onRetryWithAi: (rawText: string) => {
      const typingEl = chat.appendTyping('Đang phân tích đề bài bằng AI...');
      void runAiTranslation(rawText, typingEl);
    },
    onToggleFavorite: (
      rawText: string,
      res: ReturnType<typeof compute>,
      _btn: HTMLButtonElement,
      historyId?: string,
    ) => {
      let id = historyId;
      if (!id) {
        const meta = classifyMathTopic(rawText, res);
        id = historyManager.recordSolve({
          query: rawText,
          interpretedAs: res.interpretedAs,
          resultValue: res.value,
          resultLatex: res.latex,
          topic: meta.topic,
        }).id;
      }
      void historyManager.toggleFavorite(id).then((isFav) => {
        chat.syncFavoriteButton(id!, isFav);
        renderHistoryPanel();
      });
    },
    onAssignClass: openAssignModal,
  });

  // Đồng bộ lịch sử khi mở trang hoặc khi trạng thái đăng nhập thay đổi
  renderHistoryPanel();
  if (historyManager.isSyncedUser()) {
    void historyManager.syncWithServer().then(renderHistoryPanel);
  }
  window.addEventListener(AUTH_UPDATED_EVENT, () => {
    chat.setCanAssignClass(canCurrentUserAssign());
    renderHistoryPanel();
    if (historyManager.isSyncedUser()) {
      void historyManager.syncWithServer().then(renderHistoryPanel);
    }
  });

  function switchSidebarTab(tab: 'commands' | 'history') {
    const isHist = tab === 'history';
    sidebarTabCommands?.classList.toggle('is-active', !isHist);
    sidebarTabCommands?.setAttribute('aria-selected', !isHist ? 'true' : 'false');
    sidebarTabHistory?.classList.toggle('is-active', isHist);
    sidebarTabHistory?.setAttribute('aria-selected', isHist ? 'true' : 'false');
    if (sidebarSearchWrap) sidebarSearchWrap.hidden = isHist;
    if (sidebarCommandsPane) sidebarCommandsPane.hidden = isHist;
    if (sidebarHistoryPane) sidebarHistoryPane.hidden = !isHist;
    if (isHist) renderHistoryPanel();
  }

  sidebarTabCommands?.addEventListener('click', () => switchSidebarTab('commands'));
  sidebarTabHistory?.addEventListener('click', () => switchSidebarTab('history'));
  histFilterAll?.addEventListener('click', () => {
    historyFavOnly = false;
    histFilterAll.classList.add('is-active');
    histFilterFav?.classList.remove('is-active');
    renderHistoryPanel();
  });
  histFilterFav?.addEventListener('click', () => {
    historyFavOnly = true;
    histFilterFav.classList.add('is-active');
    histFilterAll?.classList.remove('is-active');
    renderHistoryPanel();
  });

  assignClassModal?.querySelectorAll('[data-assign-close]').forEach((el) => {
    el.addEventListener('click', closeAssignModal);
  });
  assignSubmitBtn?.addEventListener('click', async () => {
    const targetClass = assignClassInput?.value.trim() ?? '';
    const title = assignTitleInput?.value.trim() ?? '';
    const description = assignDescInput?.value.trim() ?? '';
    const rawDue = assignDueInput?.value.trim() ?? '';
    if (!targetClass || !title) {
      if (assignModalStatus) assignModalStatus.textContent = 'Vui lòng nhập Tên lớp và Tiêu đề.';
      return;
    }
    assignSubmitBtn.disabled = true;
    if (assignModalStatus) assignModalStatus.textContent = 'Đang gửi bài tập...';
    try {
      await apiRequest('/api/v1/admin/assignments', {
        method: 'POST',
        body: {
          assignmentType: 'homework',
          title,
          description,
          targetClass,
          lessonUrl: pendingAssignUrl,
          dueAt: rawDue ? new Date(rawDue).toISOString() : undefined,
        },
      });
      if (assignModalStatus) assignModalStatus.textContent = '✅ Đã giao bài cho lớp thành công!';
      setTimeout(closeAssignModal, 700);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (assignModalStatus) assignModalStatus.textContent = `⚠️ ${msg}`;
    } finally {
      assignSubmitBtn.disabled = false;
    }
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
    const rawMode = btn.dataset.viewMode;
    const mode: ViewMode =
      rawMode === 'steps-first' || rawMode === 'hints-only' ? rawMode : 'answer-first';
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
        await ensureLibsReady();
        const tr = await translateMathWithAI({
          image: { mimeType: compressed.mimeType, data: compressed.data },
        });
        typingEl.remove();
        if (tr.supported && tr.command) {
          const solved = compute(tr.command);
          if (!solved.error) {
            recordAndAppendBot(tr.extractedText || tr.command, {
              ...solved,
              interpretedAs: tr.command,
              aiSource: 'ocr',
              extractedText: tr.extractedText || undefined,
              aiNote: tr.note || undefined,
            });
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

    const typingEl = chat.appendTyping(libsLoaded ? '' : 'Đang nạp bộ giải toán...');

    void (async () => {
      try {
        await ensureLibsReady();
        const result = compute(raw);
        if (result.error && shouldTryAiFallback(raw, result)) {
          const lbl = typingEl.querySelector('.sc-typing');
          if (lbl) {
            let span = lbl.querySelector<HTMLElement>('.sc-typing-label');
            if (!span) {
              span = document.createElement('span');
              span.className = 'sc-typing-label';
              lbl.appendChild(span);
            }
            span.textContent = 'Đang phân tích đề bài bằng AI...';
          }
          void runAiTranslation(raw, typingEl, result);
          return;
        }
        typingEl.remove();
        recordAndAppendBot(raw, result);
      } catch (err) {
        typingEl.remove();
        const msg = err instanceof Error ? err.message : String(err);
        chat.appendBotMsg(raw, {
          value: `⚠️ Không tải được bộ giải toán: ${msg}`,
          error: true,
        });
        chatArea.scrollTop = chatArea.scrollHeight;
      }
    })();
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

  // Đọc link chia sẻ /giai-toan/?q=... (&mode=steps) khi mở trang
  try {
    const sp = new URLSearchParams(window.location.search);
    const sharedMode = sp.get('mode');
    if (sharedMode === 'steps') {
      saveViewMode('steps-first');
      syncViewModeButtons('steps-first');
      chat.setViewMode('steps-first');
    } else if (sharedMode === 'hints') {
      saveViewMode('hints-only');
      syncViewModeButtons('hints-only');
      chat.setViewMode('hints-only');
    }
    const sharedQ = sp.get('q')?.trim();
    if (sharedQ && sharedQ.length <= 500) {
      input.value = sharedQ;
      autoResize();
      handleSend();
    }
  } catch {
    // Bỏ qua nếu URL không hợp lệ
  }
}

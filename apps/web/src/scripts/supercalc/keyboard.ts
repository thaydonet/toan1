import { normalizeUnicodeMath } from './nlp';

interface MathKeyDef {
  label: string;
  insert?: string;
  caretOffset?: number;
  action?: 'backspace' | 'clear' | 'left' | 'right' | 'enter';
  kind?: 'num' | 'op' | 'fn' | 'action' | 'primary';
  title?: string;
}

interface MathKeyTab {
  id: string;
  label: string;
  keys: MathKeyDef[];
}

const MATH_KEY_TABS: MathKeyTab[] = [
  {
    id: 'basic',
    label: 'Cơ bản',
    keys: [
      { label: '7', insert: '7', kind: 'num' },
      { label: '8', insert: '8', kind: 'num' },
      { label: '9', insert: '9', kind: 'num' },
      { label: '÷', insert: '/', kind: 'op', title: 'Chia' },
      { label: '⌫', action: 'backspace', kind: 'action', title: 'Xóa 1 ký tự' },
      { label: '4', insert: '4', kind: 'num' },
      { label: '5', insert: '5', kind: 'num' },
      { label: '6', insert: '6', kind: 'num' },
      { label: '×', insert: '*', kind: 'op', title: 'Nhân' },
      { label: 'C', action: 'clear', kind: 'action', title: 'Xóa toàn bộ' },
      { label: '1', insert: '1', kind: 'num' },
      { label: '2', insert: '2', kind: 'num' },
      { label: '3', insert: '3', kind: 'num' },
      { label: '−', insert: '-', kind: 'op', title: 'Trừ' },
      { label: '(', insert: '(', kind: 'op' },
      { label: '0', insert: '0', kind: 'num' },
      { label: '.', insert: '.', kind: 'num' },
      { label: '=', insert: '=', kind: 'op' },
      { label: '+', insert: '+', kind: 'op', title: 'Cộng' },
      { label: ')', insert: ')', kind: 'op' },
      { label: 'x²', insert: '^2', kind: 'fn', title: 'Bình phương' },
      { label: 'xⁿ', insert: '^', kind: 'fn', title: 'Lũy thừa' },
      { label: '√', insert: 'sqrt()', caretOffset: -1, kind: 'fn', title: 'Căn bậc hai' },
      { label: 'π', insert: 'pi', kind: 'fn', title: 'Số Pi' },
      { label: '←', action: 'left', kind: 'action', title: 'Dịch con trỏ sang trái' },
      { label: '→', action: 'right', kind: 'action', title: 'Dịch con trỏ sang phải' },
      { label: 'Giải', action: 'enter', kind: 'primary', title: 'Gửi bài toán' },
    ],
  },
  {
    id: 'algebra',
    label: 'Đại số & BPT',
    keys: [
      { label: 'x', insert: 'x', kind: 'num' },
      { label: 'y', insert: 'y', kind: 'num' },
      { label: 'z', insert: 'z', kind: 'num' },
      { label: 'a/b', insert: '()/()', caretOffset: -4, kind: 'fn', title: 'Phân số' },
      { label: '⌫', action: 'backspace', kind: 'action', title: 'Xóa 1 ký tự' },
      { label: '|x|', insert: 'abs()', caretOffset: -1, kind: 'fn', title: 'Giá trị tuyệt đối' },
      { label: '≤', insert: '<=', kind: 'op', title: 'Nhỏ hơn hoặc bằng' },
      { label: '≥', insert: '>=', kind: 'op', title: 'Lớn hơn hoặc bằng' },
      { label: '<', insert: '<', kind: 'op' },
      { label: '>', insert: '>', kind: 'op' },
      {
        label: 'solve()',
        insert: 'solve( = 0, x)',
        caretOffset: -8,
        kind: 'fn',
        title: 'Giải phương trình / BPT',
      },
      {
        label: 'hệ PT',
        insert: 'hệ x+y=5, x-y=1',
        kind: 'fn',
        title: 'Mẫu hệ phương trình 2 ẩn',
      },
      { label: 'khai triển', insert: 'khai triển ', kind: 'fn' },
      { label: 'phân tích', insert: 'phân tích ', kind: 'fn' },
      { label: 'rút gọn', insert: 'rút gọn ', kind: 'fn' },
      { label: '←', action: 'left', kind: 'action', title: 'Trái' },
      { label: '→', action: 'right', kind: 'action', title: 'Phải' },
      { label: 'C', action: 'clear', kind: 'action', title: 'Xóa hết' },
      { label: 'Giải', action: 'enter', kind: 'primary', title: 'Gửi bài toán' },
    ],
  },
  {
    id: 'calculus',
    label: 'Giải tích & Hình học',
    keys: [
      { label: 'sin()', insert: 'sin()', caretOffset: -1, kind: 'fn' },
      { label: 'cos()', insert: 'cos()', caretOffset: -1, kind: 'fn' },
      { label: 'tan()', insert: 'tan()', caretOffset: -1, kind: 'fn' },
      { label: 'ln()', insert: 'ln()', caretOffset: -1, kind: 'fn' },
      { label: '⌫', action: 'backspace', kind: 'action', title: 'Xóa 1 ký tự' },
      { label: 'log₁₀()', insert: 'log10()', caretOffset: -1, kind: 'fn' },
      { label: 'e^', insert: 'e^', kind: 'fn' },
      { label: 'd/dx', insert: 'đạo hàm ', kind: 'fn', title: 'Đạo hàm' },
      { label: '∫', insert: 'nguyên hàm ', kind: 'fn', title: 'Nguyên hàm' },
      {
        label: '∫ₐᵇ',
        insert: 'integrate(, x, 0, 1)',
        caretOffset: -10,
        kind: 'fn',
        title: 'Tích phân xác định',
      },
      {
        label: 'lim',
        insert: 'lim  khi x->0',
        caretOffset: -9,
        kind: 'fn',
        title: 'Giới hạn hàm số',
      },
      { label: '∞', insert: 'Infinity', kind: 'op', title: 'Vô cực' },
      { label: '°', insert: '°', kind: 'op', title: 'Độ' },
      { label: 'vecto', insert: 'vecto A(1,2), B(3,4)', kind: 'fn' },
      { label: 'tọa độ', insert: 'A(1,2)', kind: 'fn' },
      { label: '←', action: 'left', kind: 'action', title: 'Trái' },
      { label: '→', action: 'right', kind: 'action', title: 'Phải' },
      { label: 'C', action: 'clear', kind: 'action', title: 'Xóa hết' },
      { label: 'Giải', action: 'enter', kind: 'primary', title: 'Gửi bài toán' },
    ],
  },
];

const PREVIEW_TRIGGER_RE =
  /[+\-*/^=<>]|sqrt|cbrt|abs|sin|cos|tan|log|ln|exp|pi|Infinity|solve|integrate|lim|derivative|<=|>=|×|÷|²|³/i;

function buildPreviewTex(raw: string): string | null {
  const s = normalizeUnicodeMath(raw.trim());
  if (!s || s.length > 160 || !PREVIEW_TRIGGER_RE.test(s)) return null;

  // Nếu là lệnh solve(eq, x) -> xem trước phần eq
  const solveM = /^solve\(\s*(.+?)(?:\s*,\s*[a-zA-Z]+)?\s*\)$/i.exec(s);
  if (solveM?.[1]) {
    const inner = solveM[1];
    const parts = inner.split(/(<=|>=|<|>|=)/);
    if (parts.length === 3 && parts[0] && parts[1] && parts[2]) {
      try {
        const lTex = math.parse(parts[0].trim()).toTex({ parenthesis: 'auto' });
        const rTex = math.parse(parts[2].trim()).toTex({ parenthesis: 'auto' });
        const opMap: Record<string, string> = {
          '<=': '\\le',
          '>=': '\\ge',
          '<': '<',
          '>': '>',
          '=': '=',
        };
        return `${lTex} ${opMap[parts[1]] ?? parts[1]} ${rTex}`;
      } catch {
        return null;
      }
    }
  }

  // Nếu là khai triển / rút gọn / phân tích / đạo hàm / nguyên hàm
  const prefixM =
    /^(?:khai\s*triển|rút\s*gọn|phân\s*tích(?:\s+thành\s+nhân\s*tử)?|đạo\s*hàm|nguyên\s*hàm)\s+(.+)$/i.exec(
      s,
    );
  const exprToParse = prefixM?.[1]?.trim() ?? s;

  // Bỏ qua câu chữ dài có nhiều từ tiếng Việt
  if (/[àáạảãâăèéẹẻẽêìíịỉĩòóọỏõôơùúụủũưỳýỵỷỹđ]/i.test(exprToParse)) return null;

  try {
    const opM = /^([^<>=]+?)(<=|>=|<|>|=)([^<>=]+)$/.exec(exprToParse);
    if (opM && opM[1] && opM[2] && opM[3]) {
      const lTex = math.parse(opM[1].trim()).toTex({ parenthesis: 'auto' });
      const rTex = math.parse(opM[3].trim()).toTex({ parenthesis: 'auto' });
      const opMap: Record<string, string> = {
        '<=': '\\le',
        '>=': '\\ge',
        '<': '<',
        '>': '>',
        '=': '=',
      };
      return `${lTex} ${opMap[opM[2]] ?? opM[2]} ${rTex}`;
    }
    return math.parse(exprToParse).toTex({ parenthesis: 'auto' });
  } catch {
    return null;
  }
}

export interface MathKeyboardController {
  open: () => void;
  close: () => void;
  toggle: () => void;
  isOpen: () => boolean;
  updatePreview: () => void;
}

export function setupMathKeyboard(opts: {
  container: HTMLElement;
  input: HTMLTextAreaElement;
  toggleBtn: HTMLButtonElement;
  previewEl: HTMLElement;
  autoResize: () => void;
  onSubmit: () => void;
}): MathKeyboardController {
  const { container, input, toggleBtn, previewEl, autoResize, onSubmit } = opts;
  let activeTabId = MATH_KEY_TABS[0]?.id ?? 'basic';
  let previewTimer: ReturnType<typeof setTimeout> | null = null;

  function updatePreview() {
    if (previewTimer) clearTimeout(previewTimer);
    previewTimer = setTimeout(() => {
      const katexApi = window.katex as
        | { render?: (tex: string, el: HTMLElement, opts?: Record<string, unknown>) => void }
        | undefined;
      if (!katexApi?.render) {
        previewEl.hidden = true;
        return;
      }
      const tex = buildPreviewTex(input.value);
      if (!tex) {
        previewEl.hidden = true;
        previewEl.textContent = '';
        return;
      }
      try {
        katexApi.render(tex, previewEl, { throwOnError: false, displayMode: false });
        previewEl.hidden = false;
      } catch {
        previewEl.hidden = true;
      }
    }, 120);
  }

  function applyKey(def: MathKeyDef) {
    const start = input.selectionStart ?? input.value.length;
    const end = input.selectionEnd ?? input.value.length;

    if (def.action === 'backspace') {
      if (start !== end) {
        input.value = input.value.slice(0, start) + input.value.slice(end);
        input.setSelectionRange(start, start);
      } else if (start > 0) {
        input.value = input.value.slice(0, start - 1) + input.value.slice(end);
        input.setSelectionRange(start - 1, start - 1);
      }
    } else if (def.action === 'clear') {
      input.value = '';
      input.setSelectionRange(0, 0);
    } else if (def.action === 'left') {
      const next = Math.max(0, start - 1);
      input.setSelectionRange(next, next);
    } else if (def.action === 'right') {
      const next = Math.min(input.value.length, end + 1);
      input.setSelectionRange(next, next);
    } else if (def.action === 'enter') {
      onSubmit();
      return;
    } else if (def.insert !== undefined) {
      const before = input.value.slice(0, start);
      const after = input.value.slice(end);
      input.value = `${before}${def.insert}${after}`;
      const caret = Math.max(
        0,
        Math.min(input.value.length, start + def.insert.length + (def.caretOffset ?? 0)),
      );
      input.setSelectionRange(caret, caret);
    }

    autoResize();
    input.focus();
    updatePreview();
  }

  function render() {
    container.innerHTML = '';

    const tabsEl = document.createElement('div');
    tabsEl.className = 'gm-kb-tabs';
    tabsEl.setAttribute('role', 'tablist');

    MATH_KEY_TABS.forEach((tab) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `gm-kb-tab${tab.id === activeTabId ? ' is-active' : ''}`;
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', tab.id === activeTabId ? 'true' : 'false');
      btn.textContent = tab.label;
      btn.addEventListener('mousedown', (e) => e.preventDefault());
      btn.addEventListener('click', () => {
        activeTabId = tab.id;
        render();
      });
      tabsEl.appendChild(btn);
    });

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'gm-kb-close';
    closeBtn.setAttribute('aria-label', 'Đóng bàn phím toán');
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('mousedown', (e) => e.preventDefault());
    closeBtn.addEventListener('click', () => close());
    tabsEl.appendChild(closeBtn);

    container.appendChild(tabsEl);

    const activeTab = MATH_KEY_TABS.find((t) => t.id === activeTabId) ?? MATH_KEY_TABS[0];
    if (!activeTab) return;

    const grid = document.createElement('div');
    grid.className = 'gm-kb-grid';
    activeTab.keys.forEach((def) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `gm-kb-key${def.kind ? ` is-${def.kind}` : ''}`;
      btn.textContent = def.label;
      if (def.title) btn.title = def.title;
      // Giữ nguyên selection và tránh mất focus ô nhập trên cả desktop lẫn di động.
      btn.addEventListener('mousedown', (e) => e.preventDefault());
      btn.addEventListener('click', () => applyKey(def));
      grid.appendChild(btn);
    });
    container.appendChild(grid);
  }

  function open() {
    render();
    container.hidden = false;
    toggleBtn.setAttribute('aria-expanded', 'true');
    toggleBtn.classList.add('is-active');
    input.focus();
  }

  function close() {
    container.hidden = true;
    toggleBtn.setAttribute('aria-expanded', 'false');
    toggleBtn.classList.remove('is-active');
  }

  function toggle() {
    if (container.hidden) open();
    else close();
  }

  function isOpen() {
    return !container.hidden;
  }

  toggleBtn.addEventListener('mousedown', (e) => e.preventDefault());
  toggleBtn.addEventListener('click', toggle);
  input.addEventListener('input', updatePreview);

  return { open, close, toggle, isOpen, updatePreview };
}

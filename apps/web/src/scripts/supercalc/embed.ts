import { loadCore, loadKatex } from './libs';
import { buildShareUrl } from './platform-links';

let libsPromise: Promise<{
  compute: typeof import('./engine').compute;
  createChatUI: typeof import('./ui').createChatUI;
}> | null = null;

function ensureEmbeddedLibs() {
  if (!libsPromise) {
    libsPromise = (async () => {
      await Promise.all([loadCore(), loadKatex()]);
      const [{ compute }, { createChatUI }] = await Promise.all([
        import('./engine'),
        import('./ui'),
      ]);
      return { compute, createChatUI };
    })();
  }
  return libsPromise;
}

function initEmbeddedSolver(root: HTMLElement) {
  const input = root.querySelector<HTMLTextAreaElement>('[data-embed-input]');
  const solveBtn = root.querySelector<HTMLButtonElement>('[data-embed-solve]');
  const outputEl = root.querySelector<HTMLElement>('[data-embed-output]');
  const statusEl = root.querySelector<HTMLElement>('[data-embed-status]');
  const fullLink = root.querySelector<HTMLAnchorElement>('[data-embed-full-link]');
  const exampleBtns = root.querySelectorAll<HTMLButtonElement>('[data-embed-example]');

  if (!input || !solveBtn || !outputEl) return;

  function syncFullLink() {
    if (!fullLink || !input) return;
    const expr = input.value.trim();
    fullLink.href = expr ? buildShareUrl(expr, { stepsFirst: true }) : '/giai-toan/';
  }

  async function runSolve(rawInput?: string) {
    if (!input || !solveBtn || !outputEl) return;
    const expr = (rawInput ?? input.value).trim();
    if (!expr) {
      input.focus();
      return;
    }
    input.value = expr;
    syncFullLink();

    solveBtn.disabled = true;
    if (statusEl) {
      statusEl.hidden = false;
      statusEl.textContent = 'Đang nạp bộ giải toán...';
    }
    try {
      const { compute, createChatUI } = await ensureEmbeddedLibs();
      if (statusEl) statusEl.hidden = true;
      outputEl.innerHTML = '';
      outputEl.hidden = false;
      const chat = createChatUI(outputEl, {
        viewMode: 'steps-first',
        onFillInput: (text: string) => {
          input.value = text;
          syncFullLink();
          input.focus();
        },
      });
      const result = compute(expr);
      chat.appendBotMsg(expr, result);
      outputEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (err) {
      if (statusEl) {
        statusEl.hidden = false;
        statusEl.textContent = `Không tải được bộ giải toán: ${err instanceof Error ? err.message : String(err)}`;
      }
    } finally {
      solveBtn.disabled = false;
    }
  }

  // Prefetch nhẹ khi người dùng focus ô nhập (không tải khi trang vừa mở).
  input.addEventListener(
    'focus',
    () => {
      void ensureEmbeddedLibs();
    },
    { once: true },
  );
  input.addEventListener('input', syncFullLink);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void runSolve();
    }
  });

  solveBtn.addEventListener('click', () => void runSolve());

  exampleBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const cmd = btn.dataset.embedExample;
      if (cmd) void runSolve(cmd);
    });
  });

  // Cho phép nút "Thử giải ngay" ở section bài mẫu bên dưới kích hoạt solver này
  document.querySelectorAll<HTMLButtonElement>('[data-try-example]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cmd = btn.dataset.tryExample;
      if (cmd) {
        root.scrollIntoView({ behavior: 'smooth', block: 'start' });
        void runSolve(cmd);
      }
    });
  });

  syncFullLink();
}

function bootstrap() {
  document.querySelectorAll<HTMLElement>('[data-embedded-solver]').forEach(initEmbeddedSolver);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}

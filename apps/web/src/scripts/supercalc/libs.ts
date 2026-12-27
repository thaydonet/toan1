/**
 * Nạp mathjs / nerdamer / KaTeX từ node_modules (bundle bởi Vite) thay vì CDN.
 * Các module supercalc (*.js) vẫn dùng global `math` và `nerdamer`,
 * nên ở đây ta gán chúng vào globalThis.
 *
 * - `loadCore()`  : mathjs + nerdamer (cần cho engine, cũng dùng trong test).
 * - `loadKatex()` : KaTeX + auto-render (chỉ trình duyệt).
 */

let corePromise: Promise<void> | null = null;

export function loadCore(): Promise<void> {
  if (corePromise) return corePromise;
  corePromise = (async () => {
    const g = globalThis as unknown as Record<string, unknown>;
    if (typeof g.math === 'undefined') {
      const mathjs = await import('mathjs');
      g.math = mathjs;
    }
    if (typeof g.nerdamer === 'undefined') {
      // nerdamer là CommonJS: các module con tự gắn vào instance chính.
      const mod = (await import('nerdamer/nerdamer.core.js')) as unknown as {
        default?: unknown;
      };
      const nerdamer = (mod.default ?? mod) as unknown;
      g.nerdamer = nerdamer;
      // Cần các plugin: Algebra, Calculus (factor, expand, integrate...).
      await import('nerdamer/Algebra.js');
      await import('nerdamer/Calculus.js');
    }
  })();
  return corePromise;
}

export async function loadKatex(): Promise<void> {
  const w = window as unknown as Record<string, unknown>;
  if (w.renderMathInElement) return;
  const [{ default: katex }, { default: renderMathInElement }] = await Promise.all([
    import('katex'),
    import('katex/contrib/auto-render'),
    import('katex/dist/katex.min.css'),
  ]);
  w.katex = katex;
  w.renderMathInElement = renderMathInElement;
}

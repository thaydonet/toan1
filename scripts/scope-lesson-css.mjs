import fs from 'node:fs';
import path from 'node:path';

function splitSelectors(header) {
  const parts = [];
  let buf = '';
  let parenDepth = 0;
  let bracketDepth = 0;
  for (let i = 0; i < header.length; i++) {
    const ch = header[i];
    if (ch === '(') parenDepth++;
    else if (ch === ')') parenDepth = Math.max(0, parenDepth - 1);
    else if (ch === '[') bracketDepth++;
    else if (ch === ']') bracketDepth = Math.max(0, bracketDepth - 1);
    if (ch === ',' && parenDepth === 0 && bracketDepth === 0) {
      parts.push(buf.trim());
      buf = '';
    } else {
      buf += ch;
    }
  }
  if (buf.trim()) parts.push(buf.trim());
  return parts;
}

function scopeCss(css, scope, options = {}) {
  const noComments = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const skipSelectors = options.skipSelectors || [];
  const skipBlock = (sel) => skipSelectors.some((re) => re.test(sel));

  function transformSelector(rawSel) {
    const s = rawSel.trim();
    if (!s) return null;
    if (s === ':root') return scope;
    if (s === '[data-theme="dark"]') return `[data-theme="dark"] ${scope}`;
    if (s === '[data-theme="light"]') return `[data-theme="light"] ${scope}`;
    if (/^(\*|html|body)(\s|$|:)/.test(s) && !s.startsWith('[data-theme')) {
      return null;
    }
    if (skipBlock(s)) return null;
    if (s.startsWith('[data-theme="dark"] ')) {
      return `[data-theme="dark"] ${scope} ${s.slice('[data-theme="dark"] '.length)}`;
    }
    if (s.startsWith('[data-theme="light"] ')) {
      return `[data-theme="light"] ${scope} ${s.slice('[data-theme="light"] '.length)}`;
    }
    if (s.startsWith(scope)) return s;
    return `${scope} ${s}`;
  }

  function processBlock(text) {
    let out = '';
    let i = 0;
    while (i < text.length) {
      while (i < text.length && /\s/.test(text[i])) i++;
      if (i >= text.length) break;
      const braceIdx = text.indexOf('{', i);
      const semiIdx = text.indexOf(';', i);
      if (braceIdx === -1) break;
      if (semiIdx !== -1 && semiIdx < braceIdx) {
        // at-rule without block (e.g. @import)
        i = semiIdx + 1;
        continue;
      }
      const header = text.slice(i, braceIdx).trim();
      let depth = 1;
      let j = braceIdx + 1;
      while (j < text.length && depth > 0) {
        if (text[j] === '{') depth++;
        else if (text[j] === '}') depth--;
        j++;
      }
      const body = text.slice(braceIdx + 1, j - 1);
      i = j;

      if (header.startsWith('@keyframes') || header.startsWith('@-webkit-keyframes')) {
        out += `${header} {${body}}\n`;
      } else if (
        header.startsWith('@media') ||
        header.startsWith('@supports') ||
        header.startsWith('@layer')
      ) {
        const inner = processBlock(body);
        if (inner.trim()) {
          if (header.startsWith('@layer')) {
            out += inner;
          } else {
            out += `${header} {\n${inner}}\n`;
          }
        }
      } else {
        const sels = splitSelectors(header).map(transformSelector).filter(Boolean);
        if (sels.length > 0 && body.trim()) {
          out += `${sels.join(',\n')} {\n  ${body.trim().replace(/\r?\n\s*/g, '\n  ')}\n}\n`;
        }
      }
    }
    return out;
  }

  return processBlock(noComments);
}

const root = path.resolve(import.meta.dirname, '..');
const stylesDir = path.join(root, 'apps', 'web', 'src', 'styles');

// 1. THPT scoped CSS
const sachtoanCss = fs.readFileSync('D:/sachtoan/src/styles/global.css', 'utf8');
const thptBase = `/* Scoped THPT Lesson Styles (extracted from D:/sachtoan/src/styles/global.css) */
.thpt-lesson-scope {
  background: var(--bg);
  color: var(--text);
  line-height: 1.6;
  font-size: 15px;
  min-height: 70vh;
}
.thpt-lesson-scope *, .thpt-lesson-scope *::before, .thpt-lesson-scope *::after {
  box-sizing: border-box;
}
.thpt-lesson-scope .thpt-shell {
  display: flex;
  align-items: flex-start;
  max-width: 1440px;
  margin: 0 auto;
  position: relative;
}
.thpt-lesson-scope .thpt-sidebar {
  width: var(--sidebar-w, 272px);
  flex-shrink: 0;
  position: sticky;
  top: 72px;
  max-height: calc(100vh - 80px);
  overflow-y: auto;
  background: var(--bg-sidebar);
  border-right: 1px solid var(--border);
  border-radius: 0 0 12px 0;
}
.thpt-lesson-scope .thpt-content-area {
  flex: 1;
  min-width: 0;
  padding: 1.5rem 2rem 3rem;
}
.thpt-lesson-scope .thpt-mobile-sidebar-btn {
  display: none;
  align-items: center;
  gap: 0.45rem;
  margin: 0.75rem 1rem 0;
  padding: 0.5rem 0.9rem;
  border-radius: 0.65rem;
  border: 1.5px solid var(--border);
  background: var(--bg-card);
  color: var(--text);
  font-weight: 700;
  font-size: 0.85rem;
  cursor: pointer;
}
.thpt-lesson-scope .thpt-sidebar-backdrop {
  display: none;
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.45);
  z-index: 45;
}
.thpt-lesson-scope .thpt-sidebar-backdrop.is-open {
  display: block;
}
.thpt-lesson-scope .thpt-layout-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 230px;
  gap: 1.5rem;
  align-items: start;
}
.thpt-lesson-scope .thpt-toc {
  position: sticky;
  top: 88px;
  max-height: calc(100vh - 108px);
  overflow-y: auto;
  padding: 0.9rem;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 0.75rem;
}
.thpt-lesson-scope .thpt-toc-title {
  font-size: 0.72rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--text-muted);
  margin-bottom: 0.6rem;
}
.thpt-lesson-scope .thpt-toc-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}
.thpt-lesson-scope .thpt-toc-list a {
  display: block;
  font-size: 0.78rem;
  line-height: 1.4;
  color: var(--text-muted);
  padding: 0.28rem 0.5rem;
  border-radius: 0.4rem;
  border-left: 2px solid transparent;
  text-decoration: none;
}
.thpt-lesson-scope .thpt-toc-list a:hover {
  color: var(--accent);
  background: var(--accent-light);
}
.thpt-lesson-scope .thpt-toc-list li.active a {
  color: var(--accent);
  background: var(--accent-light);
  border-left-color: var(--accent);
  font-weight: 700;
}
.thpt-lesson-scope .thpt-bridge-card {
  margin-top: 2rem;
  padding: 1.15rem 1.25rem;
  border-radius: 1rem;
  border: 1.5px solid var(--border);
  background: var(--bg-card);
  display: flex;
  flex-wrap: wrap;
  gap: 0.85rem;
  align-items: center;
  justify-content: space-between;
}
.thpt-lesson-scope .thpt-bridge-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.55rem;
}
.thpt-lesson-scope .thpt-action-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.5rem 0.9rem;
  border-radius: 0.6rem;
  border: 1.5px solid var(--border);
  background: var(--bg);
  color: var(--text);
  font-size: 0.84rem;
  font-weight: 700;
  cursor: pointer;
  text-decoration: none;
}
.thpt-lesson-scope .thpt-action-btn--primary {
  background: #007f4f;
  border-color: #007f4f;
  color: #fff;
}
.thpt-lesson-scope .thpt-action-btn.is-done {
  background: #dcfce7;
  border-color: #16a34a;
  color: #166534;
}
@media (max-width: 1120px) {
  .thpt-lesson-scope .thpt-layout-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .thpt-lesson-scope .thpt-toc {
    display: none;
  }
}
@media (max-width: 960px) {
  .thpt-lesson-scope .thpt-mobile-sidebar-btn {
    display: inline-flex;
  }
  .thpt-lesson-scope .thpt-sidebar {
    position: fixed;
    top: 0;
    left: 0;
    height: 100vh;
    max-height: 100vh;
    z-index: 50;
    transform: translateX(-100%);
    transition: transform 0.22s ease;
    box-shadow: 0 12px 36px rgba(0, 0, 0, 0.25);
  }
  .thpt-lesson-scope .thpt-sidebar.is-open {
    transform: translateX(0);
  }
  .thpt-lesson-scope .thpt-content-area {
    padding: 1rem 1rem 2.5rem;
  }
}
`;

const thptScoped =
  thptBase +
  '\n' +
  scopeCss(sachtoanCss, '.thpt-lesson-scope', {
    skipSelectors: [
      /^\.topbar/,
      /^\.sidebar-toggle/,
      /^\.app-shell/,
      /^\.sidebar-overlay/,
      /^\.tools-/,
      /^\.sc-/,
      /^\.may-tinh/,
      /^\.scroll-to-top/,
      /^\.search-/,
      /^\.theme-toggle/,
      /^\.home-/,
      /^\.hero-banner/,
      /^\.stat-/,
      /^\.grade-card/,
      /^\.feature-/,
      /^\.footer/,
      /^a$/,
      /^img$/,
      /^\.sidebar$/,
      /^\.content-area$/,
    ],
  });

fs.writeFileSync(path.join(stylesDir, 'thpt-lesson.css'), thptScoped, 'utf8');

// 2. THCS scoped CSS
const toanthcsCss = fs.readFileSync('D:/toanthcs/src/styles/global.css', 'utf8');
const thcsBase = `/* Scoped THCS Lesson Styles (extracted from D:/toanthcs/src/styles/global.css) */
.thcs-lesson-scope {
  font-family: var(--font-body, 'Be Vietnam Pro', system-ui, sans-serif);
  font-size: 16px;
  line-height: 1.7;
  color: #1e293b;
  background: #f8fafc;
  min-height: 70vh;
}
.thcs-lesson-scope *, .thcs-lesson-scope *::before, .thcs-lesson-scope *::after {
  box-sizing: border-box;
}
.thcs-lesson-scope p { margin-bottom: 0.75rem; }
.thcs-lesson-scope p:last-child { margin-bottom: 0; }
.thcs-lesson-scope strong { font-weight: 700; color: var(--kntt-blue-800, #1e40af); }
.thcs-lesson-scope h1 { font-size: clamp(1.5rem, 4vw, 2.1rem); font-weight: 700; line-height: 1.3; color: #0f172a; }
.thcs-lesson-scope h2 { font-size: clamp(1.2rem, 3vw, 1.55rem); font-weight: 700; line-height: 1.3; color: #0f172a; }
.thcs-lesson-scope h3 { font-size: 1.1rem; font-weight: 700; line-height: 1.3; color: #0f172a; }
.thcs-lesson-scope img, .thcs-lesson-scope svg { max-width: 100%; }
.thcs-lesson-scope .thcs-page-body {
  display: flex;
  position: relative;
  max-width: 1440px;
  margin: 0 auto;
  align-items: flex-start;
}
.thcs-lesson-scope .thcs-mobile-bar {
  display: none;
  gap: 0.6rem;
  padding: 0.75rem 1rem 0;
  flex-wrap: wrap;
}
.thcs-lesson-scope .thcs-mobile-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.45rem 0.85rem;
  border-radius: 0.6rem;
  border: 1.5px solid #cbd5e1;
  background: #fff;
  color: #1e3a8a;
  font-weight: 700;
  font-size: 0.85rem;
  cursor: pointer;
}
.thcs-lesson-scope .thcs-backdrop {
  display: none;
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.45);
  z-index: 45;
}
.thcs-lesson-scope .thcs-backdrop.open {
  display: block;
}
.thcs-lesson-scope .thcs-breadcrumb {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.84rem;
  color: #64748b;
  margin-bottom: 1.15rem;
}
.thcs-lesson-scope .thcs-breadcrumb a {
  color: #1d4ed8;
  text-decoration: none;
  font-weight: 600;
}
.thcs-lesson-scope .thcs-breadcrumb a:hover {
  text-decoration: underline;
}
.thcs-lesson-scope .thcs-bridge-card {
  margin-top: 2rem;
  padding: 1.1rem 1.25rem;
  border-radius: 1rem;
  border: 1.5px solid #bfdbfe;
  background: #ffffff;
  display: flex;
  flex-wrap: wrap;
  gap: 0.8rem;
  align-items: center;
  justify-content: space-between;
}
.thcs-lesson-scope .thcs-bridge-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.thcs-lesson-scope .thcs-action-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.48rem 0.88rem;
  border-radius: 0.6rem;
  border: 1.5px solid #cbd5e1;
  background: #f8fafc;
  color: #0f172a;
  font-size: 0.84rem;
  font-weight: 700;
  cursor: pointer;
  text-decoration: none;
}
.thcs-lesson-scope .thcs-action-btn--primary {
  background: #1d4ed8;
  border-color: #1d4ed8;
  color: #fff;
}
.thcs-lesson-scope .thcs-action-btn.is-done {
  background: #dcfce7;
  border-color: #16a34a;
  color: #166534;
}
@media (max-width: 1024px) {
  .thcs-lesson-scope .thcs-mobile-bar {
    display: flex;
  }
  .thcs-lesson-scope .left-sidebar {
    position: fixed;
    top: 0;
    left: 0;
    height: 100vh;
    z-index: 50;
    transform: translateX(-100%);
    transition: transform 0.22s ease;
    box-shadow: 0 12px 36px rgba(0, 0, 0, 0.22);
  }
  .thcs-lesson-scope .left-sidebar.open {
    transform: translateX(0);
  }
  .thcs-lesson-scope .right-sidebar {
    display: none;
  }
}
`;

const thcsScoped =
  thcsBase +
  '\n' +
  scopeCss(toanthcsCss, '.thcs-lesson-scope', {
    skipSelectors: [
      /^\.site-header/,
      /^\.site-wrapper/,
      /^\.desktop-nav/,
      /^\.mobile-menu-btn/,
      /^\.page-body$/,
      /^p$/,
      /^p:/,
      /^h1$/,
      /^h2$/,
      /^h3$/,
      /^h4$/,
      /^strong$/,
      /^img$/,
      /^svg$/,
      /^a$/,
    ],
  });

fs.writeFileSync(path.join(stylesDir, 'thcs-lesson.css'), thcsScoped, 'utf8');

console.log('Generated thpt-lesson.css:', thptScoped.length, 'bytes');
console.log('Generated thcs-lesson.css:', thcsScoped.length, 'bytes');

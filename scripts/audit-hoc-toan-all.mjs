import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const distDir = path.join(root, 'apps', 'web', 'dist');
const hocToanDist = path.join(distDir, 'hoc-toan');

function walkFiles(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full));
    else out.push(full);
  }
  return out;
}

const allDistFiles = walkFiles(distDir);
const hocToanHtmlFiles = walkFiles(hocToanDist).filter((f) => f.endsWith('.html'));

const issues = {
  missingCanonical: [],
  badCanonical: [],
  oldDomainRefs: [],
  missingMeta: [],
  missingJsonLd: [],
  brokenInternalLinks: [],
  sitemapMissingFile: [],
};

// 1. Audit sitemap.xml
const sitemapPath = path.join(distDir, 'sitemap.xml');
let sitemapCount = 0;
let sitemapHocToanCount = 0;
if (fs.existsSync(sitemapPath)) {
  const xml = fs.readFileSync(sitemapPath, 'utf8');
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  sitemapCount = locs.length;
  for (const loc of locs) {
    if (loc.includes('/hoc-toan/')) sitemapHocToanCount++;
    const pathname = loc
      .replace(/^https:\/\/toan1\.com/, '')
      .split('?')[0]
      .split('#')[0];
    const htmlPath = path.join(distDir, pathname, 'index.html');
    const directPath = path.join(distDir, pathname);
    if (!fs.existsSync(htmlPath) && !fs.existsSync(directPath)) {
      issues.sitemapMissingFile.push(loc);
    }
  }
} else {
  issues.sitemapMissingFile.push('sitemap.xml does not exist!');
}

// 2. Audit all HTML under dist/hoc-toan/
const oldRefRe =
  /sachtoan\.pages\.dev|booktoan\.com\/(?:sachtoan|toanc2)|href=["']\/(?:sachtoan|toanc2)\b/i;
const internalHrefRe = /href="(\/hoc-toan\/[^"#?]*)"/g;
const checkedLinks = new Set();

for (const file of hocToanHtmlFiles) {
  const rel = path.relative(distDir, file).replace(/\\/g, '/');
  const html = fs.readFileSync(file, 'utf8');

  // Canonical
  const canonMatches = [...html.matchAll(/<link[^>]+rel="canonical"[^>]+href="([^"]+)"/gi)];
  if (canonMatches.length !== 1) {
    issues.missingCanonical.push({ file: rel, count: canonMatches.length });
  } else {
    const canon = canonMatches[0][1];
    if (!canon.startsWith('https://toan1.com/hoc-toan/')) {
      issues.badCanonical.push({ file: rel, canon });
    }
  }

  // Title, description, JSON-LD
  if (!/<title>[^<]+<\/title>/i.test(html) || !/<meta[^>]+name="description"/i.test(html)) {
    issues.missingMeta.push(rel);
  }
  if (!/<script[^>]+type="application\/ld\+json"/i.test(html)) {
    issues.missingJsonLd.push(rel);
  }

  // Old domain refs
  if (oldRefRe.test(html)) {
    const m = html.match(new RegExp(`.{0,25}(?:${oldRefRe.source}).{0,25}`, 'i'));
    issues.oldDomainRefs.push({ file: rel, snippet: m?.[0] ?? '' });
  }

  // Internal /hoc-toan/ links
  for (const m of html.matchAll(internalHrefRe)) {
    const href = m[1];
    if (checkedLinks.has(href)) continue;
    checkedLinks.add(href);
    const clean = href.replace(/\/+$/, '');
    const cand1 = path.join(distDir, clean, 'index.html');
    const cand2 = path.join(distDir, `${clean}.html`);
    const cand3 = path.join(distDir, clean);
    if (!fs.existsSync(cand1) && !fs.existsSync(cand2) && !fs.existsSync(cand3)) {
      issues.brokenInternalLinks.push({ from: rel, href });
    }
  }
}

console.log('=== AUDIT /hoc-toan/ (Lớp 1–12) ===');
console.log(
  `Total dist files: ${allDistFiles.length} / 20000 (Cloudflare Workers Static Assets limit)`,
);
console.log(`Total /hoc-toan/ HTML pages: ${hocToanHtmlFiles.length}`);
console.log(
  `Sitemap total URLs: ${sitemapCount} | /hoc-toan/ URLs in sitemap: ${sitemapHocToanCount}`,
);
console.log('--- Issue summary ---');
for (const [key, list] of Object.entries(issues)) {
  console.log(`  ${key}: ${list.length}`);
  for (const item of list.slice(0, 10)) {
    console.log('    -', typeof item === 'string' ? item : JSON.stringify(item));
  }
}

const totalErrors =
  issues.missingCanonical.length +
  issues.badCanonical.length +
  issues.oldDomainRefs.length +
  issues.missingMeta.length +
  issues.missingJsonLd.length +
  issues.brokenInternalLinks.length +
  issues.sitemapMissingFile.length;

if (totalErrors > 0) {
  console.error(`\nAUDIT FAILED with ${totalErrors} issue(s).`);
  process.exit(1);
}
console.log('\nAUDIT PASSED: 0 errors across all /hoc-toan/ pages!');

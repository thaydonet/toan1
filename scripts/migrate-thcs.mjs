import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const webSrc = path.join(root, 'apps', 'web', 'src');

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function copyDirJson(src, dst) {
  ensureDir(dst);
  let count = 0;
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const dstPath = path.join(dst, entry.name);
    if (entry.isDirectory()) {
      count += copyDirJson(srcPath, dstPath);
    } else if (entry.name.endsWith('.json')) {
      fs.copyFileSync(srcPath, dstPath);
      count++;
    }
  }
  return count;
}

function rewriteToanc2Links(text) {
  let out = text;
  // Specific paths first
  out = out.replace(
    /\/toanc2\/trac-nghiem\/tao-de\/?(?=["'#)\s>`]|$)/g,
    '/hoc-toan/trac-nghiem-thcs/tao-de/',
  );
  out = out.replace(
    /\/toanc2\/trac-nghiem\/lop(6|7|8|9)\/([^"'#)\s>`]+?)\/?(?=["'#)\s>`]|$)/g,
    '/hoc-toan/trac-nghiem-thcs/lop-$1/$2/',
  );
  out = out.replace(
    /\/toanc2\/trac-nghiem\/lop(6|7|8|9)\/?(?=["'#)\s>`]|$)/g,
    '/hoc-toan/trac-nghiem-thcs/lop-$1/',
  );
  out = out.replace(/\/toanc2\/trac-nghiem\/?(?=["'#)\s>`]|$)/g, '/hoc-toan/trac-nghiem-thcs/');
  out = out.replace(/\/toanc2\/cong-cu-toan-c2\/?(?=["'#)\s>`]|$)/g, '/hoc-toan/cong-cu-thcs/');
  out = out.replace(
    /\/toanc2\/lop(6|7|8|9)\/([^"'#)\s>`]+?)\/?(?=["'#)\s>`]|$)/g,
    '/hoc-toan/lop-$1/$2/',
  );
  out = out.replace(/\/toanc2\/lop(6|7|8|9)\/?(?=["'#)\s>`]|$)/g, '/hoc-toan/lop-$1/');
  out = out.replace(/\/toanc2\/?(?=["'#)\s>`]|$)/g, '/hoc-toan/?cap=thcs');
  return out;
}

// 1. Copy sections/*.astro
const sectionsSrc = 'D:/toanthcs/src/components/sections';
const sectionsDst = path.join(webSrc, 'components/hoc-toan/thcs/sections');
ensureDir(sectionsDst);
let sectionCount = 0;
for (const entry of fs.readdirSync(sectionsSrc)) {
  if (!entry.endsWith('.astro')) continue;
  let content = fs.readFileSync(path.join(sectionsSrc, entry), 'utf8');
  content = rewriteToanc2Links(content);
  fs.writeFileSync(path.join(sectionsDst, entry), content, 'utf8');
  sectionCount++;
}

// 2. Copy ui/*
const uiSrc = 'D:/toanthcs/src/components/ui';
const uiDst = path.join(webSrc, 'components/hoc-toan/thcs/ui');
ensureDir(uiDst);
let uiCount = 0;
for (const entry of fs.readdirSync(uiSrc)) {
  const full = path.join(uiSrc, entry);
  if (!fs.statSync(full).isFile()) continue;
  let content = fs.readFileSync(full, 'utf8');
  content = content.replaceAll(
    '../../lib/katex-silence.mjs',
    '../../../../lib/hoc-toan/thcs/katex-silence.mjs',
  );
  content = content.replaceAll(
    "'../../lib/katex-silence.mjs'",
    "'../../../lib/hoc-toan/thcs/katex-silence.mjs'",
  );
  if (entry === 'ExamGenerator.tsx') {
    // Support new /hoc-toan/lop-6/slug/ href format -> key "lop6/slug"
    content = content.replace(
      /function\s+hrefToKey\s*\(href:\s*string\)\s*\{[\s\S]*?\n\}/,
      `function hrefToKey(href: string) {
  const m = href.match(/lop-?(\\d)\\/([^/#?]+)/);
  if (m) return \`lop\${m[1]}/\${m[2]}\`;
  const parts = href.split('/').filter(Boolean);
  return \`\${parts[0] ?? ''}/\${parts[1] ?? ''}\`;
}`,
    );
  }
  content = rewriteToanc2Links(content);
  fs.writeFileSync(path.join(uiDst, entry), content, 'utf8');
  uiCount++;
}

// 3. Copy interactive/*.tsx
const interSrc = 'D:/toanthcs/src/components/interactive';
const interDst = path.join(webSrc, 'components/hoc-toan/thcs/interactive');
ensureDir(interDst);
let interCount = 0;
for (const entry of fs.readdirSync(interSrc)) {
  if (!entry.endsWith('.tsx') && !entry.endsWith('.ts')) continue;
  let content = fs.readFileSync(path.join(interSrc, entry), 'utf8');
  content = content.replaceAll(
    '../../lib/katex-silence.mjs',
    '../../../../lib/hoc-toan/thcs/katex-silence.mjs',
  );
  content = rewriteToanc2Links(content);
  fs.writeFileSync(path.join(interDst, entry), content, 'utf8');
  interCount++;
}

// 4. Copy questions JSON (179 files)
const jsonCount = copyDirJson(
  'D:/toanthcs/src/data/questions',
  path.join(webSrc, 'data/hoc-toan/thcs-questions'),
);

// 5. Migrate 190 MDX lessons (lop6..lop9 -> lop-6..lop-9)
const leftoverRefs = [];
const mdxStats = {};
let mdxTotal = 0;

for (const grade of [6, 7, 8, 9]) {
  const srcDir = path.join('D:/toanthcs/src/pages', `lop${grade}`);
  const dstDir = path.join(webSrc, 'pages/hoc-toan', `lop-${grade}`);
  ensureDir(dstDir);
  let gradeCount = 0;

  for (const entry of fs.readdirSync(srcDir)) {
    if (!entry.endsWith('.mdx')) continue;
    let content = fs.readFileSync(path.join(srcDir, entry), 'utf8');
    if (content.charCodeAt(0) === 0xfeff) content = content.slice(1);

    content = content
      .replace(
        /layout:\s*\.\.\/\.\.\/layouts\/MdxLessonLayout\.astro/,
        'layout: ../../../layouts/ThcsMdxLessonLayout.astro',
      )
      .replaceAll('../../components/sections/', '../../../components/hoc-toan/thcs/sections/')
      .replaceAll('../../components/ui/', '../../../components/hoc-toan/thcs/ui/')
      .replaceAll(
        '../../components/interactive/',
        '../../../components/hoc-toan/thcs/interactive/',
      );

    content = rewriteToanc2Links(content);

    // Fix accidental double slashes inside href="/hoc-toan/..."
    content = content.replace(/(href=["']\/hoc-toan\/[^"']*?)\/\/+/g, '$1/');

    if (/\/toanc2/i.test(content)) {
      const m = content.match(/.{0,30}\/toanc2.{0,30}/gi) || [];
      leftoverRefs.push({ file: `lop-${grade}/${entry}`, matches: m });
    }

    fs.writeFileSync(path.join(dstDir, entry), content, 'utf8');
    gradeCount++;
    mdxTotal++;
  }
  mdxStats[`lop-${grade}`] = gradeCount;

  // Migrate grade index.astro
  const gradeIndexSrc = path.join(srcDir, 'index.astro');
  if (fs.existsSync(gradeIndexSrc)) {
    let idx = fs.readFileSync(gradeIndexSrc, 'utf8');
    idx = idx
      .replace(
        /import LessonLayout from ['"]\.\.\/\.\.\/layouts\/LessonLayout\.astro['"];/,
        "import ThcsLessonLayout from '../../../layouts/ThcsLessonLayout.astro';",
      )
      .replace(
        /import \{ curriculumData \} from ['"]\.\.\/\.\.\/lib\/curriculum['"];/,
        "import { curriculumData } from '../../../lib/hoc-toan/thcs/curriculum';",
      )
      .replace(/<LessonLayout\b/g, '<ThcsLessonLayout schemaType="Course"')
      .replace(/<\/LessonLayout>/g, '</ThcsLessonLayout>');
    idx = rewriteToanc2Links(idx);
    fs.writeFileSync(path.join(dstDir, 'index.astro'), idx, 'utf8');
  }
}

// 6. Migrate cong-cu-toan-c2.astro -> pages/hoc-toan/cong-cu-thcs/index.astro
const congCuDstDir = path.join(webSrc, 'pages/hoc-toan/cong-cu-thcs');
ensureDir(congCuDstDir);
let congCu = fs.readFileSync('D:/toanthcs/src/pages/cong-cu-toan-c2.astro', 'utf8');
congCu = congCu
  .replace(
    /import LessonLayout from ['"]\.\.\/layouts\/LessonLayout\.astro['"];/,
    "import ThcsLessonLayout from '../../../layouts/ThcsLessonLayout.astro';",
  )
  .replaceAll('../components/interactive/', '../../../components/hoc-toan/thcs/interactive/')
  .replace(
    /<LessonLayout\b/g,
    '<ThcsLessonLayout schemaType="WebPage" canonicalPath="/hoc-toan/cong-cu-thcs/"',
  )
  .replace(/<\/LessonLayout>/g, '</ThcsLessonLayout>');
congCu = rewriteToanc2Links(congCu);
fs.writeFileSync(path.join(congCuDstDir, 'index.astro'), congCu, 'utf8');

console.log('THCS Migration Complete:');
console.log(
  ' - Sections:',
  sectionCount,
  '| UI:',
  uiCount,
  '| Interactive:',
  interCount,
  '| JSON:',
  jsonCount,
);
console.log(' - MDX:', mdxStats, '| Total MDX:', mdxTotal);
if (leftoverRefs.length > 0) {
  console.log('LEFTOVER /toanc2 REFS:', leftoverRefs.length);
  for (const item of leftoverRefs.slice(0, 15)) console.log(' -', item.file, item.matches);
} else {
  console.log('0 leftover /toanc2 references in MDX files!');
}

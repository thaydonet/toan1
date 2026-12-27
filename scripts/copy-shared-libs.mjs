import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const webSrc = path.join(root, 'apps', 'web', 'src');

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function copyDir(src, dst) {
  ensureDir(dst);
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const dstPath = path.join(dst, entry.name);
    if (entry.isDirectory()) copyDir(srcPath, dstPath);
    else fs.copyFileSync(srcPath, dstPath);
  }
}

// 1. THPT navigation.ts
let thptNav = fs.readFileSync('D:/sachtoan/src/data/navigation.ts', 'utf8');
thptNav = thptNav
  .replaceAll("basePath: '/toan-10'", "basePath: '/hoc-toan/lop-10'")
  .replaceAll("basePath: '/toan-11'", "basePath: '/hoc-toan/lop-11'")
  .replaceAll("basePath: '/toan-12'", "basePath: '/hoc-toan/lop-12'");
ensureDir(path.join(webSrc, 'lib/hoc-toan/thpt'));
fs.writeFileSync(path.join(webSrc, 'lib/hoc-toan/thpt/navigation.ts'), thptNav, 'utf8');

// 2. THPT utils
fs.copyFileSync(
  'D:/sachtoan/src/utils/dynamicQuizEvaluator.ts',
  path.join(webSrc, 'lib/hoc-toan/thpt/dynamicQuizEvaluator.ts'),
);
fs.copyFileSync(
  'D:/sachtoan/src/utils/trigHelpers.ts',
  path.join(webSrc, 'lib/hoc-toan/thpt/trigHelpers.ts'),
);

// 3. THPT components (quiz + trig calculator)
const thptCompDir = path.join(webSrc, 'components/hoc-toan/thpt');
ensureDir(thptCompDir);
const thptQuizFiles = [
  'QuizRenderer.tsx',
  'TracNghiem.tsx',
  'TracNghiemDong.tsx',
  'CauHoiDungSai.tsx',
  'DienDapAn.tsx',
];
for (const file of thptQuizFiles) {
  let content = fs.readFileSync(path.join('D:/sachtoan/src/components', file), 'utf8');
  content = content.replaceAll(
    "'../utils/dynamicQuizEvaluator'",
    "'../../../lib/hoc-toan/thpt/dynamicQuizEvaluator'",
  );
  // Ensure React 19 compatibility for window.renderMathInElement typing
  if (content.includes('window.renderMathInElement') && !content.includes('declare global')) {
    content = content.replaceAll(
      'window.renderMathInElement',
      '(window as any).renderMathInElement',
    );
  }
  fs.writeFileSync(path.join(thptCompDir, file), content, 'utf8');
}

const thptCalcFiles = ['AngleConverter.tsx', 'TrigCircle.tsx', 'KatexSpan.tsx'];
for (const file of thptCalcFiles) {
  let content = fs.readFileSync(path.join('D:/sachtoan/src/components/calculator', file), 'utf8');
  content = content.replaceAll(
    "'../../utils/trigHelpers'",
    "'../../../lib/hoc-toan/thpt/trigHelpers'",
  );
  fs.writeFileSync(path.join(thptCompDir, file), content, 'utf8');
}

// 4. THPT quiz JSON (130 files)
copyDir('D:/sachtoan/src/data/quiz', path.join(webSrc, 'data/hoc-toan/thpt-quiz'));

// 5. THCS curriculum.ts
let thcsCur = fs.readFileSync('D:/toanthcs/src/lib/curriculum.ts', 'utf8');
thcsCur = thcsCur.replace(
  /\/toanc2\/lop(6|7|8|9)\/([^'"#]+)/g,
  (_, g, rest) => `/hoc-toan/lop-${g}/${rest.replace(/\/+$/, '')}/`,
);
thcsCur = thcsCur.replace(/\/toanc2\/lop(6|7|8|9)\/?/g, '/hoc-toan/lop-$1/');
ensureDir(path.join(webSrc, 'lib/hoc-toan/thcs'));
fs.writeFileSync(path.join(webSrc, 'lib/hoc-toan/thcs/curriculum.ts'), thcsCur, 'utf8');

console.log('Done copying shared THPT & THCS libs/components/quiz JSON.');
console.log(
  'THPT quiz JSON count:',
  fs.readdirSync(path.join(webSrc, 'data/hoc-toan/thpt-quiz')).filter((f) => f.endsWith('.json'))
    .length,
);

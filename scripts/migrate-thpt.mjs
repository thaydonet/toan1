import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const srcBase = 'D:/sachtoan/src/pages';
const dstBase = path.join(root, 'apps', 'web', 'src', 'pages', 'hoc-toan');

const grades = [10, 11, 12];
let totalMigrated = 0;
let jsxGraphCount = 0;
const leftoverRefs = [];

function walkAstroFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      // Skip dynamic placeholder route [chapter]
      if (entry.name.startsWith('[')) continue;
      results.push(...walkAstroFiles(full));
    } else if (entry.name.endsWith('.astro')) {
      if (entry.name === 'gioi-thieu.astro' || entry.name.startsWith('[')) continue;
      results.push(full);
    }
  }
  return results;
}

function rewriteContent(raw, relPath, grade) {
  let content = raw;
  // Strip UTF-8 BOM if present
  if (content.charCodeAt(0) === 0xfeff) content = content.slice(1);

  const hasJsxGraph = /jxgbox|JXG|TrigCircle/.test(content);
  if (hasJsxGraph) jsxGraphCount++;

  // Rewrite imports (depth from src/pages/hoc-toan/lop-XX/chuong-Y/file.astro is 4 levels to src/)
  content = content
    .replace(
      /import\s+LessonLayout\s+from\s+(['"])\.\.\/\.\.\/\.\.\/layouts\/LessonLayout\.astro\1/g,
      "import ThptLessonLayout from '../../../../layouts/ThptLessonLayout.astro'",
    )
    .replace(
      /from\s+(['"])\.\.\/\.\.\/\.\.\/data\/navigation\1/g,
      "from '../../../../lib/hoc-toan/thpt/navigation'",
    )
    .replace(
      /from\s+(['"])\.\.\/\.\.\/\.\.\/components\/calculator\/([^'"]+)\1/g,
      "from '../../../../components/hoc-toan/thpt/$2'",
    )
    .replace(
      /from\s+(['"])\.\.\/\.\.\/\.\.\/components\/([^'"]+)\1/g,
      "from '../../../../components/hoc-toan/thpt/$2'",
    )
    .replace(
      /from\s+(['"])\.\.\/\.\.\/\.\.\/data\/quiz\/([^'"]+)\1/g,
      "from '../../../../data/hoc-toan/thpt-quiz/$2'",
    );

  // Strip inline JSXGraph CDN tags inside HTML strings / markup (loaded once by ThptLessonLayout)
  content = content
    .replace(/<!--\s*JSXGraph Assets\s*-->\s*/gi, '')
    .replace(/<link[^>]*href=["'][^"']*jsxgraph[^"']*["'][^>]*\/?>\s*/gi, '')
    .replace(/<script[^>]*src=["'][^"']*jsxgraph[^"']*["'][^>]*>\s*<\/script>\s*/gi, '');

  // Replace LessonLayout tags
  content = content
    .replace(
      /<LessonLayout\b/g,
      hasJsxGraph ? '<ThptLessonLayout hasJsxGraph={true}' : '<ThptLessonLayout',
    )
    .replace(/<\/LessonLayout>/g, '</ThptLessonLayout>');

  // Rewrite internal links
  // 1. Trac nghiem CTA -> scroll to D1 bank panel on same page
  content = content.replace(
    /href=(["'])\/sachtoan\/trac-nghiem\/toan-(?:10|11|12)\/[^"']*\1(\s+class=["'][^"']*["']\s+style=["'][^"']*["'])?\s+target=["']_blank["']/g,
    'href="#ngan-hang-d1"$2',
  );
  content = content.replace(
    /href=(["'])\/sachtoan\/trac-nghiem\/toan-(?:10|11|12)\/[^"']*\1/g,
    'href="#ngan-hang-d1"',
  );

  // 2. Grade overview links
  content = content.replace(
    /href=(["'])\/sachtoan\/toan-(10|11|12)\/gioi-thieu\/?\1/g,
    'href="/hoc-toan/lop-$2/"',
  );
  content = content.replace(
    /href=(["'])\/sachtoan\/toan-(10|11|12)\/?\1/g,
    'href="/hoc-toan/lop-$2/"',
  );

  // 3. Lesson links
  content = content.replace(
    /href=(["'])\/sachtoan\/toan-(10|11|12)\/([^"'#]+?)\/?\1/g,
    'href="/hoc-toan/lop-$2/$3/"',
  );

  // 4. Tool links
  content = content.replace(
    /href=(["'])\/sachtoan\/cong-cu-toan\/may-tinh-super\/?\1/g,
    'href="/giai-toan/"',
  );
  content = content.replace(/href=(["'])\/sachtoan\/cong-cu-toan[^"']*\1/g, 'href="/cong-cu/"');

  // 5. Root /sachtoan links
  content = content.replace(/href=(["'])\/sachtoan\/?\1/g, 'href="/hoc-toan/?cap=thpt"');

  // Remove any target="_blank" left on internal #ngan-hang-d1 links
  content = content.replace(/(<a[^>]*href="#ngan-hang-d1"[^>]*)\s+target=["']_blank["']/g, '$1');

  // Remove any hardcoded canonical pointing to sachtoan.pages.dev or booktoan.com
  content = content.replace(
    /\s*canonical=(["'])https?:\/\/[^"']*(?:sachtoan|booktoan)[^"']*\1/g,
    '',
  );

  // Rewrite bare /sachtoan/ strings in template literals or JS if any
  content = content.replace(
    /`\/sachtoan\/toan-(10|11|12)\/([^`]+)`/g,
    (_, g, rest) => `\`/hoc-toan/lop-${g}/${rest.replace(/\/+$/, '')}/\``,
  );

  // Track leftovers
  if (/\/sachtoan|sachtoan\.pages\.dev|booktoan\.com\/sachtoan/i.test(content)) {
    const matches =
      content.match(/.{0,30}(\/sachtoan|sachtoan\.pages\.dev|booktoan\.com\/sachtoan).{0,30}/gi) ||
      [];
    leftoverRefs.push({ file: `lop-${grade}/${relPath}`, matches });
  }

  return content;
}

const stats = {};
for (const grade of grades) {
  const srcDir = path.join(srcBase, `toan-${grade}`);
  const dstDir = path.join(dstBase, `lop-${grade}`);
  const files = walkAstroFiles(srcDir);
  stats[`lop-${grade}`] = files.length;

  for (const full of files) {
    const rel = path.relative(srcDir, full);
    const outPath = path.join(dstDir, rel);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    const raw = fs.readFileSync(full, 'utf8');
    const converted = rewriteContent(raw, rel, grade);
    fs.writeFileSync(outPath, converted, 'utf8');
    totalMigrated++;
  }
}

console.log(
  'THPT Migration Complete:',
  stats,
  '| Total:',
  totalMigrated,
  '| JSXGraph pages:',
  jsxGraphCount,
);
if (leftoverRefs.length > 0) {
  console.log('LEFTOVER REFS FOUND:', leftoverRefs.length);
  for (const item of leftoverRefs.slice(0, 15)) {
    console.log(' -', item.file, item.matches);
  }
} else {
  console.log('0 leftover /sachtoan or sachtoan.pages.dev references!');
}

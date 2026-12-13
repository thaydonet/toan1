import { readFile } from 'node:fs/promises';
import { readdir } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve('apps/web/src/data/kham-pha');
const files = (await readdir(root)).filter((file) => /^lop-(?:[1-9]|1[0-2])\.json$/.test(file));
const knownLabHrefs = new Set([
  'geometry-studio', 'probability-lab', 'graph-studio', 'function-explorer',
  'vector-playground', 'tangent-derivative',
]);
const errors = [];
const ids = new Set();
for (const file of files) {
  const catalog = JSON.parse(await readFile(path.join(root, file), 'utf8'));
  if (!Number.isInteger(catalog.grade) || catalog.grade < 1 || catalog.grade > 12) errors.push(`${file}: grade không hợp lệ`);
  for (const item of [...catalog.visuals, ...catalog.videos, ...catalog.games]) {
    if (ids.has(item.id)) errors.push(`${file}: id trùng ${item.id}`);
    ids.add(item.id);
  }
  for (const labId of catalog.labIds) {
    if (!knownLabHrefs.has(labId)) errors.push(`${file}: labId chưa đăng ký ${labId}`);
  }
  for (const item of catalog.visuals) for (const hotspot of item.hotspots) {
    if (hotspot.xPct < 0 || hotspot.xPct > 100 || hotspot.yPct < 0 || hotspot.yPct > 100) errors.push(`${file}: hotspot ngoài phạm vi`);
  }
  for (const item of catalog.videos) for (const question of item.checkpoints) {
    if (!Number.isInteger(question.correct) || question.correct < 0 || question.correct >= question.options.length) errors.push(`${file}: đáp án checkpoint không hợp lệ`);
  }
}
if (files.length !== 12) errors.push(`Cần 12 catalog, hiện có ${files.length}`);
if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1; } else console.log(`audit-kham-pha: OK (${files.length} lớp)`);

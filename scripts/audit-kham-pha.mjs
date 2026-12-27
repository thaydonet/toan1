import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';

const args = process.argv.slice(2);
const bandIdx = args.indexOf('--band');
const bandArg = bandIdx !== -1 ? args[bandIdx + 1] : undefined;
const validBands = new Set(['tieu-hoc', 'thcs', 'thpt']);
if (bandArg !== undefined && !validBands.has(bandArg)) {
  console.error(`Tham số --band không hợp lệ: ${bandArg}`);
  process.exit(1);
}

const bandGrades = {
  'tieu-hoc': new Set([1, 2, 3, 4, 5]),
  thcs: new Set([6, 7, 8, 9]),
  thpt: new Set([10, 11, 12]),
};

const root = path.resolve('apps/web/src/data/kham-pha');
const files = (await readdir(root)).filter((file) => /^lop-(?:[1-9]|1[0-2])\.json$/.test(file));

const knownLabIds = new Set([
  'geometry-studio',
  'probability-lab',
  'graph-studio',
  'function-explorer',
  'vector-playground',
  'tangent-derivative',
  'sieve-integers-lab',
  'angles-triangles-lab',
  'identities-thales-lab',
  'circle-parabola-lab',
  'conic-sections-lab',
  'trig-unit-circle-lab',
  'riemann-integral-lab',
  'oxyz-space-lab',
]);

const knownLabSlugs = new Set([
  've-hinh-hoc-2d',
  'phong-thi-nghiem-xac-suat',
  've-do-thi-ham-so',
  'kham-pha-ham-so',
  'kham-pha-vector-2d',
  'tiep-tuyen-va-dao-ham',
  'sang-eratosthenes-va-truc-so-nguyen',
  'goc-song-song-va-tam-giac-bang-nhau',
  'hang-dang-thuc-va-dinh-li-thales',
  'duong-tron-va-parabol',
  'ba-duong-conic-va-tieu-diem',
  'vong-tron-luong-giac-va-song-sin-cos',
  'tich-phan-riemann-va-dien-tich-cong',
  'khong-gian-3d-oxyz',
]);

const primaryLessonSlugs = new Map();
for (let g = 1; g <= 5; g += 1) {
  const mathRaw = await readFile(path.resolve(`apps/web/src/data/hoc-toan/math${g}.json`), 'utf8');
  const mathData = JSON.parse(mathRaw);
  const slugs = new Set();
  for (const ch of mathData.chapters ?? []) {
    for (const lesson of ch.lessons ?? []) {
      slugs.add(lesson.slug);
    }
  }
  primaryLessonSlugs.set(g, slugs);
}

const errors = [];
const ids = new Set();
const visualSlugs = new Set();
const videoSlugs = new Set();
let checkedCount = 0;

for (const file of files) {
  const catalog = JSON.parse(await readFile(path.join(root, file), 'utf8'));
  if (!Number.isInteger(catalog.grade) || catalog.grade < 1 || catalog.grade > 12) {
    errors.push(`${file}: grade không hợp lệ`);
    continue;
  }
  if (bandArg && !bandGrades[bandArg].has(catalog.grade)) {
    continue;
  }
  checkedCount += 1;

  if (catalog.visuals.length < 6) {
    errors.push(`${file}: cần >= 6 visuals, hiện có ${catalog.visuals.length}`);
  }
  if (catalog.videos.length < 5) {
    errors.push(`${file}: cần >= 5 videos, hiện có ${catalog.videos.length}`);
  }
  if (catalog.labIds.length < 1) {
    errors.push(`${file}: cần >= 1 labId`);
  }
  if (catalog.games.length < 3) {
    errors.push(`${file}: cần >= 3 games, hiện có ${catalog.games.length}`);
  }

  for (const item of [...catalog.visuals, ...catalog.videos, ...catalog.games]) {
    if (ids.has(item.id)) errors.push(`${file}: id trùng ${item.id}`);
    ids.add(item.id);
  }

  for (const labId of catalog.labIds) {
    if (!knownLabIds.has(labId)) errors.push(`${file}: labId chưa đăng ký ${labId}`);
  }

  if (catalog.labChapters && typeof catalog.labChapters === 'object') {
    const chapterSet = new Set(catalog.chapters ?? []);
    for (const labId of catalog.labIds) {
      const mapped = catalog.labChapters[labId];
      if (!mapped) {
        errors.push(`${file}: labChapters thiếu mapping cho labId ${labId}`);
      } else if (!chapterSet.has(mapped)) {
        errors.push(`${file}: labChapters[${labId}] không thuộc chapters (${mapped})`);
      }
    }
  }

  for (const item of catalog.visuals) {
    if (visualSlugs.has(item.slug)) errors.push(`${file}: slug hình minh họa trùng ${item.slug}`);
    visualSlugs.add(item.slug);
    if (!Array.isArray(item.hotspots) || item.hotspots.length < 2) {
      errors.push(`${file}: hình ${item.id} cần >= 2 hotspots`);
    }
    for (const hotspot of item.hotspots ?? []) {
      if (hotspot.xPct < 0 || hotspot.xPct > 100 || hotspot.yPct < 0 || hotspot.yPct > 100) {
        errors.push(`${file}: hotspot ngoài phạm vi trong ${item.id}`);
      }
    }
    if (catalog.grade <= 5) {
      if (
        !item.relatedLessonSlug ||
        !primaryLessonSlugs.get(catalog.grade)?.has(item.relatedLessonSlug)
      ) {
        errors.push(
          `${file}: relatedLessonSlug không hợp lệ ở visual ${item.id}: ${item.relatedLessonSlug}`,
        );
      }
    }
  }

  for (const item of catalog.videos) {
    if (videoSlugs.has(item.slug)) errors.push(`${file}: slug video trùng ${item.slug}`);
    videoSlugs.add(item.slug);
    if (item.sourceId === 'demo' || !item.sourceId) {
      errors.push(`${file}: sourceId video không hợp lệ (${item.id})`);
    }
    if (!Array.isArray(item.chapters) || item.chapters.length < 2) {
      errors.push(`${file}: video ${item.id} cần >= 2 mốc thời gian`);
    }
    if (!Array.isArray(item.checkpoints) || item.checkpoints.length < 2) {
      errors.push(`${file}: video ${item.id} cần >= 2 câu hỏi checkpoint`);
    }
    for (const question of item.checkpoints ?? []) {
      if (
        !Array.isArray(question.options) ||
        question.options.length < 2 ||
        !Number.isInteger(question.correct) ||
        question.correct < 0 ||
        question.correct >= question.options.length
      ) {
        errors.push(`${file}: đáp án checkpoint không hợp lệ trong ${item.id}`);
      }
    }
    if (item.relatedLabSlug && !knownLabSlugs.has(item.relatedLabSlug)) {
      errors.push(`${file}: relatedLabSlug không tồn tại (${item.relatedLabSlug})`);
    }
    if (catalog.grade <= 5) {
      if (
        !item.relatedLessonSlug ||
        !primaryLessonSlugs.get(catalog.grade)?.has(item.relatedLessonSlug)
      ) {
        errors.push(
          `${file}: relatedLessonSlug không hợp lệ ở video ${item.id}: ${item.relatedLessonSlug}`,
        );
      }
    }
  }
}

if (files.length !== 12) errors.push(`Cần 12 catalog, hiện có ${files.length}`);
if (bandArg && checkedCount !== bandGrades[bandArg].size) {
  errors.push(`Band ${bandArg} cần ${bandGrades[bandArg].size} lớp, chỉ kiểm được ${checkedCount}`);
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`audit-kham-pha: OK (${checkedCount} lớp${bandArg ? `, band ${bandArg}` : ''})`);
}

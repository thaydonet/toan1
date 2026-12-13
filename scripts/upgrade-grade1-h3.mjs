import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const file = resolve(root, 'apps/web/src/data/hoc-toan/math1.json');
const catalog = JSON.parse(await readFile(file, 'utf8'));
const manipulativeByChapter = [
  ['counting-board', 'Khám phá đếm và tách-gộp số', { count: 4, max: 10 }],
  ['geometry-area', 'Khám phá hình phẳng', { length: 4, width: 3 }],
  ['number-line', 'Khám phá phép cộng và phép trừ trên tia số', { min: 0, max: 10, value: 3 }],
  ['solid-3d-net', 'Khám phá hình khối', {}],
  ['counting-board', 'Ôn tập số và phép tính', { count: 5, max: 10 }],
  ['base-ten-blocks', 'Khám phá chục và đơn vị', { value: 25 }],
  ['measurement-scale', 'Khám phá độ dài', { value: 5 }],
  ['vertical-arithmetic', 'Khám phá đặt tính', { a: 24, b: 13 }],
  ['clock-calendar', 'Khám phá thời gian', { hour: 8 }],
  ['number-line', 'Ôn tập cuối năm', { min: 0, max: 100, value: 10 }],
];
const visualByChapter = [
  ['ten-frame', { count: 5 }, 'Khung 10 ô giúp em nhìn và đếm số lượng.'],
  ['shape', {}, 'Các hình phẳng quen thuộc trong cuộc sống.'],
  ['number-line', { min: 0, max: 10, value: 4 }, 'Tia số minh họa các bước nhảy.'],
  ['solid', {}, 'Hình khối quanh em.'],
  ['ten-frame', { count: 6 }, 'Cùng ôn lại kiến thức học kì 1.'],
  ['place-value', { value: 25 }, 'Số gồm các chục và đơn vị.'],
  ['ruler', { value: 5 }, 'Đọc số đo trên thước.'],
  ['place-value', { value: 42 }, 'Đặt các chữ số đúng hàng.'],
  ['clock-face', { hour: 8 }, 'Mặt đồng hồ chỉ giờ đúng.'],
  ['number-line', { min: 0, max: 100, value: 50 }, 'Ôn tập các số đến 100.'],
];
const skillTitles = [
  ['Nhận biết và biểu diễn', 'Đếm, đọc, viết và biểu diễn số bằng đồ vật hoặc hình ảnh.'],
  ['Nhận dạng hình', 'Quan sát đặc điểm để nhận biết và gọi đúng tên hình.'],
  ['Thực hiện phép tính', 'Gộp, bớt hoặc nhảy bước để tìm kết quả phép tính.'],
  ['Quan sát không gian', 'Nhận biết hình khối và vị trí của đồ vật.'],
  ['Tổng hợp kiến thức', 'Kết nối số, phép tính và hình học đã học.'],
  ['Cấu tạo số', 'Phân tích số theo chục và đơn vị.'],
  ['Đo và so sánh', 'Đặt thước đúng cách, đọc số đo và so sánh độ dài.'],
  ['Đặt tính', 'Viết các chữ số thẳng cột rồi tính theo từng hàng.'],
  ['Xem giờ', 'Đọc giờ đúng trên đồng hồ và nhận biết ngày trong tuần.'],
  ['Vận dụng tổng hợp', 'Chọn cách giải phù hợp cho tình huống quen thuộc.'],
];

function questionFrom(source, lesson, index, role) {
  return {
    ...source,
    id: `${lesson.slug}-q${index + 1}`,
    skillId: lesson.skills[index % lesson.skills.length].id,
    role,
    difficulty: index % 3 === 0 ? 'basic' : index % 3 === 1 ? 'standard' : 'challenge',
    questionType: 'mcq',
  };
}

for (let chapterIndex = 0; chapterIndex < catalog.chapters.length; chapterIndex += 1) {
  const chapter = catalog.chapters[chapterIndex];
  const [manipulativeId, manipulativeTitle, initialConfig] = manipulativeByChapter[chapterIndex];
  const [preset, visualParams, caption] = visualByChapter[chapterIndex];
  for (const lesson of chapter.lessons) {
    lesson.ageBand = 'early';
    lesson.visual = {
      kind: 'svg-preset',
      preset,
      params: visualParams,
      caption,
      alt: `${lesson.title}: hình minh họa trực quan`,
    };
    lesson.manipulative = {
      id: manipulativeId,
      title: manipulativeTitle,
      prompt: `Hãy thao tác để khám phá bài ${lesson.title}.`,
      initialConfig,
      tasks: [
        'Quan sát hình minh họa.',
        'Thử thay đổi số lượng hoặc vị trí.',
        'Nói lại điều em phát hiện.',
      ],
    };
    lesson.generatorIds =
      chapterIndex === 2 || chapterIndex === 7 ? ['g1-add-10', 'g1-sub-10'] : ['g1-add-10'];
    lesson.summaryCard = lesson.objectives.slice(0, 3);
    lesson.ttsSummary = `${lesson.title}. ${lesson.objectives.join(' ')}`;
    const skillId = `${lesson.slug}-skill-2`;
    const skillPair = skillTitles[chapterIndex];
    if (!lesson.skills.some((skill) => skill.id === skillId)) {
      lesson.skills.push({
        id: skillId,
        title: skillPair[0],
        method: skillPair[1],
        examples: [
          {
            question: 'Em hãy giải thích cách làm bằng hình hoặc lời nói.',
            solution: 'Quan sát, thao tác từng bước và kiểm tra lại kết quả.',
          },
        ],
      });
    }
    const original = lesson.questions.map((question) => ({ ...question }));
    lesson.questions = original.map((question, index) =>
      questionFrom(question, lesson, index, index < 3 ? 'practice' : 'check'),
    );
    let next = lesson.questions.length;
    while (lesson.questions.length < 10) {
      const source = original[next % original.length];
      lesson.questions.push(
        questionFrom(
          {
            ...source,
            prompt: `${source.prompt} Hãy chọn lại đáp án đúng.`,
            explanation: `${source.explanation} Em hãy kiểm tra bằng cách đếm hoặc thao tác trực quan.`,
          },
          lesson,
          next,
          next < 5 ? 'practice' : 'check',
        ),
      );
      next += 1;
    }
  }
  const reviewLessons = chapter.lessons;
  const reviewQuestions = reviewLessons
    .flatMap((lesson) => lesson.questions.slice(0, 2))
    .slice(0, 12)
    .map((question, index) => ({
      ...question,
      id: `${chapter.slug}-review-q${index + 1}`,
      role: 'check',
    }));
  chapter.review = {
    ageBand: 'early',
    slug: `${chapter.slug}-review`,
    title: `Ôn tập ${chapter.title}`,
    number: 0,
    prerequisites: `Em đã học các bài trong chủ đề ${chapter.title}.`,
    objectives: [
      `Hệ thống hóa kiến thức ${chapter.title}.`,
      'Vận dụng kiến thức để trả lời câu hỏi tổng hợp.',
    ],
    duration: 15,
    theory: [
      `Ghi nhớ các ý chính của chủ đề ${chapter.title}.`,
      'Đọc kĩ đề, thao tác bằng hình ảnh rồi chọn đáp án.',
    ],
    skills: [
      {
        id: `${chapter.slug}-review-skill`,
        title: 'Ôn tập tổng hợp',
        method: 'Làm từng câu, giải thích vì sao chọn đáp án.',
        examples: [],
      },
    ],
    questions: reviewQuestions,
    visual: {
      kind: 'svg-preset',
      preset,
      params: visualParams,
      caption: `Sơ đồ ôn tập ${chapter.title}.`,
      alt: `Hình ôn tập ${chapter.title}`,
    },
    manipulative: {
      id: manipulativeId,
      title: manipulativeTitle,
      prompt: 'Hãy dùng học cụ để ôn lại chủ đề.',
      initialConfig,
      tasks: ['Ôn lại một kiến thức.', 'Tự tạo một ví dụ.', 'Kiểm tra đáp án.'],
    },
    summaryCard: [`Nắm các ý chính của ${chapter.title}.`],
    ttsSummary: `Ôn tập ${chapter.title}.`,
  };
}

function pickExamQuestionIds(chapterIndexes, count = 10) {
  const lessons = chapterIndexes.flatMap((index) => catalog.chapters[index].lessons);
  const ids = [];
  let round = 0;
  while (ids.length < count) {
    let added = false;
    for (const lesson of lessons) {
      const question = lesson.questions[round];
      if (!question) continue;
      ids.push(question.id);
      added = true;
      if (ids.length === count) break;
    }
    if (!added) break;
    round += 1;
  }
  if (ids.length < count) throw new Error('Không đủ câu hỏi để tạo đề định kì Lớp 1');
  return ids;
}

catalog.periodicExams = [
  {
    slug: 'lop-1-giua-hoc-ki-1',
    title: 'Đề ôn Giữa học kì 1',
    scope: 'Chủ đề 1 – 3: Các số từ 0 đến 10, hình phẳng và phép cộng trừ trong phạm vi 10',
    duration: 30,
    questionIds: pickExamQuestionIds([0, 1, 2]),
  },
  {
    slug: 'lop-1-cuoi-hoc-ki-1',
    title: 'Đề ôn Cuối học kì 1',
    scope:
      'Chủ đề 1 – 5: Số đến 10, phép cộng trừ phạm vi 10, hình phẳng, hình khối và ôn tập học kì 1',
    duration: 35,
    questionIds: pickExamQuestionIds([0, 1, 2, 3, 4]),
  },
  {
    slug: 'lop-1-giua-hoc-ki-2',
    title: 'Đề ôn Giữa học kì 2',
    scope: 'Chủ đề 6 – 8: Các số đến 100, đo độ dài và phép cộng trừ không nhớ trong phạm vi 100',
    duration: 35,
    questionIds: pickExamQuestionIds([5, 6, 7]),
  },
  {
    slug: 'lop-1-cuoi-nam',
    title: 'Đề ôn Cuối năm',
    scope: 'Chủ đề 6 – 10: Số đến 100, độ dài, cộng trừ phạm vi 100, thời gian và ôn tập cuối năm',
    duration: 40,
    questionIds: pickExamQuestionIds([5, 6, 7, 8, 9]),
  },
];

catalog.version = 2;
await writeFile(file, `${JSON.stringify(catalog, null, 2)}\n`, 'utf8');
console.log(
  `Đã nâng cấp Lớp 1: ${catalog.chapters.flatMap((chapter) => chapter.lessons).length} bài, ${catalog.chapters.length} review.`,
);

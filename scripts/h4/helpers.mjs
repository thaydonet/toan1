/* Tiện ích dùng chung cho script nâng cấp dữ liệu Lớp 2 (Sprint H4). */

export function makeRng(seed) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const int = (rng, min, max) => min + Math.floor(rng() * (max - min + 1));
export const pick = (rng, items) => items[Math.floor(rng() * items.length)];

export function shuffle(rng, items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function numSpec(prompt, answer, explanation, extras = []) {
  const out = [];
  const push = (value) => {
    const n = Number(value);
    if (!Number.isFinite(n) || n < 0 || n === answer) return;
    const text = String(value);
    if (!out.includes(text)) out.push(text);
  };
  extras.forEach(push);
  for (const delta of [1, -1, 2, -2, 10, -10, 5, -5, 3, 20, 100]) {
    if (out.length >= 3) break;
    push(answer + delta);
  }
  return { prompt, answer: String(answer), distractors: out.slice(0, 3), explanation };
}

export function textSpec(prompt, answer, distractors, explanation) {
  const out = [];
  for (const item of distractors) {
    const text = String(item);
    if (text !== String(answer) && !out.includes(text)) out.push(text);
  }
  return { prompt, answer: String(answer), distractors: out.slice(0, 3), explanation };
}

export function toQuestion(id, skillId, spec, rng, difficulty, role) {
  const answer = String(spec.answer);
  const options = [answer];
  for (const item of spec.distractors) {
    const text = String(item);
    if (!options.includes(text)) options.push(text);
  }
  if (options.length < 2) throw new Error(`Câu ${id} không đủ lựa chọn`);
  const shuffled = shuffle(rng, options);
  const correct = shuffled.indexOf(answer);
  if (correct < 0) throw new Error(`Câu ${id} mất đáp án đúng`);
  return {
    id,
    skillId,
    prompt: spec.prompt,
    options: shuffled,
    correct,
    explanation: spec.explanation,
    questionType: 'mcq',
    difficulty,
    role,
  };
}

export const formatThousands = (value) => String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

const DIGITS = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];

export function readThreeDigit(n) {
  const h = Math.floor(n / 100);
  const t = Math.floor((n % 100) / 10);
  const u = n % 10;
  let text = `${DIGITS[h]} trăm`;
  if (t === 0 && u === 0) return text;
  if (t === 0) return `${text} linh ${DIGITS[u]}`;
  if (t === 1) text += ' mười';
  else text += ` ${DIGITS[t]} mươi`;
  if (u === 1 && t > 1) text += ' mốt';
  else if (u === 5) text += ' lăm';
  else if (u > 0) text += ` ${DIGITS[u]}`;
  return text;
}

export function deepClean(node) {
  if (typeof node === 'string') return node.replace(/\*\*/g, '').replace(/`/g, '');
  if (Array.isArray(node)) return node.map((item) => deepClean(item));
  if (node && typeof node === 'object') {
    for (const key of Object.keys(node)) node[key] = deepClean(node[key]);
  }
  return node;
}

/**
 * ExamSession.tsx — Hệ thống thi & kiểm tra Toán THCS
 *
 * Tính năng:
 *  - Chế độ luyện tập: xem đáp án ngay sau mỗi câu
 *  - Chế độ thi thật: ẩn đáp án đến khi nộp bài
 *  - Timer đếm ngược, cảnh báo màu, tự nộp khi hết giờ
 *  - Minimap câu hỏi: nhảy đến câu bất kỳ
 *  - Màn hình kết quả chi tiết
 *  - Lưu lịch sử vào localStorage
 *  - Nút in đề (window.print)
 */
import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { evaluate } from 'mathjs/number';
import 'katex/dist/katex.min.css';
import LatexText from './LatexText';

// ─── Types ──────────────────────────────────────────────────────────────────

export interface ExamQuestion {
  type: 'mcq' | 'msq' | 'sa' | 'tl';
  question: string;
  option_a?: string;
  option_b?: string;
  option_c?: string;
  option_d?: string;
  correct_option: string;
  explanation?: string;
  difficulty_level?: 'easy' | 'medium' | 'hard';
  is_dynamic?: boolean;
  topic?: string;
}

export interface ExamConfig {
  totalTime: number;        // giây, 0 = không giới hạn
  mode: 'practice' | 'exam'; // practice = xem đáp án ngay; exam = ẩn đến khi nộp
  difficultyFilter: 'all' | 'easy' | 'medium' | 'hard';
  storageKey?: string;      // key lưu lịch sử localStorage
  
  selectionMode: 'random' | 'custom';
  maxQuestions: number;     // 0 = tất cả (cho chế độ random)
  customDistribution: { mcq: number; msq: number; sa: number; tl: number }; // cho chế độ tuỳ chỉnh
}

interface Props {
  questions: ExamQuestion[];
  lessonTitle: string;
  config: ExamConfig;
  onExit?: () => void;
}

// ─── Dynamic question engine (copy từ QuizSession) ──────────────────────────

type VarMap = Record<string, number>;

function randInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
function pickFrom(arr: number[]) {
  return arr[Math.floor(Math.random() * arr.length)];
}
const makeTokenRe = () => /!([a-zA-Z][a-zA-Z0-9]*)(#-?\d+)?(:\-?\d+:\-?\d+)?(\([^!)]+\))?!/g;

function generateVars(text: string): VarMap {
  const vars: VarMap = {};
  const re = makeTokenRe();
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const name = m[1];
    if (name in vars) continue;
    const flag = m[2];
    const range = m[3];
    const list = m[4];
    const noZero = flag === '#0';
    const flagNum = flag ? parseInt(flag.slice(1), 10) : NaN;
    if (list) {
      const nums = list.replace(/[()]/g, '').split(',').map(Number).filter(n => !isNaN(n));
      vars[name] = pickFrom(nums);
    } else if (range) {
      const parts = range.split(':').filter(Boolean).map(Number);
      let min = parts[0] ?? -10, max = parts[1] ?? 10;
      let v: number;
      do { v = randInt(min, max); } while (noZero && v === 0);
      vars[name] = v;
    } else if (!isNaN(flagNum) && flagNum > 0) {
      vars[name] = randInt(1, flagNum);
    } else if (!isNaN(flagNum) && flagNum < 0) {
      vars[name] = randInt(flagNum, -1);
    } else {
      let v: number;
      do { v = randInt(-10, 10); } while (noZero && v === 0);
      vars[name] = v;
    }
  }
  return vars;
}

function gcd(a: number, b: number): number {
  a = Math.abs(a); b = Math.abs(b);
  while (b) { [a, b] = [b, a % b]; }
  return a;
}
function lcm(a: number, b: number): number {
  return a === 0 || b === 0 ? 0 : Math.abs(a * b) / gcd(a, b);
}
function sumDigits(n: number): number {
  return String(Math.abs(Math.round(n))).split('').reduce((s, d) => s + Number(d), 0);
}
function abs(n: number): number { return Math.abs(n); }

const mathScope = {
  gcd, lcm, sumDigits, abs,
  Math: { min: Math.min, max: Math.max, sqrt: Math.sqrt, floor: Math.floor, ceil: Math.ceil, round: Math.round, abs: Math.abs, pow: Math.pow },
};

function fixSignedNumbers(text: string): string {
  return text.replace(/\+\s*-(\d)/g, '-$1').replace(/\-\s*-(\d)/g, '+$1');
}

function translatePy(e: string): string {
  return e
    .replace(/\(([^()]*)\s+if\s+hasattr\(__import__\('math'\),\s*'lcm'\)\s+else\s+\(([^()]*(?:\([^()]*\)[^()]*)*)\)\)/, '$1')
    .replace(/__import__\('math'\)\./g, '')
    .replace(/sum\(\[int\(d\)\s+for\s+d\s+in\s+str\(([^()]*)\)\]\)/g, 'sumDigits($1)')
    .replace(/(-?\d+(?:\.\d+)?)\s*\/\/\s*(-?\d+(?:\.\d+)?)/g, 'Math.floor(($1) / ($2))')
    .replace(/\*\*/g, '^')
    .replace(/\&\&/g, ' and ')
    .replace(/\|\|/g, ' or ');
}

function evalExpr(expr: string, vars: VarMap): number {
  let e = expr;
  e = e.replace(makeTokenRe(), (_: string, name: string) => (name in vars ? String(vars[name]) : `!${name}!`));
  e = fixSignedNumbers(e);
  e = translatePy(e);
  try {
    const val = evaluate(e, mathScope);
    return typeof val === 'number' && !isNaN(val) ? val : NaN;
  } catch { return NaN; }
}

function fmt(n: number): string {
  if (!isFinite(n)) return '?';
  return Number.isInteger(n) ? String(n) : parseFloat(n.toFixed(6)).toString();
}

function applyVars(text: string, vars: VarMap): string {
  if (!text) return text;
  text = text.replace(makeTokenRe(), (_, name) => name in vars ? String(vars[name]) : `!${name}!`);
  text = text.replace(/\{tinh:\s*([^}]+)\}/g, (_, expr) => fmt(evalExpr(expr, vars)));
  text = text.replace(/!tinh:\s*([^!]+)!/g, (_, expr) => fmt(evalExpr(expr, vars)));
  text = text.replace(/iff\(([^,]+),([^,]+),([^)]+)\)/g, (_, cond, t, f) => {
    try {
      let c = cond;
      c = c.replace(makeTokenRe(), (_: string, name: string) => (name in vars ? String(vars[name]) : `!${name}!`));
      c = fixSignedNumbers(c);
      c = translatePy(c);
      const result = evaluate(c, mathScope);
      return result ? t.trim() : f.trim();
    } catch { return t.trim(); }
  });
  text = fixSignedNumbers(text);
  return text;
}

function shuffleArray<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ─── Normalised question ─────────────────────────────────────────────────────

interface NormQ {
  type: 'mcq' | 'msq' | 'sa' | 'tl';
  question: string;
  options: { key: string; label: string }[];
  correctKeys: string[];
  explanation: string;
  difficulty: string;
  isDynamic: boolean;
  topic: string;
  vars: VarMap;
}

function normaliseQ(q: ExamQuestion): NormQ {
  const rawText = q.question + (q.option_a ?? '') + (q.option_b ?? '') + (q.option_c ?? '') + (q.option_d ?? '') + (q.explanation ?? '') + (q.correct_option ?? '');
  let vars: VarMap = q.is_dynamic ? generateVars(rawText) : {};
  const apply = (t?: string) => (t ? applyVars(t, vars) : '');

  const optKeys = ['A', 'B', 'C', 'D'] as const;
  const rawOpts = [q.option_a, q.option_b, q.option_c, q.option_d];

  if (q.is_dynamic && (q.type === 'mcq' || q.type === 'msq')) {
    const unresolvedRe = /!([a-zA-Z][a-zA-Z0-9]*)(#-?\d+)?(:\-?\d+:\-?\d+)?(\([^!)]+\))?!/;
    for (let attempt = 0; attempt < 30; attempt++) {
      vars = generateVars(rawText);
      const labels = rawOpts.map(o => (o ? applyVars(o, vars) : ''));
      const present = labels.filter(l => l !== '');
      if (present.some(l => l.includes('?') || unresolvedRe.test(l))) continue;
      if (present.length <= 1 || new Set(present).size === present.length) break;
    }
  }

  const options = optKeys
    .map((k, i) => rawOpts[i] !== undefined ? { key: k, label: apply(rawOpts[i]) } : null)
    .filter(Boolean) as { key: string; label: string }[];

  const correctRaw = apply(q.correct_option)?.trim() ?? '';
  const correctKeys = correctRaw.split(',').map(s => s.trim()).filter(Boolean);

  return {
    type: q.type ?? 'mcq',
    question: apply(q.question),
    options,
    correctKeys,
    explanation: apply(q.explanation),
    difficulty: q.difficulty_level ?? 'medium',
    isDynamic: q.is_dynamic ?? false,
    topic: q.topic ?? '',
    vars,
  };
}

// ─── History helpers ─────────────────────────────────────────────────────────

interface HistoryEntry {
  date: string;
  score: number;
  total: number;
  timeTaken: number; // giây
  mode: string;
}

function loadHistory(key: string): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(`exam_history_${key}`);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function saveHistory(key: string, entry: HistoryEntry) {
  try {
    const hist = loadHistory(key);
    hist.unshift(entry);
    localStorage.setItem(`exam_history_${key}`, JSON.stringify(hist.slice(0, 10)));
  } catch { /* ignore */ }
}

// ─── Timer display ───────────────────────────────────────────────────────────

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

// ─── Difficulty helpers ──────────────────────────────────────────────────────

const diffLabel: Record<string, string> = { easy: 'Dễ', medium: 'TB', hard: 'Khó' };
const diffColor: Record<string, string> = { easy: '#22c55e', medium: '#f59e0b', hard: '#ef4444' };

// ─── Main Component ──────────────────────────────────────────────────────────

export default function ExamSession({ questions, lessonTitle, config, onExit }: Props) {
  const [minimapOpen, setMinimapOpen] = useState(false);
  // ── Prepare questions ──────────────────────────────────────────────────────
  const normed: NormQ[] = useMemo(() => {
    let filtered = questions;
    if (config.difficultyFilter !== 'all') {
      filtered = questions.filter(q => q.difficulty_level === config.difficultyFilter);
    }
    
    let selected: ExamQuestion[] = [];
    
    if (config.selectionMode === 'custom') {
      const getRand = (type: string, count: number) => {
        const pool = shuffleArray(filtered.filter(q => (q.type || 'mcq') === type));
        return count > 0 ? pool.slice(0, count) : [];
      };
      selected = [
        ...getRand('mcq', config.customDistribution.mcq),
        ...getRand('msq', config.customDistribution.msq),
        ...getRand('sa', config.customDistribution.sa),
        ...getRand('tl', config.customDistribution.tl)
      ];
    } else {
      // Random mode: maxQuestions, 70% MCQ
      const totalRequested = config.maxQuestions > 0 ? config.maxQuestions : filtered.length;
      if (config.maxQuestions > 0) {
        const mcqTarget = Math.round(totalRequested * 0.7);
        const restTarget = totalRequested - mcqTarget;
        
        const mcqPool = shuffleArray(filtered.filter(q => (q.type || 'mcq') === 'mcq'));
        const restPool = shuffleArray(filtered.filter(q => (q.type || 'mcq') !== 'mcq'));
        
        let actualMcq = mcqPool.slice(0, mcqTarget);
        let actualRest = restPool.slice(0, restTarget);
        
        // Bù đắp nếu thiếu
        if (actualMcq.length < mcqTarget) {
          const shortage = mcqTarget - actualMcq.length;
          actualRest = restPool.slice(0, restTarget + shortage);
        }
        if (actualRest.length < restTarget) {
           const shortage = restTarget - actualRest.length;
           actualMcq = mcqPool.slice(0, mcqTarget + shortage);
        }
        
        selected = [...actualMcq, ...actualRest].slice(0, totalRequested);
      } else {
        selected = shuffleArray(filtered);
      }
    }
    
    // Sắp xếp lại theo thứ tự loại câu: mcq -> msq -> sa -> tl
    const typeOrder: Record<string, number> = { mcq: 1, msq: 2, sa: 3, tl: 4 };
    selected.sort((a, b) => (typeOrder[a.type || 'mcq'] || 99) - (typeOrder[b.type || 'mcq'] || 99));
    
    return selected.map(normaliseQ);
  }, [questions, config]);

  // ── State ──────────────────────────────────────────────────────────────────
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [msqPending, setMsqPending] = useState<Record<number, Set<string>>>({});
  const [msqChecked, setMsqChecked] = useState<Set<number>>(new Set());
  const [saInput, setSaInput] = useState('');
  const [showResult, setShowResult] = useState(false);
  const [timeLeft, setTimeLeft] = useState(config.totalTime);
  const [timeTaken, setTimeTaken] = useState(0);
  const [examStartTime] = useState(() => Date.now());
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [submittedByTimer, setSubmittedByTimer] = useState(false);

  const total = normed.length;
  const q = normed[current];
  const answered = current in answers;
  const userAns = answers[current] ?? '';
  const msqPendingCurrent = msqPending[current] ?? new Set<string>();
  const isPractice = config.mode === 'practice';

  // ── Timer ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (config.totalTime === 0 || showResult) return;
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current!);
          setSubmittedByTimer(true);
          setTimeTaken(config.totalTime);
          setShowResult(true);
          return 0;
        }
        return prev - 1;
      });
      setTimeTaken(Math.floor((Date.now() - examStartTime) / 1000));
    }, 1000);
    return () => clearInterval(timerRef.current!);
  }, [config.totalTime, showResult, examStartTime]);

  useEffect(() => { setSaInput(''); }, [current]);

  // ── Scoring ────────────────────────────────────────────────────────────────
  const isCorrect = useCallback((idx: number, ans: string): boolean => {
    const nq = normed[idx];
    if (!ans) return false;
    if (nq.type === 'tl') return true;
    if (nq.type === 'sa') {
      const correct = nq.correctKeys[0] ?? '';
      return ans.trim().toLowerCase() === correct.toLowerCase() ||
        (parseFloat(ans) === parseFloat(correct) && !isNaN(parseFloat(ans)));
    }
    if (nq.type === 'msq') {
      const userSet = new Set(ans.split(',').filter(Boolean));
      const corrSet = new Set(nq.correctKeys);
      return userSet.size === corrSet.size && [...userSet].every(k => corrSet.has(k));
    }
    return ans === nq.correctKeys[0];
  }, [normed]);

  const score = Object.entries(answers).filter(([i, a]) => isCorrect(Number(i), a)).length;

  // ── Submit / Next ──────────────────────────────────────────────────────────
  const selectMCQ = useCallback((key: string) => {
    if (answered) return;
    setAnswers(prev => ({ ...prev, [current]: key }));
  }, [answered, current]);

  const toggleMSQ = useCallback((key: string) => {
    if (msqChecked.has(current)) return;
    setMsqPending(prev => {
      const cur = new Set(prev[current] ?? []);
      if (cur.has(key)) cur.delete(key); else cur.add(key);
      return { ...prev, [current]: cur };
    });
  }, [current, msqChecked]);

  const submitMSQ = useCallback(() => {
    setAnswers(prev => {
      const pending = msqPending[current] ?? new Set<string>();
      const val = [...pending].sort().join(',') || '__skip__';
      return { ...prev, [current]: val };
    });
    setMsqChecked(prev => { const s = new Set(prev); s.add(current); return s; });
  }, [current, msqPending]);

  const submitSA = useCallback(() => {
    if (answered) return;
    setAnswers(prev => ({ ...prev, [current]: saInput.trim() }));
  }, [answered, current, saInput]);

  const submitTL = useCallback(() => {
    if (answered) return;
    setAnswers(prev => ({ ...prev, [current]: '__tl__' }));
  }, [answered, current]);

  const handleNext = () => {
    if (current < total - 1) { setCurrent(c => c + 1); setSaInput(''); }
    else handleSubmitExam();
  };

  const handleSubmitExam = () => {
    clearInterval(timerRef.current!);
    const taken = Math.floor((Date.now() - examStartTime) / 1000);
    setTimeTaken(taken);
    setShowResult(true);
    // Lưu lịch sử
    if (config.storageKey) {
      saveHistory(config.storageKey, {
        date: new Date().toLocaleDateString('vi-VN'),
        score,
        total,
        timeTaken: taken,
        mode: config.mode,
      });
    }
  };

  const resetExam = () => {
    setCurrent(0);
    setAnswers({});
    setMsqPending({});
    setMsqChecked(new Set());
    setSaInput('');
    setShowResult(false);
    setTimeLeft(config.totalTime);
    setSubmittedByTimer(false);
  };

  // ── Timer color ────────────────────────────────────────────────────────────
  const timerColor = config.totalTime > 0
    ? timeLeft <= 60 ? '#ef4444'
      : timeLeft <= config.totalTime * 0.3 ? '#f59e0b'
        : '#22c55e'
    : '#64748b';

  // ─── RESULT SCREEN ─────────────────────────────────────────────────────────
  if (showResult) {
    const pct = Math.round((score / total) * 100);
    const badge = pct === 100 ? 'perfect' : pct >= 70 ? 'good' : pct >= 50 ? 'fair' : 'poor';
    const emoji = pct === 100 ? '🏆' : pct >= 70 ? '⭐' : pct >= 50 ? '📚' : '💡';
    const msg = pct === 100 ? 'Xuất sắc! Hoàn thành tất cả câu hỏi!'
      : pct >= 70 ? 'Giỏi lắm! Hãy ôn lại phần còn sai.'
        : pct >= 50 ? 'Cố gắng thêm nhé! Xem lại lý thuyết.'
          : 'Hãy đọc lại bài và thử lại nhé!';

    // Phân tích theo độ khó
    const byDiff = { easy: { total: 0, correct: 0 }, medium: { total: 0, correct: 0 }, hard: { total: 0, correct: 0 } };
    normed.forEach((nq, i) => {
      const d = nq.difficulty as 'easy' | 'medium' | 'hard';
      if (!byDiff[d]) return;
      byDiff[d].total++;
      if (isCorrect(i, answers[i] ?? '')) byDiff[d].correct++;
    });

    return (
      <div className="exam-result">
        {submittedByTimer && (
          <div style={{ textAlign: 'center', background: '#fef3c7', border: '2px solid #fcd34d', borderRadius: 12, padding: '0.75rem 1rem', marginBottom: '1.5rem', color: '#92400e', fontWeight: 600 }}>
            ⏰ Hết giờ! Bài thi đã được tự động nộp.
          </div>
        )}

        {/* Score */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{ fontSize: '3.5rem', marginBottom: '.4rem' }}>{emoji}</div>
          <h2 style={{ margin: '0 0 .5rem', color: '#1e293b' }}>Kết quả bài thi</h2>
          <p style={{ color: '#64748b', margin: '0 0 1rem' }}>{lessonTitle}</p>
          <div className={`score-badge ${badge}`} style={{ display: 'inline-block', fontSize: '1.3rem', padding: '.5rem 2rem', margin: '0 auto .5rem' }}>
            {score}/{total} câu đúng ({pct}%)
          </div>
          <div style={{ color: '#64748b', fontSize: '.9rem' }}>
            ⏱ Thời gian: {formatTime(timeTaken)} | Chế độ: {config.mode === 'practice' ? 'Luyện tập' : 'Thi thật'}
          </div>
          <p style={{ color: '#475569', marginTop: '.75rem', marginBottom: 0 }}>{msg}</p>
        </div>

        {/* Phân tích theo độ khó */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '1rem', marginBottom: '2rem' }}>
          {(['easy', 'medium', 'hard'] as const).map(d => byDiff[d].total > 0 && (
            <div key={d} style={{ textAlign: 'center', padding: '.75rem', borderRadius: 10, background: diffColor[d] + '15', border: `2px solid ${diffColor[d]}33` }}>
              <div style={{ fontWeight: 700, color: diffColor[d], fontSize: '.85rem' }}>{diffLabel[d]}</div>
              <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#1e293b' }}>{byDiff[d].correct}/{byDiff[d].total}</div>
            </div>
          ))}
        </div>

        {/* Chi tiết từng câu */}
        <h3 style={{ fontSize: '1rem', color: '#1e293b', marginBottom: '1rem', borderBottom: '2px solid #e2e8f0', paddingBottom: '.5rem' }}>
          📋 Chi tiết từng câu
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '.5rem', marginBottom: '2rem' }}>
          {normed.map((nq, i) => {
            const a = answers[i];
            const ok = isCorrect(i, a ?? '');
            const isTL = nq.type === 'tl';
            return (
              <div key={i} style={{
                padding: '.7rem 1rem', borderRadius: 8,
                background: !a ? '#f8fafc' : isTL ? '#dbeafe' : ok ? '#dcfce7' : '#fee2e2',
                border: `1px solid ${!a ? '#e2e8f0' : isTL ? '#bfdbfe' : ok ? '#bbf7d0' : '#fecaca'}`,
              }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '.5rem' }}>
                  <span style={{ fontSize: '.9rem', flexShrink: 0 }}>
                    {!a ? '⬜' : isTL ? '📝' : ok ? '✅' : '❌'}
                  </span>
                  <div style={{ flex: 1 }}>
                    <span style={{ fontSize: '.8rem', color: '#64748b', fontWeight: 600 }}>
                      Câu {i + 1}
                      {nq.difficulty && <span style={{ marginLeft: '.4rem', color: diffColor[nq.difficulty] }}>• {diffLabel[nq.difficulty]}</span>}
                    </span>
                    <div style={{ fontSize: '.95rem', color: '#1e293b', marginTop: '.4rem', marginBottom: '.6rem' }}>
                      <LatexText>{nq.question}</LatexText>
                    </div>
                    
                    {/* Lựa chọn của User và Đáp án đúng */}
                    {nq.type !== 'tl' && (
                      <div style={{ fontSize: '.85rem', marginBottom: '.5rem', padding: '.5rem', background: 'white', borderRadius: 6, border: '1px solid #e2e8f0' }}>
                        <div style={{ color: '#475569', marginBottom: '.2rem' }}>
                          Trả lời của bạn: <strong>{a || '(Bỏ trống)'}</strong>
                        </div>
                        {!ok && (
                          <div style={{ color: '#ef4444', fontWeight: 600 }}>
                            Đáp án đúng: {nq.correctKeys.join(', ')}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Lời giải */}
                    {nq.explanation && (
                      <div style={{ marginTop: '.75rem', padding: '.75rem', background: 'white', borderRadius: 8, borderLeft: '4px solid #6366f1' }}>
                        <div style={{ fontSize: '.85rem', color: '#6366f1', fontWeight: 700, marginBottom: '.3rem' }}>💡 Lời giải / Hướng dẫn:</div>
                        <div style={{ fontSize: '.9rem', color: '#334155', lineHeight: 1.6 }}>
                          <LatexText>{nq.explanation}</LatexText>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Buttons */}
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', justifyContent: 'center' }}>
          <button className="btn btn-primary" onClick={resetExam}>🔄 Thi lại (trộn câu mới)</button>
          <button className="btn" onClick={() => window.print()}
            style={{ background: '#f1f5f9', color: '#475569', border: '2px solid #e2e8f0', borderRadius: 10, padding: '.55rem 1.2rem', fontWeight: 600, cursor: 'pointer' }}>
            🖨 In đề / kết quả
          </button>
          {onExit && (
            <button className="btn" onClick={onExit}
              style={{ background: 'white', color: '#64748b', border: '2px solid #e2e8f0', borderRadius: 10, padding: '.55rem 1.2rem', fontWeight: 600, cursor: 'pointer' }}>
              ← Chọn bộ đề khác
            </button>
          )}
        </div>
      </div>
    );
  }

  // ─── QUESTION SCREEN ───────────────────────────────────────────────────────

  // Minimap data
  const minimapStatus = (i: number) => {
    if (i === current) return 'current';
    if (i in answers) return isCorrect(i, answers[i]) ? 'correct' : 'answered';
    return 'unanswered';
  };

  const showFeedback = isPractice
    ? (q.type === 'msq' ? msqChecked.has(current) && q.explanation : answered && q.explanation)
    : false;

  const msqAnswered = q.type === 'msq' ? msqChecked.has(current) : answered;
  const canNext = q.type === 'msq' ? msqAnswered : answered;

  const renderAnswer = () => {
    if (q.type === 'mcq') {
      return (
        <div className="quiz-options">
          {q.options.map(opt => {
            const isCorrectOpt = q.correctKeys.includes(opt.key);
            const isUser = userAns === opt.key;
            const state = !answered ? ''
              : isPractice ? (isCorrectOpt ? 'correct' : isUser ? 'incorrect' : '')
                : (isUser ? 'selected-exam' : '');
            return (
              <button key={opt.key} className={`quiz-option ${state}`}
                onClick={() => selectMCQ(opt.key)} disabled={answered}
                style={!answered && opt.key === opt.key ? undefined : undefined}>
                <span className="option-key">{opt.key}</span>
                <span><LatexText>{opt.label}</LatexText></span>
              </button>
            );
          })}
        </div>
      );
    }

    if (q.type === 'msq') {
      const isChecked = msqChecked.has(current);
      const pending = msqPendingCurrent;
      return (
        <>
          <p style={{ fontSize: '.8rem', color: '#64748b', marginBottom: '.75rem' }}>
            💡 Chọn tất cả đáp án đúng rồi nhấn <strong>Kiểm tra</strong>.
          </p>
          <div className="quiz-options">
            {q.options.map(opt => {
              const isCorrectOpt = q.correctKeys.includes(opt.key);
              const isSelected = pending.has(opt.key);
              let state = '';
              if (isChecked && isPractice) {
                state = isCorrectOpt ? 'correct' : isSelected ? 'incorrect' : '';
              }
              return (
                <button key={opt.key} className={`quiz-option msq-option ${state}`}
                  style={!isChecked && isSelected ? { boxShadow: '0 0 0 2px #6366f1', background: '#eef2ff' } : undefined}
                  onClick={() => toggleMSQ(opt.key)} disabled={isChecked}>
                  <span className={`msq-checkbox${isSelected ? ' msq-checked' : ''}`} aria-hidden="true">{isSelected ? '✓' : ''}</span>
                  <span className="option-key">{opt.key}</span>
                  <span><LatexText>{opt.label}</LatexText></span>
                </button>
              );
            })}
          </div>
          {!isChecked && (
            <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'flex-end' }}>
              <button className="btn btn-primary" onClick={submitMSQ} disabled={pending.size === 0}>
                🔍 Kiểm tra
              </button>
            </div>
          )}
        </>
      );
    }

    if (q.type === 'sa') {
      return (
        <div style={{ marginTop: '.75rem' }}>
          <div style={{ display: 'flex', gap: '.5rem', alignItems: 'center' }}>
            <input type="text" value={saInput}
              onChange={e => !answered && setSaInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !answered && submitSA()}
              placeholder="Nhập đáp án..."
              disabled={answered}
              style={{
                flex: 1, padding: '.55rem .75rem', borderRadius: 8,
                border: !answered ? '2px solid #cbd5e1'
                  : isPractice ? (isCorrect(current, answers[current]) ? '2px solid #22c55e' : '2px solid #ef4444')
                    : '2px solid #6366f1',
                fontSize: '1rem', outline: 'none',
                background: !answered ? 'white'
                  : isPractice ? (isCorrect(current, answers[current]) ? '#dcfce7' : '#fee2e2')
                    : '#eef2ff',
              }} />
            {!answered && (
              <button className="btn btn-primary" onClick={submitSA} disabled={!saInput.trim()}>
                Trả lời
              </button>
            )}
          </div>
          {answered && isPractice && (
            <p style={{ marginTop: '.4rem', fontSize: '.875rem', color: '#64748b' }}>
              Bạn trả lời: <strong>{answers[current]}</strong>
              {!isCorrect(current, answers[current]) && (
                <> — Đáp án đúng: <strong>{q.correctKeys[0]}</strong></>
              )}
            </p>
          )}
        </div>
      );
    }

    if (q.type === 'tl') {
      return (
        <div style={{ marginTop: '.75rem' }}>
          {!answered ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '.75rem' }}>
              <textarea rows={4} placeholder="Viết bài giải của bạn tại đây (hoặc làm ra giấy)..."
                style={{ width: '100%', padding: '.6rem .75rem', borderRadius: 8, border: '2px solid #cbd5e1', fontSize: '.95rem', resize: 'vertical', outline: 'none', boxSizing: 'border-box' }} />
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button className="btn btn-primary" onClick={submitTL}>📝 Xem đáp án / Tiếp tục</button>
              </div>
            </div>
          ) : (
            <div style={{ padding: '.6rem .75rem', borderRadius: 8, background: '#dbeafe', fontSize: '.875rem', color: '#1e40af' }}>
              📝 Câu tự luận — xem lời giải bên dưới để tự chấm.
            </div>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
      {/* ── CSS responsive cho exam header ────────────────────────────────── */}
      <style>{`
        .exam-header {
          background: #1e293b;
          border-radius: 12px 12px 0 0;
          color: white;
          overflow: hidden;
        }
        .exam-header-row1 {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: .6rem 1rem;
          gap: .5rem;
        }
        .exam-header-title {
          font-weight: 700;
          font-size: .9rem;
          color: white;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          min-width: 0;
        }
        .exam-header-row2 {
          display: none;
          align-items: center;
          justify-content: space-between;
          padding: .4rem .75rem .6rem;
          border-top: 1px solid rgba(255,255,255,.1);
          gap: .5rem;
        }
        .exam-header-controls {
          display: flex;
          align-items: center;
          gap: 1.5rem;
        }
        .exam-minimap-btn {
          display: none;
          background: #f59e0b;
          color: white;
          border: none;
          border-radius: 8px;
          padding: .35rem .75rem;
          font-weight: 700;
          font-size: .8rem;
          cursor: pointer;
          white-space: nowrap;
          flex-shrink: 0;
        }
        @media (max-width: 700px) {
          .exam-header-row1 {
            padding: .55rem .75rem;
          }
          .exam-header-row2 {
            display: flex;
          }
          .exam-header-controls {
            display: none;
          }
          .exam-minimap-btn {
            display: block;
          }
          .exam-minimap-close {
            display: block !important;
          }
          .exam-minimap {
            display: none !important;
          }
          .exam-minimap.open {
            display: flex !important;
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            z-index: 10;
            width: 100% !important;
            max-height: none !important;
            background: #f8fafc;
            overflow-y: auto;
          }
        }
      `}</style>

      {/* ── Header bar ────────────────────────────────────────────────────── */}
      <div className="exam-header">
        {/* Dòng 1: Title + controls (desktop) */}
        <div className="exam-header-row1">
          <div className="exam-header-title">
            {config.mode === 'exam' ? '🎯 Chế độ thi thật' : '📖 Luyện tập'} &nbsp;·&nbsp; {lessonTitle}
          </div>
          {/* Controls — chỉ hiện trên desktop */}
          <div className="exam-header-controls">
            {config.totalTime > 0 && (
              <div style={{
                fontFamily: 'monospace', fontSize: '1.1rem', fontWeight: 800,
                color: timerColor,
                background: timerColor + '20', padding: '.3rem .8rem', borderRadius: 8,
              }}>
                ⏱ {formatTime(timeLeft)}
              </div>
            )}
            <div style={{ fontSize: '.85rem', color: '#94a3b8' }}>
              {Object.keys(answers).length}/{total} đã trả lời
            </div>
            <button onClick={handleSubmitExam}
              style={{
                background: '#ef4444', color: 'white', border: 'none', borderRadius: 8,
                padding: '.4rem .9rem', fontWeight: 700, fontSize: '.85rem', cursor: 'pointer',
              }}>
              Nộp bài ✓
            </button>
          </div>
          {/* Nút Câu hỏi — chỉ hiện trên mobile */}
          <button className="exam-minimap-btn" onClick={() => setMinimapOpen(v => !v)}>
            📋 Câu hỏi
          </button>
        </div>
        {/* Dòng 2: Timer + số câu + Nộp bài — chỉ hiện trên mobile */}
        <div className="exam-header-row2">
          <div style={{ display: 'flex', alignItems: 'center', gap: '.75rem' }}>
            {config.totalTime > 0 ? (
              <div style={{
                fontFamily: 'monospace', fontSize: '1rem', fontWeight: 800,
                color: timerColor, background: timerColor + '22',
                padding: '.25rem .65rem', borderRadius: 7,
              }}>
                ⏱ {formatTime(timeLeft)}
              </div>
            ) : (
              <div style={{ fontSize: '.82rem', color: '#64748b' }}>⏱ Không giới hạn</div>
            )}
            <div style={{ fontSize: '.82rem', color: '#94a3b8', fontWeight: 600 }}>
              {Object.keys(answers).length}/{total} câu
            </div>
          </div>
          <button onClick={handleSubmitExam}
            style={{
              background: '#ef4444', color: 'white', border: 'none', borderRadius: 8,
              padding: '.35rem .85rem', fontWeight: 700, fontSize: '.83rem', cursor: 'pointer',
            }}>
            Nộp bài ✓
          </button>
        </div>
      </div>

      {/* ── Body ──────────────────────────────────────────────────────────── */}
      <div style={{ display: 'flex', gap: 0, background: 'white', border: '2px solid #e2e8f0', borderTop: 'none', borderRadius: '0 0 12px 12px', overflow: 'hidden', position: 'relative' }}>
        {/* Minimap (left) — ẩn trên mobile, toggle qua nút Câu hỏi */}
        <div className={`exam-minimap${minimapOpen ? ' open' : ''}`} style={{
          width: 200, flexShrink: 0, padding: '1rem', background: '#f8fafc',
          borderRight: '2px solid #e2e8f0', overflowY: 'auto', maxHeight: 600,
          display: 'flex', flexDirection: 'column',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '.75rem' }}>
            <div style={{ fontSize: '.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '.05em' }}>
              Câu hỏi
            </div>
            <button className="exam-minimap-close" onClick={() => setMinimapOpen(false)}
              style={{ display: 'none', background: '#e2e8f0', border: 'none', borderRadius: 6, padding: '.2rem .6rem', fontSize: '.78rem', fontWeight: 700, cursor: 'pointer', color: '#475569' }}>
              ✕ Đóng
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '.3rem' }}>
            {normed.map((_, i) => {
              const st = minimapStatus(i);
              return (
                <button key={i} onClick={() => { setCurrent(i); setMinimapOpen(false); }}
                  style={{
                    width: 36, height: 36, borderRadius: 6, border: '2px solid',
                    fontWeight: 700, fontSize: '.78rem', cursor: 'pointer',
                    borderColor: st === 'current' ? '#6366f1'
                      : st === 'correct' ? '#22c55e'
                        : st === 'answered' ? '#f59e0b'
                          : '#e2e8f0',
                    background: st === 'current' ? '#6366f1'
                      : st === 'correct' ? '#dcfce7'
                        : st === 'answered' ? '#fef3c7'
                          : 'white',
                    color: st === 'current' ? 'white' : '#1e293b',
                  }}>
                  {i + 1}
                </button>
              );
            })}
          </div>
          {/* Legend */}
          <div style={{ marginTop: '1.5rem', fontSize: '.72rem', color: '#64748b', display: 'flex', flexDirection: 'column', gap: '.3rem' }}>
            <div>🟦 Đang làm</div>
            <div style={{ color: '#22c55e' }}>🟩 Đã trả lời</div>
            <div style={{ color: '#f59e0b' }}>🟨 Đã chọn (thi)</div>
            <div>⬜ Chưa làm</div>
          </div>
        </div>

        {/* Question area */}
        <div style={{ flex: 1, padding: '1.5rem', overflowY: 'auto', maxHeight: 600 }}>
          {/* Progress */}
          <div className="progress-track" style={{ marginBottom: '1rem' }}>
            <div className="progress-fill" style={{ width: `${((current + 1) / total) * 100}%` }} />
          </div>

          {/* Meta row */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '.75rem' }}>
            <span style={{ fontSize: '.85rem', color: '#64748b', fontWeight: 600 }}>
              Câu {current + 1} / {total}
            </span>
            <div style={{ display: 'flex', gap: '.5rem', alignItems: 'center' }}>
              {q.difficulty && (
                <span style={{
                  fontSize: '.72rem', fontWeight: 700, padding: '.18rem .55rem',
                  borderRadius: '999px', background: diffColor[q.difficulty] + '22',
                  color: diffColor[q.difficulty], border: `1px solid ${diffColor[q.difficulty]}55`,
                }}>
                  {diffLabel[q.difficulty]}
                </span>
              )}
              {q.isDynamic && (
                <span style={{ fontSize: '.72rem', fontWeight: 700, padding: '.18rem .55rem', borderRadius: '999px', background: '#6366f122', color: '#6366f1', border: '1px solid #6366f155' }}>
                  🎲 Động
                </span>
              )}
            </div>
          </div>

          {/* Type badge */}
          {q.type !== 'mcq' && (
            <div style={{ marginBottom: '.6rem' }}>
              <span style={{ fontSize: '.78rem', fontWeight: 600, padding: '.18rem .55rem', borderRadius: 6, background: '#f1f5f9', color: '#475569', border: '1px solid #e2e8f0' }}>
                {q.type === 'msq' ? '☑ Chọn nhiều đáp án' : q.type === 'sa' ? '✏️ Trả lời ngắn' : '📝 Tự luận'}
              </span>
            </div>
          )}

          {/* Question */}
          <p className="quiz-question"><LatexText>{q.question}</LatexText></p>

          {/* Answer area */}
          {renderAnswer()}

          {/* Feedback (chế độ luyện tập) */}
          {showFeedback && (
            <>
              <div className={`quiz-feedback ${q.type === 'tl' ? 'correct' : isCorrect(current, userAns) ? 'correct' : 'incorrect'}`}>
                <span>{q.type === 'tl' ? '📝' : isCorrect(current, userAns) ? '✅' : '❌'}</span>
                <div>
                  {q.type !== 'tl' && !isCorrect(current, userAns) && (
                    <p style={{ marginBottom: '.3rem' }}>
                      <strong>Đáp án đúng: {q.correctKeys.join(', ')}</strong>
                    </p>
                  )}
                  <p><LatexText>{q.explanation}</LatexText></p>
                </div>
              </div>
              <div style={{ marginTop: '1.25rem', display: 'flex', justifyContent: 'flex-end' }}>
                <button className="btn btn-primary" onClick={handleNext}>
                  {current < total - 1 ? 'Câu tiếp theo →' : '🏁 Nộp bài'}
                </button>
              </div>
            </>
          )}

          {/* Chế độ thi thật — next button ngay sau khi chọn */}
          {!isPractice && canNext && (
            <div style={{ marginTop: '1.25rem', display: 'flex', justifyContent: 'flex-end' }}>
              <button className="btn btn-primary" onClick={handleNext}>
                {current < total - 1 ? 'Câu tiếp theo →' : '🏁 Nộp bài'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ── Print styles ──────────────────────────────────────────────────── */}
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          .exam-result, .exam-result * { visibility: visible !important; }
          .exam-result { position: absolute; top: 0; left: 0; width: 100%; }
          button { display: none !important; }
        }
      `}</style>
    </div>
  );
}

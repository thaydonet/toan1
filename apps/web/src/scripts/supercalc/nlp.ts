/**
 * Chuẩn hóa ký tự Unicode toán học và phân tích đề bài tiếng Việt tự nhiên
 * thành lệnh chuẩn của SuperCalc (không dùng AI, chạy tức thời ở client).
 */

export interface NormalizedInput {
  command: string;
  original: string;
  matchedRule?: string;
  changed: boolean;
}

const SUPERSCRIPT_MAP: Record<string, string> = {
  '⁰': '0',
  '¹': '1',
  '²': '2',
  '³': '3',
  '⁴': '4',
  '⁵': '5',
  '⁶': '6',
  '⁷': '7',
  '⁸': '8',
  '⁹': '9',
  '⁻': '-',
};

const KNOWN_MATH_TOKENS = new Set([
  'sin',
  'cos',
  'tan',
  'cot',
  'asin',
  'acos',
  'atan',
  'sinh',
  'cosh',
  'tanh',
  'sqrt',
  'cbrt',
  'abs',
  'log',
  'log10',
  'ln',
  'exp',
  'pi',
  'deg',
  'mod',
  'inf',
  'infinity',
  'e',
  'd',
  'gcd',
  'lcm',
  'min',
  'max',
  'pow',
  'round',
  'floor',
  'ceil',
]);

const DIRECT_COMMAND_RE =
  /^\s*(?:solve\s*\(|simplify\s*\(|expand\s*\(|factor\s*\(|derivative\s*\(|integrate\s*\(|khảo\s*sát|kshs\s+|vẽ\s+|đồ\s*thị\s+|graph\s+|plot\s+|hệ\s+(?!phương\s*trình|pt\b)|vecto|vector|vec\s+|trung\s*điểm|midpoint|trọng\s*tâm|centroid|thống\s*kê|trung\s*bình|mean\s+|trung\s*vị|median\s+|tứ\s*phân\s*vị|phương\s*sai|variance\s+|var\s+|độ\s*lệch\s*chuẩn|std\s+|cấp\s*số|hoán\s*vị|chỉnh\s*hợp|tổ\s*hợp|xác\s*suất|điều\s*kiện\s*\(|dieukien\s*\(|xacsuatdieukien\s*\(|toàn\s*phần\s*\(|toanphan\s*\(|bayes\s*\(|tiệm\s*cận|đơn\s*điệu|cực\s*trị|lập\s*bảng|table\s+|góc\s+(?:giữa)?|min\s*\(|max\s*\(|nhỏ\s*nhất|gtnn|lớn\s*nhất|gtln|đổi\s+|\d+(?:\.\d+)?\s*độ\s*(?:ra|sang)?\s*rad|(?:\d+(?:\.\d+)?\s*)?pi(?:\s*\/\s*\d+)?\s*rad|tổng\s+|sum\s+)/i;

const VIET_DIACRITIC_RE =
  /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ]/;

/**
 * Chuẩn hóa các ký hiệu Unicode toán học phổ biến sang cú pháp ASCII mà mathjs/nerdamer hiểu.
 */
export function normalizeUnicodeMath(raw: string): string {
  return raw
    .replace(/[×·⋅]/g, '*')
    .replace(/÷/g, '/')
    .replace(/[−–—]/g, '-')
    .replace(/≤/g, '<=')
    .replace(/≥/g, '>=')
    .replace(/[→⟶]/g, '->')
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, (seq) => {
      const ascii = Array.from(seq)
        .map((ch) => SUPERSCRIPT_MAP[ch] ?? ch)
        .join('');
      if (ascii.startsWith('-') && ascii.length > 1) {
        return `^(${ascii})`;
      }
      return `^${ascii}`;
    });
}

function stripPolitePrefixAndPunct(s: string): string {
  let out = s.trim();
  out = out.replace(
    /^(?:bạn\s+hãy|làm\s+ơn|vui\s+lòng|cho\s+(?:tôi|mình|em)\s+hỏi|giúp\s+(?:tôi|mình|em)|hãy)\s+/i,
    '',
  );
  out = out.replace(/[?.!]+$/g, '').trim();
  return out;
}

function stripFunctionPrefix(expr: string): string {
  return expr
    .trim()
    .replace(/^(?:của\s+)?(?:hàm\s*số\s+)?/i, '')
    .replace(/^(?:y|[a-zA-Z]\s*\(\s*[a-zA-Z]\s*\))\s*=\s*/i, '')
    .trim();
}

function stripDifferential(expr: string): { expr: string; diffVar?: string } {
  const m = /^(.*?)\s*d([a-zA-Z])\s*$/i.exec(expr.trim());
  if (m && m[1] && m[2]) {
    const inner = m[1].trim();
    if (inner.length > 0) {
      return { expr: inner, diffVar: m[2] };
    }
  }
  return { expr: expr.trim() };
}

function detectSingleVar(expr: string, fallback = 'x'): string {
  const stripped = expr.replace(/[A-Za-z]+/g, (word) => {
    const lower = word.toLowerCase();
    if (KNOWN_MATH_TOKENS.has(lower)) return ' ';
    if (word.length === 1) return word;
    return ' ';
  });
  const vars = new Set<string>();
  const matches = stripped.match(/[a-zA-Z]/g);
  if (matches) {
    for (const ch of matches) {
      vars.add(ch);
    }
  }
  if (vars.size === 1) {
    return Array.from(vars)[0] ?? fallback;
  }
  return fallback;
}

function normalizeLimitTarget(rawTarget: string): string {
  const t = rawTarget.trim();
  if (/^(?:âm|-)\s*(?:vô\s*cực|vô\s*cùng|∞|inf(?:inity)?)$/i.test(t)) {
    return '-Infinity';
  }
  if (/^(?:dương|\+)?\s*(?:vô\s*cực|vô\s*cùng|∞|inf(?:inity)?)$/i.test(t)) {
    return 'Infinity';
  }
  return t;
}

function makeResult(original: string, command: string, matchedRule?: string): NormalizedInput {
  const trimmedOrig = original.trim();
  const trimmedCmd = command.trim();
  return {
    command: trimmedCmd,
    original: trimmedOrig,
    matchedRule,
    changed: trimmedCmd !== trimmedOrig,
  };
}

/**
 * Chuyển đổi đề bài bằng lời tiếng Việt tự nhiên và ký tự Unicode toán học
 * sang lệnh chuẩn của SuperCalc.
 */
export function normalizeVietnameseMath(raw: string): NormalizedInput {
  const original = raw.trim();
  if (!original) return makeResult(original, original);

  const unicodeNorm = normalizeUnicodeMath(original);

  // Giữ nguyên nếu đã là lệnh chuẩn sẵn có (nhưng vẫn hưởng lợi từ chuẩn hóa Unicode)
  if (DIRECT_COMMAND_RE.test(unicodeNorm)) {
    return makeResult(original, unicodeNorm, unicodeNorm !== original ? 'unicode' : undefined);
  }

  const s = stripPolitePrefixAndPunct(unicodeNorm);

  // 1a. Tích phân xác định: tích phân (của) <expr> [dx] từ [x=]<a> đến <b>
  const defInt1 =
    /^(?:tính\s+|tìm\s+)?tích\s*phân(?:\s+xác\s*định)?(?:\s+của)?\s+(.+?)\s+từ\s+(?:([a-zA-Z])\s*=\s*)?([^\s]+)\s+(?:đến|tới)\s+([^\s]+)$/i.exec(
      s,
    );
  if (defInt1 && defInt1[1] && defInt1[3] && defInt1[4]) {
    const cleaned = stripDifferential(stripFunctionPrefix(defInt1[1]));
    const v = defInt1[2] || cleaned.diffVar || detectSingleVar(cleaned.expr, 'x');
    return makeResult(
      original,
      `integrate(${cleaned.expr}, ${v}, ${defInt1[3]}, ${defInt1[4]})`,
      'definite-integral',
    );
  }

  // 1b. Tích phân xác định: tích phân từ [x=]<a> đến <b> (của) <expr> [dx]
  const defInt2 =
    /^(?:tính\s+|tìm\s+)?tích\s*phân(?:\s+xác\s*định)?\s+từ\s+(?:([a-zA-Z])\s*=\s*)?([^\s]+)\s+(?:đến|tới)\s+([^\s]+)\s+(?:của\s+)?(.+)$/i.exec(
      s,
    );
  if (defInt2 && defInt2[2] && defInt2[3] && defInt2[4]) {
    const cleaned = stripDifferential(stripFunctionPrefix(defInt2[4]));
    const v = defInt2[1] || cleaned.diffVar || detectSingleVar(cleaned.expr, 'x');
    return makeResult(
      original,
      `integrate(${cleaned.expr}, ${v}, ${defInt2[2]}, ${defInt2[3]})`,
      'definite-integral',
    );
  }

  // 2. Nguyên hàm: (tính|tìm) (họ) nguyên hàm (của) [hàm số] [y=] <expr> [dx]
  const indefInt = /^(?:tính\s+|tìm\s+)?(?:họ\s+)?nguyên\s*hàm(?:\s+của)?\s+(.+)$/i.exec(s);
  if (indefInt && indefInt[1]) {
    const cleaned = stripDifferential(stripFunctionPrefix(indefInt[1]));
    const v = cleaned.diffVar || detectSingleVar(cleaned.expr, 'x');
    return makeResult(original, `integrate(${cleaned.expr}, ${v})`, 'indefinite-integral');
  }

  // 3. Giới hạn: (tính|tìm) (giới hạn|lim) (của) <expr> (khi|với) <v> (tiến tới|...) <target>
  const limMatch =
    /^(?:tính\s+|tìm\s+)?(?:giới\s*hạn|lim)(?:\s+của)?\s+(.+?)\s+(?:khi|với)\s+([a-zA-Z])\s*(?:->|tiến\s*tới|tiến\s*đến|dần\s*tới|dần\s*về)\s*(.+)$/i.exec(
      s,
    );
  if (limMatch && limMatch[1] && limMatch[2] && limMatch[3]) {
    const expr = stripFunctionPrefix(limMatch[1]);
    const v = limMatch[2];
    const target = normalizeLimitTarget(limMatch[3]);
    return makeResult(original, `lim ${expr} khi ${v}->${target}`, 'limit');
  }

  // 4a. Đạo hàm cấp n
  const drvN =
    /^(?:tính\s+|tìm\s+)?đạo\s*hàm\s+cấp\s+(\d+)(?:\s+của)?\s+(.+?)(?:\s+tại\s+(?:[a-zA-Z]\s*=\s*)?([^\s]+))?$/i.exec(
      s,
    );
  if (drvN && drvN[1] && drvN[2]) {
    const order = drvN[1];
    const expr = stripFunctionPrefix(drvN[2]);
    const atVal = drvN[3];
    const cmd = atVal
      ? `đạo hàm cấp ${order} ${expr} tại x=${atVal}`
      : `đạo hàm cấp ${order} ${expr}`;
    return makeResult(original, cmd, 'derivative-n');
  }

  // 4b. Đạo hàm cấp 1
  const drv1 =
    /^(?:tính\s+|tìm\s+)?(?:đạo\s*hàm|y'|f'\s*\([a-zA-Z]\))(?:\s+của)?\s+(.+?)(?:\s+theo\s+(?:biến\s+)?([a-zA-Z]))?(?:\s+tại\s+(?:([a-zA-Z])\s*=\s*)?([^\s]+))?$/i.exec(
      s,
    );
  if (drv1 && drv1[1]) {
    const expr = stripFunctionPrefix(drv1[1]);
    const v = drv1[2] || drv1[3] || detectSingleVar(expr, 'x');
    const atVal = drv1[4];
    if (atVal && v === 'x') {
      return makeResult(original, `đạo hàm ${expr} tại x=${atVal}`, 'derivative-at');
    }
    return makeResult(original, `derivative('${expr}', '${v}')`, 'derivative');
  }

  // 5. Hệ phương trình
  const sysMatch =
    /^(?:(?:giải|tìm\s+nghiệm(?:\s+của)?)\s+)?(?:hệ\s*phương\s*trình|hệ\s*pt|hpt)(?:\s+(?:bậc\s*nhất|tuyến\s*tính))?(?:\s+\d+\s*ẩn)?\s*:?\s*(.+)$/i.exec(
      s,
    );
  const sysShort =
    /^(?:giải|tìm\s+nghiệm(?:\s+của)?)\s+hệ(?:\s+(?:bậc\s*nhất|tuyến\s*tính))?(?:\s+\d+\s*ẩn)?\s*:?\s*(.+)$/i.exec(
      s,
    );
  const sysRaw = sysMatch?.[1] ?? sysShort?.[1];
  if (sysRaw) {
    const eqs = sysRaw
      .split(/\s*(?:[,;\n]+|\s+và\s+)\s*/i)
      .map((part) => part.trim())
      .filter((part) => part.includes('='));
    if (eqs.length >= 2) {
      return makeResult(original, `hệ ${eqs.join(', ')}`, 'system');
    }
  }

  // 6. Bất phương trình
  const ineqMatch =
    /^(?:(?:giải|tìm\s+tập\s+nghiệm(?:\s+của)?)\s+)?(?:bất\s*phương\s*trình|bpt)(?:\s+(?:bậc\s*nhất|bậc\s*hai|bậc\s*2|bậc\s*ba|bậc\s*3))?\s*:?\s*(.+)$/i.exec(
      s,
    );
  if (ineqMatch && ineqMatch[1]) {
    const body = ineqMatch[1].trim();
    const v = detectSingleVar(body, 'x');
    return makeResult(original, `solve(${body}, ${v})`, 'inequality');
  }

  // 7a. Phương trình
  const eqMatch =
    /^(?:(?:giải|tìm\s+nghiệm(?:\s+của)?)\s+)?(?:phương\s*trình|pt)(?:\s+(?:bậc\s*nhất|bậc\s*hai|bậc\s*2|bậc\s*ba|bậc\s*3))?\s*:?\s*(.+)$/i.exec(
      s,
    );
  if (eqMatch && eqMatch[1]) {
    const body = eqMatch[1].trim();
    const v = detectSingleVar(body, 'x');
    return makeResult(original, `solve(${body}, ${v})`, 'equation');
  }

  // 7b. Tìm x biết ...
  const findVar = /^tìm\s+([a-zA-Z])\s+(?:biết|thỏa\s*mãn|sao\s*cho)\s*:?\s*(.+)$/i.exec(s);
  if (findVar && findVar[1] && findVar[2]) {
    const v = findVar[1];
    const body = findVar[2].trim();
    return makeResult(original, `solve(${body}, ${v})`, 'find-var');
  }

  // 8a. Phân tích thành nhân tử
  const factorMatch =
    /^phân\s*tích\s+(?:(?:đa\s*thức|biểu\s*thức)\s+)?(.+?)\s+thành\s+nhân\s*tử$/i.exec(s);
  if (factorMatch && factorMatch[1]) {
    return makeResult(original, `phân tích ${factorMatch[1].trim()}`, 'factor');
  }

  // 8b. Khai triển
  const expandMatch =
    /^khai\s*triển(?:\s+(?:biểu\s*thức|đa\s*thức|hằng\s*đẳng\s*thức))?\s*:?\s*(.+)$/i.exec(s);
  if (expandMatch && expandMatch[1]) {
    const cmd = `khai triển ${expandMatch[1].trim()}`;
    return makeResult(original, cmd, cmd !== original ? 'expand' : undefined);
  }

  // 8c. Rút gọn
  const simplifyMatch = /^rút\s*gọn(?:\s+(?:biểu\s*thức|phân\s*thức))?\s*:?\s*(.+)$/i.exec(s);
  if (simplifyMatch && simplifyMatch[1]) {
    const cmd = `rút gọn ${simplifyMatch[1].trim()}`;
    return makeResult(original, cmd, cmd !== original ? 'simplify' : undefined);
  }

  // 8d. Tính giá trị biểu thức tại x = a
  const evalAtMatch =
    /^(?:tính\s+)?giá\s*trị\s+(?:của\s+)?(?:biểu\s*thức\s+)?(.+?)\s+(?:tại|khi|với)\s+([a-zA-Z])\s*=\s*(.+)$/i.exec(
      s,
    );
  if (evalAtMatch && evalAtMatch[1] && evalAtMatch[2] && evalAtMatch[3]) {
    return makeResult(
      original,
      `tính ${evalAtMatch[1].trim()} tại ${evalAtMatch[2]}=${evalAtMatch[3].trim()}`,
      'eval-at',
    );
  }

  // 9. Phương trình / bất phương trình trần (VD: x^2 - 5x + 6 = 0)
  // Guard chặt để không phá gán vectơ a=(1;2), u=[1,2], câu tiếng Việt hoặc nhiều phương trình.
  if (
    !VIET_DIACRITIC_RE.test(s) &&
    !/[,;[\]\n]/.test(s) &&
    !/^[a-zA-Z]\w*\s*=\s*\(/.test(s) &&
    !/[a-zA-Z]{2,}\s+[a-zA-Z]{2,}/.test(s)
  ) {
    const ops = s.match(/<=|>=|<|>|=/g);
    if (ops && ops.length === 1) {
      const strippedVars = s.replace(/[A-Za-z]+/g, (word) => {
        if (KNOWN_MATH_TOKENS.has(word.toLowerCase())) return ' ';
        return word.length === 1 ? word : ' ';
      });
      const uniqueVars = new Set(strippedVars.match(/[a-zA-Z]/g) ?? []);
      if (uniqueVars.size === 1) {
        const v = Array.from(uniqueVars)[0];
        if (v) {
          return makeResult(original, `solve(${s}, ${v})`, 'bare-equation');
        }
      }
    }
  }

  // Mặc định: giữ chuẩn hóa Unicode nếu có thay đổi
  return makeResult(original, unicodeNorm, unicodeNorm !== original ? 'unicode' : undefined);
}

export function toVectorArray(val) {
  if (!val) return null;
  let arr = val;
  if (typeof val.toArray === 'function') {
    arr = val.toArray();
  }
  if (!Array.isArray(arr)) return null;
  // Flatten 1D column vector [[1], [2]] or row vector [[1, 2]]
  if (arr.length > 0 && Array.isArray(arr[0])) {
    if (arr.length === 1 && arr[0].every((x) => typeof x === 'number')) {
      arr = arr[0];
    } else if (
      arr.every((row) => Array.isArray(row) && row.length === 1 && typeof row[0] === 'number')
    ) {
      arr = arr.map((row) => row[0]);
    }
  }
  if (Array.isArray(arr) && arr.length > 0 && arr.every((x) => typeof x === 'number')) {
    return arr;
  }
  return null;
}

export function formatResult(val, expr, extraDetail) {
  if (typeof val === 'boolean') return { value: val ? '✓ Đúng (true)' : '✗ Sai (false)' };

  // Check if result is a Vector (mathjs DenseMatrix, Matrix, or Array of numbers)
  const vecArr = toVectorArray(val);
  if (vecArr) {
    const dim = vecArr.length;
    const formattedCoords = vecArr.map((v) => roundNice(v)).join('; ');
    const latexCoords = vecArr.map((v) => roundNice(v)).join(';\\; ');
    const dimLabel = dim === 2 ? 'Oxy (2D)' : dim === 3 ? 'Oxyz (3D)' : `${dim}D`;
    return {
      value: `(${formattedCoords})`,
      latex: `\\left( ${latexCoords} \\right)`,
      detail:
        extraDetail || `<strong>Tọa độ vectơ / điểm (${dimLabel})</strong>: $(${latexCoords})$`,
    };
  }

  // Use math.js node for consistent LaTeX formatting if possible
  let latex = '';
  try {
    latex = math.parse(math.format(val, { precision: 10 })).toTex();
  } catch {
    if (val && val.toTex) latex = val.toTex();
  }

  // Array (General non-number)
  if (Array.isArray(val)) {
    return {
      value: math.format(val),
      latex: latex || math.format(val),
      detail: extraDetail || undefined,
    };
  }

  // Complex
  if (val && typeof val === 'object' && 're' in val && 'im' in val) {
    const re = roundNice(val.re);
    const im = roundNice(val.im);
    if (Math.abs(val.im) < 1e-10) return { value: String(re), latex: String(re) };
    return {
      value: `${re} + ${im}i`,
      latex: latex,
      detail: `<strong>Số phức</strong>: |z| = ${roundNice(Math.sqrt(val.re ** 2 + val.im ** 2))}`,
    };
  }

  // Number
  if (typeof val === 'number') {
    if (!isFinite(val)) return { value: val > 0 ? '∞ (vô cùng)' : '-∞ (âm vô cùng)' };
    const rounded = roundNice(val);
    let detail = '';
    const frac = floatToFrac(val);
    if (frac && frac !== String(rounded)) detail = `<strong>Phân số gần đúng:</strong> ${frac}`;

    return { value: String(rounded), latex: String(rounded), detail: detail || undefined };
  }

  return {
    value: math.format(val),
    latex: latex || math.format(val),
  };
}

export function roundNice(n) {
  if (typeof n !== 'number') return n;
  if (!isFinite(n)) return n;
  // Round floating point noise
  if (Math.abs(n) < 1e-12) return 0;
  const rounded = Math.round(n * 1e10) / 1e10;
  // Format: avoid unnecessary decimals
  if (Number.isInteger(rounded)) return rounded;
  // Show up to 8 significant digits
  const s = parseFloat(rounded.toPrecision(10));
  return s;
}

export function floatToFrac(x, maxDen = 1000) {
  if (Number.isInteger(x)) return null;
  const sign = x < 0 ? '-' : '';
  x = Math.abs(x);
  let bestN = Math.round(x),
    bestD = 1,
    bestErr = Math.abs(x - bestN);
  for (let d = 2; d <= maxDen; d++) {
    const n = Math.round(x * d);
    const err = Math.abs(x - n / d);
    if (err < bestErr) {
      bestErr = err;
      bestN = n;
      bestD = d;
    }
    if (err < 1e-9) break;
  }
  if (bestErr < 1e-6 && bestD > 1) return `${sign}${bestN}/${bestD}`;
  return null;
}

export function escHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// Các lệnh/hàm phổ biến dùng để gợi ý "Ý bạn là…?" khi gõ sai tên.
const KNOWN_NAMES = [
  'solve',
  'simplify',
  'expand',
  'factor',
  'derivative',
  'integrate',
  'limit',
  'sqrt',
  'cbrt',
  'abs',
  'sin',
  'cos',
  'tan',
  'asin',
  'acos',
  'atan',
  'log',
  'log10',
  'exp',
  'gcd',
  'lcm',
  'dot',
  'cross',
  'norm',
  'distance',
  'angle',
  'round',
  'floor',
  'ceil',
  'min',
  'max',
  'pow',
  'mod',
];

function editDistance(a, b) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
  }
  return dp[a.length][b.length];
}

/** Trả về tên hàm gần giống nhất (khoảng cách sửa ≤ 2) hoặc null. */
export function suggestName(name) {
  const n = String(name || '').toLowerCase();
  if (!n) return null;
  let best = null;
  let bestD = 3;
  for (const k of KNOWN_NAMES) {
    if (k === n) return null;
    const d = editDistance(n, k);
    if (d < bestD) {
      bestD = d;
      best = k;
    }
  }
  return best;
}

function parenBalance(s) {
  let bal = 0;
  for (const ch of String(s)) {
    if (ch === '(') bal++;
    else if (ch === ')') bal--;
  }
  return bal;
}

export function friendlyError(msg, raw) {
  // Hàm/biến lạ: gợi ý tên gần đúng nếu có.
  const undef = /Undefined (?:function|symbol) ([A-Za-z_]\w*)/.exec(msg);
  if (undef) {
    const hint = suggestName(undef[1]);
    if (hint) return `Không nhận ra "${undef[1]}". Ý bạn là "${hint}"? Ví dụ: ${hint}(...)`;
    return `Không nhận ra "${undef[1]}". Hàm hoặc biến này chưa được hỗ trợ — xem danh sách lệnh bên trái.`;
  }
  const bal = parenBalance(raw);
  if (bal > 0)
    return `Thiếu ${bal} dấu ")" trong "${raw}". Hãy kiểm tra lại các dấu ngoặc. Ví dụ: solve(x^2 - 5x + 6 = 0, x)`;
  if (bal < 0) return `Thừa ${-bal} dấu ")" trong "${raw}". Hãy kiểm tra lại các dấu ngoặc.`;
  if (msg.includes('Unexpected'))
    return `Cú pháp lỗi: "${raw}". Kiểm tra lại biểu thức, ví dụ: 2*(3+4) hoặc solve(x^2-4=0, x).`;
  if (msg.includes('Undefined')) return `Hàm hoặc biến không hỗ trợ. Xem danh sách lệnh bên trái.`;
  if (msg.includes('is not defined'))
    return `Ký hiệu không được nhận dạng. Hãy dùng cú pháp như trong bảng tham khảo.`;
  return msg;
}

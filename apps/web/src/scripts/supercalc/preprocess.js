function roundClean(x) {
  return Math.round(x * 1e10) / 1e10;
}

function parseSeq(body) {
  const u1 = body.match(/u\s*1\s*=\s*(-?[\d.]+)/);
  const d = body.match(/(?:d|công\s*sai)\s*=\s*(-?[\d.]+)/);
  const q = body.match(/(?:q|công\s*bội)\s*=\s*(-?[\d.]+)/);
  const kEq = body.match(/(?:k|n)\s*=\s*(\d+)/);
  const kU = body.match(/\bu\s*(\d+)\b(?!\s*=)/);
  if (!u1) throw new Error('Thiếu u1. Ví dụ: cấp số cộng u1=3 d=5 k=10');
  const dq = d ? d[1] : q ? q[1] : null;
  if (dq === null) throw new Error('Thiếu công sai d (cấp số cộng) hoặc công bội q (cấp số nhân).');
  const k = kEq ? kEq[1] : kU ? kU[1] : null;
  if (k === null) throw new Error('Thiếu số hạng cần tính: dùng k=10 hoặc u10.');
  return `${u1[1]}, ${dq}, ${k}`;
}

function normStats(body) {
  const parts = body.split(/tần\s*số|tanso/i);
  const vals = parts[0].match(/-?\d+(?:\.\d+)?/g);
  if (!vals || vals.length < 2) {
    throw new Error('Cần ít nhất 2 giá trị. Ví dụ: thống kê 2 3 4 tần số 2 4 6');
  }
  if (parts[1] && parts[1].trim() !== '') {
    const freqs = parts[1].match(/\d+(?:\.\d+)?/g);
    if (!freqs || freqs.length !== vals.length) {
      throw new Error(
        `Số tần số (${freqs ? freqs.length : 0}) phải bằng số giá trị (${vals.length}).`,
      );
    }
    return vals.join(',') + '|' + freqs.join(',');
  }
  return vals.join(',');
}

function normGroups(body) {
  const parts = body.split(/tần\s*số|tanso/i);
  let seg;
  const gMatches = parts[0].match(/[[(]\s*(-?\d+(?:\.\d+)?)\s*[;,]\s*(-?\d+(?:\.\d+)?)\s*[\])]/g);
  if (gMatches && gMatches.length >= 2) {
    seg = gMatches
      .map(function (g) {
        const p = g.slice(1, -1).split(/[;,]/);
        return '(' + roundClean(parseFloat(p[0])) + ',' + roundClean(parseFloat(p[1])) + ')';
      })
      .join('|');
  } else {
    const gen = parts[0].match(
      /(?:từ|batdau|bat\s*dau)\s*(-?\d+(?:\.\d+)?)\s+(?:khoảng\s*cách|khoang\s*cach)\s*(-?\d+(?:\.\d+)?)\s+(?:số\s*khoảng|so\s*khoang)\s*(\d+)/i,
    );
    if (!gen) {
      throw new Error(
        'Cú pháp: thống kê ghép nhóm từ 10 khoảng cách 5 số khoảng 5 tần số 2 4 6 8 5 (hoặc liệt kê nhóm dạng (2;4) (4;6)...)',
      );
    }
    const start = parseFloat(gen[1]);
    const h = parseFloat(gen[2]);
    const k = parseInt(gen[3], 10);
    if (!(h > 0)) throw new Error('Khoảng cách phải lớn hơn 0.');
    if (k < 2 || k > 100) throw new Error('Số khoảng phải từ 2 đến 100.');
    const arr = [];
    for (let i = 0; i < k; i++) {
      arr.push('(' + roundClean(start + i * h) + ',' + roundClean(start + (i + 1) * h) + ')');
    }
    seg = arr.join('|');
  }
  if (parts[1] && parts[1].trim() !== '') {
    const fs = parts[1].match(/\d+(?:\.\d+)?/g);
    if (!fs || !fs.length) throw new Error('Tần số không hợp lệ.');
    return seg + '|' + fs.join(',');
  }
  return seg;
}

export function preprocess(s) {
  return (
    s
      // Vietnamese: "phần dư" → mod, "chia" may stay
      .replace(/\bmod\b/gi, ' mod ')
      .replace(/\bchia lấy dư\b/gi, ' mod ')
      // KSHS: khảo sát, vẽ đồ thị, tiệm cận, đơn điệu, cực trị, min/max trên đoạn
      .replace(
        /^\s*(?:khảo\s*sát(?:\s+hàm\s*số)?|kshs)\s+(?:(?:y|f\s*\(\s*x\s*\))\s*=\s*)?(.+)$/gi,
        (_m, expr) => '_survey(' + expr + ')',
      )
      .replace(
        /^\s*(?:vẽ(?:\s+đồ\s*thị)?|đồ\s*thị(?:\s+hàm\s*số)?|graph|plot)\s+(?:(?:y|f\s*\(\s*x\s*\))\s*=\s*)?(.+)$/gi,
        (_m, expr) => '_graph(' + expr + ')',
      )
      .replace(/^\s*tiệm\s*cận\s+(.+)$/gi, '_asymptote($1)')
      .replace(/^\s*đơn\s*điệu\s+(.+)$/gi, '_monotonic($1)')
      .replace(/^\s*cực\s*trị\s+(.+)$/gi, '_extremum($1)')
      .replace(
        /^\s*(min|max)\s*\(\s*(.+?)\s*,\s*\[\s*([^;,]+?)\s*[;,]\s*([^\]]+?)\s*\]\s*\)\s*$/gi,
        (m, cmd, expr, a, b) => {
          return '_minmax(' + expr + ', ' + a + ', ' + b + ', ' + cmd.toLowerCase() + ')';
        },
      )
      .replace(
        /^\s*(nhỏ\s*nhất|gtnn)\s+(.+?)\s+(?:trên|trong|on)\s*\[\s*([^;,]+?)\s*[;,]\s*([^\]]+?)\s*\]\s*$/gi,
        (m, cmd, expr, a, b) => '_minmax(' + expr + ', ' + a + ', ' + b + ', min)',
      )
      .replace(
        /^\s*(lớn\s*nhất|gtln)\s+(.+?)\s+(?:trên|trong|on)\s*\[\s*([^;,]+?)\s*[;,]\s*([^\]]+?)\s*\]\s*$/gi,
        (m, cmd, expr, a, b) => '_minmax(' + expr + ', ' + a + ', ' + b + ', max)',
      )
      // Parenthetical degree notation
      .replace(/(\d+)\s*°/g, '($1 deg)')
      // Unicode math shortcuts
      .replace(/√\(/g, 'sqrt(')
      .replace(/√(\d+)/g, 'sqrt($1)')
      .replace(/π/g, 'pi')
      .replace(/∞/g, 'Infinity')
      // Degree ↔ radian: '30 độ ra rad' / 'pi/6 rad ra độ'
      .replace(
        /^\s*(?:đổi\s*)?(-?\d+(?:\.\d+)?)\s*độ\s*(?:ra|sang)?\s*rad(?:ian)?\s*$/gi,
        (m, d) => '_degToRad(' + d + ')',
      )
      .replace(
        /^\s*(?:(\d+(?:\.\d+)?)\s*)?pi(?:\s*\/\s*(\d+))?\s*rad(?:ian)?\s*(?:ra|sang)?\s*độ\s*$/gi,
        (m, coef, den) => '_radToDeg(' + (coef ? coef.trim() : '1') + ',' + (den || '1') + ')',
      )
      // Sequences: cấp số cộng / cấp số nhân
      .replace(/^\s*cấp\s*số\s*cộng\s+(.+)$/gi, (m, body) => '_arithmetic(' + parseSeq(body) + ')')
      .replace(/^\s*cấp\s*số\s*nhân\s+(.+)$/gi, (m, body) => '_geometric(' + parseSeq(body) + ')')
      // C(n,k) → combination(n,k)
      .replace(/\bC\s*\(\s*([^,;]+?)\s*[;]\s*([^)]+?)\s*\)/g, 'combinations($1, $2)')
      // P(n,k) → permutations
      .replace(/\bP\s*\(\s*([^,;]+?)\s*[;]\s*([^)]+?)\s*\)/g, 'permutations($1, $2)')
      // n! → factorial(n)
      .replace(/(\d+)\s*!/g, 'factorial($1)')
      // integrate shorthand: integrate(f, x, a, b)
      .replace(/\bintegrate\s*\(/i, '_integrate(')
      // n-th derivative: đạo hàm cấp 2 x^3 [tại x=3]
      .replace(
        /^\s*(đạo\s*hàm\s*cấp|derivative\s*level)\s+(\d+)\s+(?:của\s+)?(.+?)(?:\s+(tại|at)\s+(?:x\s*=\s*)?(-?\d*\.?\d+(?:\/[0-9]+)?|pi|e))?\s*$/gi,
        (m, cmd, n, expr, tai, val) => {
          if (val !== undefined) return `_derivativeNAt(${expr}, ${n}, ${val})`;
          return `_derivativeN(${expr}, ${n})`;
        },
      )
      // derivative at value: đạo hàm expr tại val
      .replace(
        /^\s*(đạo\s*hàm|derivative)\s+(.*?)\s+(tại|at)\s+(?:x\s*=\s*)?(-?\d*\.?\d+(?:\/[0-9]+)?|pi|e)\s*$/gi,
        (m, cmd, expr, tai, val) => {
          return `_derivativeAt(${expr}, ${val})`;
        },
      )
      // derivative shorthand: derivative('f','x') or derivative(f, x)
      .replace(/\bderivative\s*\(/i, '_derivative(')
      // Limit: lim (expr) khi x->0
      .replace(
        /^\s*(lim|giới\s*hạn)\s+(.+?)\s+(?:khi\s+)?([a-zA-Z])\s*(?:->|tiến\s*tới|tiến\s*đến)\s*(-?\d*\.?\d+|pi|e|vô\s*cực|infinity|inf)\s*$/gi,
        (m, cmd, expr, v, val) => {
          let nVal = val;
          if (nVal.match(/vô\s*cực/i) || nVal.match(/inf/i)) nVal = 'Infinity';
          return `_limit(${expr}, ${v}, ${nVal})`;
        },
      )
      // Sum: tổng x^2 từ x=1 đến 10
      .replace(
        /^\s*(tổng|sum)\s+(.+?)\s+(?:từ|from)\s+([a-zA-Z])\s*=\s*(-?\d+)\s+(?:đến|to)\s+(-?\d+)\s*$/gi,
        (m, cmd, expr, v, start, end) => {
          return `_sum(${expr}, ${v}, ${start}, ${end})`;
        },
      )
      // factorize
      .replace(
        /^\s*(phân\s*tích(?:\s*thành\s*nhân\s*tử)?|nhân\s*tử|factor)\s+(.+)$/gi,
        (m, cmd, expr) => {
          return `_factor(${expr})`;
        },
      )
      // Evaluate at: tính x^2+1 tại x=2
      .replace(
        /^\s*(?:tính|giá\s*trị(?:\s*của)?)\s+(.+?)\s+(?:tại|khi)\s+([a-zA-Z])\s*=\s*(-?\d*\.?\d+(?:\/[0-9]+)?|pi|e)\s*$/gi,
        (m, expr, v, val) => {
          return `_evalAt(${expr}, ${v}, ${val})`;
        },
      )
      // Grouped statistics: 'thống kê/trung bình... ghép nhóm từ 10 khoảng cách 5 số khoảng 5 tần số ...' hoặc '(2;4) (4;6)...'
      .replace(
        /^\s*thống\s*kê\s+ghép\s*nhóm\s+(.+)$/gi,
        (m, body) => '_groupAll(' + normGroups(body) + ')',
      )
      .replace(
        /^\s*(?:trung\s*bình|mean)\s+ghép\s*nhóm\s+(.+)$/gi,
        (m, body) => '_groupMean(' + normGroups(body) + ')',
      )
      .replace(
        /^\s*trung\s*vị\s+ghép\s*nhóm\s+(.+)$/gi,
        (m, body) => '_groupMedian(' + normGroups(body) + ')',
      )
      .replace(
        /^\s*tứ\s*phân\s*vị\s+ghép\s*nhóm\s+(.+)$/gi,
        (m, body) => '_groupQuartile(' + normGroups(body) + ')',
      )
      .replace(
        /^\s*(?:phương\s*sai|variance|var)\s+ghép\s*nhóm\s+(.+)$/gi,
        (m, body) => '_groupVar(' + normGroups(body) + ')',
      )
      .replace(
        /^\s*(?:độ\s*lệch\s*chuẩn|std)\s+ghép\s*nhóm\s+(.+)$/gi,
        (m, body) => '_groupStd(' + normGroups(body) + ')',
      )
      // Full statistics report (ungrouped): 'thống kê 2 3 4 tần số 2 4 6'
      .replace(/^\s*thống\s*kê\s+(.+)$/gi, (m, body) => '_statsAll(' + normStats(body) + ')')
      // Counting & probability
      .replace(/^\s*hoán\s*vị\s+(\d+)\s*$/gi, (m, n) => '_perm(' + n + ')')
      .replace(
        /^\s*chỉnh\s*hợp\s+(\d+)\s*(?:chập|,)\s*(\d+)\s*$/gi,
        (m, n, k) => '_arrange(' + n + ',' + k + ')',
      )
      .replace(
        /^\s*tổ\s*hợp\s+(\d+)\s*(?:chập|,)\s*(\d+)\s*$/gi,
        (m, n, k) => '_combine(' + n + ',' + k + ')',
      )
      .replace(
        /^\s*xác\s*suất\s+(-?\d+(?:\.\d+)?)\s*\/\s*(-?\d+(?:\.\d+)?)\s*$/gi,
        (m, a, b) => '_prob(' + a + ',' + b + ')',
      )
      // Conditional probability & Bayes
      .replace(
        /^\s*(?:điều\s*kiện|dieukien|xacsuatdieukien|xac\s*suat\s*dieu\s*kien)\s*\(\s*(-?[\d.]+)\s*[;,]\s*(-?[\d.]+)\s*\)\s*$/gi,
        (m, x, y) => '_condProb(' + x + ',' + y + ')',
      )
      .replace(
        /^\s*bayes\s*\(\s*(-?[\d.]+)\s*[;,]\s*(-?[\d.]+)\s*[;,]\s*(-?[\d.]+)\s*\)\s*$/gi,
        (m, a, b, c) => '_bayes(' + a + ',' + b + ',' + c + ')',
      )
      .replace(
        /^\s*(?:toàn\s*phần|toanphan|xac\s*suat\s*toan\s*phan)\s*\(\s*(-?[\d.]+)\s*[;,]\s*(-?[\d.]+)\s*[;,]\s*(-?[\d.]+)\s*\)\s*$/gi,
        (m, a, b, c) => '_totalProb(' + a + ',' + b + ',' + c + ')',
      )
      // Statistics: phương sai 1; 2; 3; 4
      .replace(
        /^\s*(trung\s*bình|mean|trung\s*vị|median|phương\s*sai|variance|var|độ\s*lệch\s*chuẩn|std)\s+(.+)$/gi,
        (m, cmd, items) => {
          let list = items.replace(/;/g, ',');
          const map = {
            'trung bình': 'mean',
            mean: 'mean',
            'trung vị': 'median',
            median: 'median',
            'phương sai': 'variance',
            variance: 'variance',
            var: 'variance',
            'độ lệch chuẩn': 'std',
            std: 'std',
          };
          const fn = map[cmd.toLowerCase()];
          return `${fn}([${list}])`;
        },
      )
      // angle: góc giữa a và b
      .replace(/^\s*góc\s*(?:giữa)?\s*(.+?)\s*và\s*(.+)\s*$/gi, 'angle($1, $2)')
      // table (lập bảng giá trị)
      .replace(
        /^\s*(lập\s*bảng|table)\s+(.+?)\s+(từ|from)\s+(.+?)\s+(đến|to)\s+(.+?)(?:\s+(bước|step)\s+(.+))?\s*$/gi,
        (m, cmd, fullExpr, tu, start, den, end, buoc, step) => {
          let expr1 = fullExpr;
          let expr2 = '';
          const matchVa = fullExpr.match(/^(.*?)\s+(và|and)\s+(.+)$/i);
          if (matchVa) {
            expr1 = matchVa[1];
            expr2 = matchVa[3];
          }
          return `_table(${expr1}|${expr2}|${start}|${end}|${step || 1})`;
        },
      )
      // ln(x) -> log(x)
      .replace(/\bln\s*\(/gi, 'log(')
      // Geometry shortcuts:
      // vecto AB / vecto A(1,2) B(3,4) / vec(A, B) / vecto(A, B)
      .replace(
        /^\s*(?:vecto|vector|vec)\s+(?:của\s+)?(.+)$/gi,
        (m, body) => '_vector(' + body + ')',
      )
      // trung điểm AB / trung điểm A(1,2) B(3,4) / midpoint
      .replace(
        /^\s*(?:trung\s*điểm|midpoint)\s+(?:của\s+)?(.+)$/gi,
        (m, body) => '_midpoint(' + body + ')',
      )
      // trọng tâm ABC / trọng tâm tam giác ABC / centroid
      .replace(
        /^\s*(?:trọng\s*tâm(?:\s+tam\s*giác)?|centroid)\s+(.+)$/gi,
        (m, body) => '_centroid(' + body + ')',
      )
      // Implicit multiplication for points/vectors e.g. 2A(1,2) -> 2 * A(1,2)
      .replace(/(\d)\s*([A-Za-z]\w*)\s*\(/g, '$1 * $2(')
      // vector assignments: \vec{a}=(1;2) or a=(1;2) or a=(1,2)
      .replace(
        /(?:\vec\{?)?([A-Za-z]\w*)\}?\s*=\s*\(\s*(-?\d*\.?\d+(?:\/[0-9]+)?)\s*[,;]\s*(-?\d*\.?\d+(?:\/[0-9]+)?)(?:\s*[,;]\s*(-?\d*\.?\d+(?:\/[0-9]+)?))?\s*\)/gi,
        (m, name, x, y, z) => {
          if (z !== undefined) return name + ' = [' + x + ', ' + y + ', ' + z + ']';
          return name + ' = [' + x + ', ' + y + ']';
        },
      )
      // Standalone vector tuples with semicolon: (1; 2) -> [1, 2], (1; 2; 3) -> [1, 2, 3]
      .replace(
        /\(\s*(-?\d*\.?\d+(?:\/[0-9]+)?)\s*;\s*(-?\d*\.?\d+(?:\/[0-9]+)?)(?:\s*;\s*(-?\d*\.?\d+(?:\/[0-9]+)?))?\s*\)/g,
        (m, x, y, z) => {
          if (z !== undefined) return '[' + x + ', ' + y + ', ' + z + ']';
          return '[' + x + ', ' + y + ']';
        },
      )
      // strip \vec{} wrapper
      .replace(/\vec\{?([A-Za-z]\w*)\}?/gi, '$1')
      // Vietnamese commands: mapping and wrapping with () if needed
      .replace(
        /^\s*(khai\s*triển|expand|rút\s*gọn|simplify|giải|solve|hệ|system|nguyên\s*hàm|tích\s*phân)\s+(.+)$/gi,
        (m, cmd, body) => {
          const map = {
            'khai triển': 'expand',
            'rút gọn': 'simplify',
            giải: 'solve',
            hệ: 'solve',
            system: 'solve',
            'nguyên hàm': 'integrate',
            'tích phân': 'integrate',
          };
          const c = map[cmd.toLowerCase()] || cmd.toLowerCase();
          return c + '(' + body.trim().replace(/=/, '=-=') + ')'; // Temp mark for solve(x=0)
        },
      )
      .replace(/\bkhai\s*triển\b/gi, 'expand')
      .replace(/\brút\s*gọn\b/gi, 'simplify')
      .replace(/\bhệ\s+phương\s+trình\b/gi, 'solve')
      .replace(/\bgiải\s*phương\s*trình\b/gi, 'solve')
      .replace(/\bgiải\b/gi, 'solve')
      .replace(/\bnguyên\s+hàm\b/gi, 'integrate')
      .replace(/\btích\s+phân\b/gi, 'integrate')
      .replace(/(^|[^_A-Za-z])integrate\s*\(/gi, '$1_integrate(')
      .trim()
  );
}

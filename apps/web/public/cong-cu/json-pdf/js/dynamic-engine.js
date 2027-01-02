(function (ns) {
  'use strict';

  const QUESTION_FIELDS = [
    'question',
    'option_a',
    'option_b',
    'option_c',
    'option_d',
    'correct_option',
    'explanation',
  ];

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function tokenizeExpr(expr) {
    const tokens = [];
    let i = 0;
    const s = String(expr || '');
    while (i < s.length) {
      const ch = s[i];
      if (/\s/.test(ch)) {
        i++;
        continue;
      }
      if (/[0-9.]/.test(ch)) {
        let num = '';
        while (i < s.length && /[0-9.]/.test(s[i])) num += s[i++];
        if (i < s.length && (s[i] === 'e' || s[i] === 'E')) {
          num += s[i++];
          if (i < s.length && (s[i] === '+' || s[i] === '-')) num += s[i++];
          while (i < s.length && /[0-9]/.test(s[i])) num += s[i++];
        }
        const n = Number(num);
        if (Number.isNaN(n)) throw new Error('Invalid number');
        tokens.push({ type: 'num', value: n });
        continue;
      }
      if (ch === '"' || ch === "'") {
        const quote = ch;
        i++;
        let str = '';
        while (i < s.length && s[i] !== quote) {
          if (s[i] === '\\' && i + 1 < s.length) {
            i++;
            str += s[i++];
          } else {
            str += s[i++];
          }
        }
        if (s[i] !== quote) throw new Error('Unterminated string');
        i++;
        tokens.push({ type: 'str', value: str });
        continue;
      }
      if (/[a-zA-Z_]/.test(ch)) {
        let id = '';
        while (i < s.length && /[a-zA-Z0-9_.]/.test(s[i])) id += s[i++];
        tokens.push({ type: 'id', value: id });
        continue;
      }
      const three = s.slice(i, i + 3);
      if (three === '===' || three === '!==') {
        tokens.push({ type: 'op', value: three });
        i += 3;
        continue;
      }
      const two = s.slice(i, i + 2);
      if (['==', '!=', '<=', '>=', '&&', '||', '**'].includes(two)) {
        tokens.push({ type: 'op', value: two });
        i += 2;
        continue;
      }
      if ('+-*/%()?:,<>!'.includes(ch)) {
        tokens.push({ type: 'op', value: ch });
        i++;
        continue;
      }
      throw new Error(`Unexpected char: ${ch}`);
    }
    return tokens;
  }

  function safeEval(expr) {
    const tokens = tokenizeExpr(expr);
    let pos = 0;
    const peek = () => tokens[pos];
    const next = () => tokens[pos++];

    function parseTernary() {
      const cond = parseOr();
      if (peek()?.type === 'op' && peek().value === '?') {
        next();
        const tVal = parseTernary();
        if (next()?.value !== ':') throw new Error("Expected ':'");
        const fVal = parseTernary();
        return cond ? tVal : fVal;
      }
      return cond;
    }

    function parseOr() {
      let left = parseAnd();
      while (peek()?.type === 'op' && peek().value === '||') {
        next();
        const right = parseAnd();
        left = left || right;
      }
      return left;
    }

    function parseAnd() {
      let left = parseEquality();
      while (peek()?.type === 'op' && peek().value === '&&') {
        next();
        const right = parseEquality();
        left = left && right;
      }
      return left;
    }

    function parseEquality() {
      let left = parseComparison();
      while (peek()?.type === 'op' && ['==', '!=', '===', '!=='].includes(peek().value)) {
        const op = next().value;
        const right = parseComparison();
        if (op === '==') left = left == right;
        else if (op === '!=') left = left != right;
        else if (op === '===') left = left === right;
        else left = left !== right;
      }
      return left;
    }

    function parseComparison() {
      let left = parseAdd();
      while (peek()?.type === 'op' && ['<', '<=', '>', '>='].includes(peek().value)) {
        const op = next().value;
        const right = parseAdd();
        if (op === '<') left = left < right;
        else if (op === '<=') left = left <= right;
        else if (op === '>') left = left > right;
        else left = left >= right;
      }
      return left;
    }

    function parseAdd() {
      let left = parseMul();
      while (peek()?.type === 'op' && (peek().value === '+' || peek().value === '-')) {
        const op = next().value;
        const right = parseMul();
        left = op === '+' ? left + right : left - right;
      }
      return left;
    }

    function parseMul() {
      let left = parsePow();
      while (peek()?.type === 'op' && ['*', '/', '%'].includes(peek().value)) {
        const op = next().value;
        const right = parsePow();
        if (op === '*') left *= right;
        else if (op === '/') left /= right;
        else left %= right;
      }
      return left;
    }

    function parsePow() {
      const base = parseUnary();
      if (peek()?.type === 'op' && peek().value === '**') {
        next();
        return base ** parsePow();
      }
      return base;
    }

    function parseUnary() {
      if (peek()?.type === 'op' && ['+', '-', '!'].includes(peek().value)) {
        const op = next().value;
        const val = parseUnary();
        if (op === '+') return +val;
        if (op === '-') return -val;
        return !val;
      }
      return parsePrimary();
    }

    function parsePrimary() {
      const tok = peek();
      if (!tok) throw new Error('Unexpected end of expression');
      if (tok.type === 'num' || tok.type === 'str') {
        next();
        return tok.value;
      }
      if (tok.type === 'op' && tok.value === '(') {
        next();
        const val = parseTernary();
        if (next()?.value !== ')') throw new Error("Expected ')'");
        return val;
      }
      if (tok.type === 'id') {
        next();
        if (tok.value === 'true') return true;
        if (tok.value === 'false') return false;
        if (tok.value.startsWith('Math.')) {
          const prop = tok.value.slice(5);
          if (!Object.prototype.hasOwnProperty.call(Math, prop)) {
            throw new Error(`Unknown Math property: ${prop}`);
          }
          const member = Math[prop];
          if (typeof member === 'function') {
            if (next()?.value !== '(') throw new Error("Expected '('");
            const args = [];
            if (peek()?.value !== ')') {
              args.push(parseTernary());
              while (peek()?.value === ',') {
                next();
                args.push(parseTernary());
              }
            }
            if (next()?.value !== ')') throw new Error("Expected ')'");
            return member(...args);
          }
          return member;
        }
        throw new Error(`Unknown identifier: ${tok.value}`);
      }
      throw new Error(`Unexpected token: ${tok.value}`);
    }

    const result = parseTernary();
    if (pos !== tokens.length) throw new Error('Unexpected trailing tokens');
    return result;
  }

  function resolveDynamicQuestion(q) {
    if (!q || !q.is_dynamic) return q;

    const vars = {};
    const combined = QUESTION_FIELDS.map((f) => q[f] || '').join(' ');
    const defRegex = /!([a-zA-Z]\w*)(?::(-?\d+):(-?\d+)|\(([^)]+)\)|#(-?\d+))?!/g;

    let m;
    while ((m = defRegex.exec(combined)) !== null) {
      const name = m[1];
      if (vars[name] !== undefined) continue;

      if (m[2] !== undefined && m[3] !== undefined) {
        vars[name] = randInt(+m[2], +m[3]);
      } else if (m[4] !== undefined) {
        const arr = m[4].split(',').map((s) => s.trim());
        const pick = arr[Math.floor(Math.random() * arr.length)];
        vars[name] = isNaN(Number(pick)) ? pick : Number(pick);
      } else if (m[5] !== undefined) {
        let v = +m[5];
        while (v === +m[5]) v = randInt(-10, 10);
        vars[name] = v;
      } else {
        vars[name] = randInt(-10, 10);
      }
    }

    const replaceText = (str) => {
      if (!str) return '';
      let out = str.replace(defRegex, (_, n) => (vars[n] !== undefined ? vars[n] : _));
      out = out.replace(/\{tinh:\s*([^}]+)\}/gi, (_, expr) => {
        try {
          const val = safeEval(expr);
          return Number.isInteger(val) ? val : Math.round(val * 100) / 100;
        } catch {
          return expr;
        }
      });
      out = out.replace(/iff\(([^,]+),([^,]+),([^)]+)\)/gi, (_, c, t, f) => {
        try {
          return safeEval(c) ? t.trim() : f.trim();
        } catch {
          return t.trim();
        }
      });
      return out;
    };

    const cloned = { ...q };
    QUESTION_FIELDS.forEach((f) => {
      if (cloned[f]) cloned[f] = replaceText(cloned[f]);
    });
    return cloned;
  }

  function ensureSvgViewBox(svgTag) {
    let out = String(svgTag || '');
    if (!/\bxmlns\s*=/i.test(out)) {
      out = out.replace(/<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
    }
    if (!/\bviewBox\s*=/i.test(out)) {
      const wMatch = out.match(/\bwidth\s*=\s*["']?(\d+(?:\.\d+)?)(?:px)?["']?/i);
      const hMatch = out.match(/\bheight\s*=\s*["']?(\d+(?:\.\d+)?)(?:px)?["']?/i);
      if (wMatch && hMatch) {
        out = out.replace(/<svg\b/i, `<svg viewBox="0 0 ${wMatch[1]} ${hMatch[1]}"`);
      }
    }
    return out;
  }

  function formatContent(raw) {
    if (!raw) return '';
    let str = String(raw);
    if (str.includes('<svg')) {
      str = str.replace(/<svg\b[^>]*>/gi, ensureSvgViewBox);
    }
    return str.includes('<svg') || str.includes('<table') ? str : str.replace(/\n/g, '<br>');
  }

  function stripPrefix(text) {
    return text
      ? String(text)
          .replace(/^\s*[A-Da-d][.)]\s*/, '')
          .trim()
      : '';
  }

  function parseCssLengthToPx(rawVal) {
    if (!rawVal) return 0;
    const m = String(rawVal)
      .trim()
      .match(/^(\d+(?:\.\d+)?)\s*(px|pt|mm|cm|in)?$/i);
    if (!m) return 0;
    const num = parseFloat(m[1]);
    const unit = (m[2] || 'px').toLowerCase();
    if (unit === 'pt') return num * 1.3333;
    if (unit === 'mm') return num * 3.7795;
    if (unit === 'cm') return num * 37.795;
    if (unit === 'in') return num * 96;
    return num;
  }

  function extractTagDimensions(tagHtml) {
    let w = 0;
    let h = 0;

    const vbMatch = tagHtml.match(
      /\bviewBox\s*=\s*["']?\s*[-+\d.]+\s+[-+\d.]+\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s*["']?/i,
    );
    if (vbMatch) {
      w = parseFloat(vbMatch[1]) || 0;
      h = parseFloat(vbMatch[2]) || 0;
    }

    const wAttr =
      tagHtml.match(/\bwidth\s*=\s*["']([^"']+)["']/i) ||
      tagHtml.match(/\bwidth\s*=\s*(\d+(?:\.\d+)?)/i);
    const hAttr =
      tagHtml.match(/\bheight\s*=\s*["']([^"']+)["']/i) ||
      tagHtml.match(/\bheight\s*=\s*(\d+(?:\.\d+)?)/i);
    const wStyle = tagHtml.match(/\bstyle\s*=\s*["'][^"']*\bwidth\s*:\s*([^;"']+)/i);
    const hStyle = tagHtml.match(/\bstyle\s*=\s*["'][^"']*\bheight\s*:\s*([^;"']+)/i);

    const parsedW = parseCssLengthToPx((wStyle && wStyle[1]) || (wAttr && wAttr[1]));
    const parsedH = parseCssLengthToPx((hStyle && hStyle[1]) || (hAttr && hAttr[1]));

    if (parsedW > 0) w = parsedW;
    if (parsedH > 0) h = parsedH;

    return { w, h };
  }

  function isWideTableMedia(mediaHtml) {
    if (!mediaHtml) return false;
    if (/<table\b/i.test(mediaHtml)) return true;

    const { w, h } = extractTagDimensions(mediaHtml);
    if (w > 0 && h > 0) {
      const ratio = w / h;
      if (ratio >= 1.55) return true;
      if (w >= 300 && ratio >= 1.35) return true;
      if (ratio >= 1.25 && /(?:y'|f'\s*\(|\\infty|∞|Tần số|Nhóm|Bảng)/i.test(mediaHtml)) {
        return true;
      }
      return false;
    }

    return w >= 320;
  }

  function extractStemMedia(q) {
    const raw = String((q && q.question) || '');
    const sideMediaParts = [];
    const appendedCenterParts = [];

    // Support optional dedicated media fields if present in JSON
    if (q && q.svg && String(q.svg).includes('<svg')) {
      const svgHtml = ensureSvgViewBox(String(q.svg));
      if (isWideTableMedia(svgHtml)) {
        appendedCenterParts.push(`<div class="stem-media-center">${svgHtml}</div>`);
      } else {
        sideMediaParts.push(svgHtml);
      }
    }
    if (q && q.image && String(q.image).trim()) {
      const imgVal = String(q.image).trim();
      const imgHtml = imgVal.startsWith('<img')
        ? imgVal
        : `<img src="${imgVal}" alt="Hình minh họa" />`;
      if (isWideTableMedia(imgHtml)) {
        appendedCenterParts.push(`<div class="stem-media-center">${imgHtml}</div>`);
      } else {
        sideMediaParts.push(imgHtml);
      }
    }

    // Keep HTML <table> (bảng biến thiên, bảng số liệu thống kê) centered full-width in stem
    if (/<table\b/i.test(raw)) {
      return {
        hasMedia: false,
        textHtml: raw + appendedCenterParts.join(''),
        mediaHtml: '',
      };
    }

    let textHtml = raw;

    // Extract inline <svg>...</svg>: wide tables stay centered in stem, compact graphs/3D go right
    textHtml = textHtml.replace(/<svg\b[\s\S]*?<\/svg>/gi, (match) => {
      const svgHtml = ensureSvgViewBox(match);
      if (isWideTableMedia(svgHtml)) {
        return `<div class="stem-media-center">${svgHtml}</div>`;
      }
      sideMediaParts.push(svgHtml);
      return '';
    });

    // Extract inline <img ...>: wide tables stay centered in stem, compact images go right
    textHtml = textHtml.replace(/<img\b[^>]*>/gi, (match) => {
      if (isWideTableMedia(match)) {
        return `<div class="stem-media-center">${match}</div>`;
      }
      sideMediaParts.push(match);
      return '';
    });

    if (appendedCenterParts.length > 0) {
      textHtml += appendedCenterParts.join('');
    }

    if (sideMediaParts.length === 0) {
      return { hasMedia: false, textHtml, mediaHtml: '' };
    }

    // Clean empty wrapper tags and trailing line breaks left behind
    textHtml = textHtml
      .replace(/<(div|p|center|figure|span)\b[^>]*>\s*(?:<br\s*\/?>\s*)*<\/\1>/gi, '')
      .replace(/(?:<br\s*\/?>|\s)+$/gi, '')
      .trim();

    return {
      hasMedia: true,
      textHtml,
      mediaHtml: sideMediaParts.join(''),
    };
  }

  function detectCols(q, pref, isCompact = false) {
    if (pref !== 'auto') return `cols-${pref}`;
    const opts = [q.option_a, q.option_b, q.option_c, q.option_d].map((o) => String(o || ''));
    if (opts.some((o) => o.includes('<svg') || o.includes('<img'))) return 'cols-2';
    const maxLen = Math.max(
      ...opts.map((o) => o.replace(/\\frac|\\dfrac|\\sqrt|\\mathbb|\\vec/g, 'xx').length),
    );
    const max4 = isCompact ? 14 : 18;
    const max2 = isCompact ? 40 : 55;
    return maxLen <= max4 ? 'cols-4' : maxLen <= max2 ? 'cols-2' : 'cols-1';
  }

  function formatMsqAns(str) {
    const set = new Set(
      String(str || '')
        .toUpperCase()
        .split(',')
        .map((s) => s.trim()),
    );
    return ['A', 'B', 'C', 'D']
      .map((k, i) => `${String.fromCharCode(97 + i)}) ${set.has(k) ? 'Đ' : 'S'}`)
      .join(' – ');
  }

  function groupQuestions(questions) {
    return {
      mcq: questions.filter((q) => (q.type || '').toLowerCase() === 'mcq'),
      msq: questions.filter((q) => (q.type || '').toLowerCase() === 'msq'),
      sa: questions.filter((q) => (q.type || '').toLowerCase() === 'sa'),
      tl: questions.filter((q) => (q.type || '').toLowerCase() === 'tl'),
    };
  }

  ns.engine = {
    resolveDynamicQuestion,
    formatContent,
    stripPrefix,
    extractStemMedia,
    detectCols,
    formatMsqAns,
    groupQuestions,
  };
})((window.ExamPDF = window.ExamPDF || {}));

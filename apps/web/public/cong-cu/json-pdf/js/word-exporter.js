/* global DOMParser, atob, TextEncoder, Image, TextDecoder, fetch, createImageBitmap */
(function (ns) {
  'use strict';

  const XML_DECL = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';

  const FONT_NAME_MAP = {
    times: 'Times New Roman',
    stix: 'STIX Two Text',
    garamond: 'EB Garamond',
    sans: 'Be Vietnam Pro',
  };

  const A4_WIDTH_TWIPS = 11906;
  const A4_HEIGHT_TWIPS = 16838;

  const MARGIN_MM_MAP = {
    narrow: { top: 10, right: 11, bottom: 12, left: 12 },
    normal: { top: 14, right: 15, bottom: 16, left: 16 },
    wide: { top: 18, right: 20, bottom: 20, left: 20 },
  };

  const DOUBLE_STRUCK_MAP = {
    A: '\uD835\uDD38',
    B: '\uD835\uDD39',
    C: '\u2102',
    D: '\uD835\uDD3B',
    E: '\uD835\uDD3C',
    F: '\uD835\uDD3D',
    G: '\uD835\uDD3E',
    H: '\u210D',
    I: '\uD835\uDD40',
    J: '\uD835\uDD41',
    K: '\uD835\uDD42',
    L: '\uD835\uDD43',
    M: '\uD835\uDD44',
    N: '\u2115',
    O: '\uD835\uDD46',
    P: '\u2119',
    Q: '\u211A',
    R: '\u211D',
    S: '\uD835\uDD4A',
    T: '\uD835\uDD4B',
    U: '\uD835\uDD4C',
    V: '\uD835\uDD4D',
    W: '\uD835\uDD4E',
    X: '\uD835\uDD4F',
    Y: '\uD835\uDD50',
    Z: '\u2124',
  };

  const NARY_OPS = new Set([
    '\u222B', // ∫
    '\u222C', // ∬
    '\u222D', // ∭
    '\u222E', // ∮
    '\u222F', // ∯
    '\u2230', // ∰
    '\u2211', // ∑
    '\u220F', // ∏
    '\u2210', // ∐
    '\u22C3', // ⋃
    '\u22C2', // ⋂
    '\u2A01', // ⨁
    '\u2A02', // ⨂
  ]);

  const LIMIT_FUNCS = new Set([
    'lim',
    'liminf',
    'limsup',
    'max',
    'min',
    'sup',
    'inf',
    'det',
    'gcd',
  ]);

  const OPEN_FENCES = new Set([
    '(',
    '[',
    '{',
    '|',
    '\u2016',
    '\u27E8',
    '\u230A',
    '\u2308',
    '\u007C',
  ]);
  const CLOSE_FENCES = new Set([
    ')',
    ']',
    '}',
    '|',
    '\u2016',
    '\u27E9',
    '\u230B',
    '\u2309',
    '\u007C',
  ]);

  const NARY_STOP_OPS = new Set([
    '+',
    '-',
    '\u2212',
    '=',
    '<',
    '>',
    '\u2264',
    '\u2265',
    '\u2260',
    '\u2248',
    '\u2261',
    '\u21D4',
    '\u21D2',
    '\u21D0',
    '\u2192',
    ',',
    ';',
    ':',
    '\u2228',
    '\u2227',
  ]);

  const FALLBACK_SYMBOLS = {
    '\\alpha': 'α',
    '\\beta': 'β',
    '\\gamma': 'γ',
    '\\delta': 'δ',
    '\\varepsilon': 'ε',
    '\\epsilon': 'ε',
    '\\zeta': 'ζ',
    '\\eta': 'η',
    '\\theta': 'θ',
    '\\vartheta': 'ϑ',
    '\\iota': 'ι',
    '\\kappa': 'κ',
    '\\lambda': 'λ',
    '\\mu': 'μ',
    '\\nu': 'ν',
    '\\xi': 'ξ',
    '\\pi': 'π',
    '\\rho': 'ρ',
    '\\sigma': 'σ',
    '\\tau': 'τ',
    '\\upsilon': 'υ',
    '\\varphi': 'φ',
    '\\phi': 'ϕ',
    '\\chi': 'χ',
    '\\psi': 'ψ',
    '\\omega': 'ω',
    '\\Gamma': 'Γ',
    '\\Delta': 'Δ',
    '\\Theta': 'Θ',
    '\\Lambda': 'Λ',
    '\\Xi': 'Ξ',
    '\\Pi': 'Π',
    '\\Sigma': 'Σ',
    '\\Upsilon': 'Υ',
    '\\Phi': 'Φ',
    '\\Psi': 'Ψ',
    '\\Omega': 'Ω',
    '\\le': '≤',
    '\\leq': '≤',
    '\\leqslant': '≤',
    '\\ge': '≥',
    '\\geq': '≥',
    '\\geqslant': '≥',
    '\\ne': '≠',
    '\\neq': '≠',
    '\\approx': '≈',
    '\\equiv': '≡',
    '\\sim': '∼',
    '\\simeq': '≃',
    '\\cong': '≅',
    '\\infty': '∞',
    '\\pm': '±',
    '\\mp': '∓',
    '\\times': '×',
    '\\div': '÷',
    '\\cdot': '⋅',
    '\\circ': '∘',
    '\\to': '→',
    '\\rightarrow': '→',
    '\\leftarrow': '←',
    '\\leftrightarrow': '↔',
    '\\Rightarrow': '⇒',
    '\\implies': '⇒',
    '\\Leftarrow': '⇐',
    '\\Leftrightarrow': '⇔',
    '\\iff': '⇔',
    '\\in': '∈',
    '\\notin': '∉',
    '\\subset': '⊂',
    '\\subseteq': '⊆',
    '\\supset': '⊃',
    '\\supseteq': '⊇',
    '\\setminus': '∖',
    '\\cup': '∪',
    '\\cap': '∩',
    '\\emptyset': '∅',
    '\\varnothing': '∅',
    '\\forall': '∀',
    '\\exists': '∃',
    '\\partial': '∂',
    '\\nabla': '∇',
    '\\int': '∫',
    '\\iint': '∬',
    '\\iiint': '∭',
    '\\oint': '∮',
    '\\sum': '∑',
    '\\prod': '∏',
    '\\angle': '∠',
    '\\perp': '⊥',
    '\\parallel': '∥',
    '\\ldots': '…',
    '\\cdots': '⋯',
    '\\dots': '…',
    '\\{': '{',
    '\\}': '}',
    '\\left': '',
    '\\right': '',
    '\\quad': '  ',
    '\\qquad': '    ',
    '\\,': ' ',
    '\\;': ' ',
    '\\:': ' ',
    '\\!': '',
    '\\displaystyle': '',
    '\\textstyle': '',
    '\\scriptstyle': '',
    '\\scriptscriptstyle': '',
  };

  // ==================== XML & UNIT HELPERS ====================

  function escapeXml(str) {
    return (
      String(str == null ? '' : str)
        // eslint-disable-next-line no-control-regex
        .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;')
    );
  }

  function decodeHtmlEntities(str) {
    return String(str == null ? '' : str)
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
      .replace(/&#39;|&apos;/gi, "'")
      .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(parseInt(n, 10)))
      .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)));
  }

  function stripInvisibleMathChars(str) {
    return String(str == null ? '' : str).replace(/[\u2061-\u2064\uFEFF]/g, '');
  }

  function hexColor(hex, fallback) {
    let clean = String(hex || '')
      .trim()
      .replace(/^#/, '');
    if (/^[0-9a-fA-F]{3}$/.test(clean)) {
      clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
    }
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
      return (fallback || '111827').replace(/^#/, '').toUpperCase();
    }
    return clean.toUpperCase();
  }

  function blendHexWithWhite(hex, alpha) {
    const a = Math.max(0, Math.min(1, Number(alpha) || 0));
    const clean = hexColor(hex, '111827');
    const r = Math.round(255 * (1 - a) + parseInt(clean.slice(0, 2), 16) * a);
    const g = Math.round(255 * (1 - a) + parseInt(clean.slice(2, 4), 16) * a);
    const b = Math.round(255 * (1 - a) + parseInt(clean.slice(4, 6), 16) * a);
    const toHex = (n) => n.toString(16).padStart(2, '0').toUpperCase();
    return `${toHex(r)}${toHex(g)}${toHex(b)}`;
  }

  function mapFontFamily(fontKey) {
    return FONT_NAME_MAP[fontKey] || 'Times New Roman';
  }

  function parseFontSizeHalfPt(fontSizeStr) {
    const m = String(fontSizeStr || '12pt').match(/(\d+(?:\.\d+)?)/);
    const pt = m ? parseFloat(m[1]) : 12;
    return Math.round(Math.max(8, Math.min(24, pt)) * 2);
  }

  function mmToTwips(mm) {
    return Math.round(Number(mm) * 56.6929);
  }

  function marginTwips(marginKey) {
    const m = MARGIN_MM_MAP[marginKey] || MARGIN_MM_MAP.normal;
    return {
      top: mmToTwips(m.top),
      right: mmToTwips(m.right),
      bottom: mmToTwips(m.bottom),
      left: mmToTwips(m.left),
      header: mmToTwips(7),
      footer: mmToTwips(7),
    };
  }

  function makeOmmlRunProps(szHalfPt, extra) {
    const sz = szHalfPt || 24;
    return `<w:rPr><w:rFonts w:ascii="Cambria Math" w:hAnsi="Cambria Math" w:cs="Cambria Math"/>${extra || ''}<w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/></w:rPr>`;
  }

  function makeOmmlRun(text, szHalfPt, mrPrInner, wrPrExtra) {
    if (text === '') return '';
    const rPrXml = mrPrInner ? `<m:rPr>${mrPrInner}</m:rPr>` : '';
    const wRPrXml = makeOmmlRunProps(szHalfPt, wrPrExtra);
    return `<m:r>${rPrXml}${wRPrXml}<m:t xml:space="preserve">${escapeXml(text)}</m:t></m:r>`;
  }

  function makeOmmlCtrlPr(szHalfPt) {
    return `<m:ctrlPr>${makeOmmlRunProps(szHalfPt)}</m:ctrlPr>`;
  }

  function toDoubleStruck(text) {
    return Array.from(String(text || ''))
      .map((ch) => {
        if (DOUBLE_STRUCK_MAP[ch]) return DOUBLE_STRUCK_MAP[ch];
        const code = ch.charCodeAt(0);
        if (code >= 65 && code <= 90) {
          return String.fromCodePoint(0x1d538 + (code - 65));
        }
        if (code >= 97 && code <= 122) {
          return String.fromCodePoint(0x1d552 + (code - 97));
        }
        return ch;
      })
      .join('');
  }

  // ==================== VIETNAMESE TEXT PROTECTION ====================

  function findBalancedBrace(str, openIdx) {
    let depth = 0;
    for (let i = openIdx; i < str.length; i++) {
      if (str[i] === '\\' && i + 1 < str.length) {
        i++;
        continue;
      }
      if (str[i] === '{') depth++;
      else if (str[i] === '}') {
        depth--;
        if (depth === 0) return i;
      }
    }
    return -1;
  }

  function protectNonAsciiMathText(latex) {
    const tokens = [];
    const cmdRe = /\\(text|textbf|textit|textrm|mbox)\s*\{/g;
    let out = '';
    let lastIdx = 0;
    let m;

    while ((m = cmdRe.exec(latex)) !== null) {
      const openIdx = cmdRe.lastIndex - 1;
      const closeIdx = findBalancedBrace(latex, openIdx);
      if (closeIdx === -1) break;

      const inner = latex.slice(openIdx + 1, closeIdx);
      if (/[\x80-\uFFFF]/.test(inner)) {
        const token = `VNTXTTOKEN${tokens.length}Z`;
        tokens.push({ token, value: inner });
        out += latex.slice(lastIdx, m.index) + `\\${m[1]}{${token}}`;
        lastIdx = closeIdx + 1;
        cmdRe.lastIndex = closeIdx + 1;
      } else {
        cmdRe.lastIndex = closeIdx + 1;
      }
    }

    out += latex.slice(lastIdx);
    return { latex: out, tokens };
  }

  function restoreNonAsciiMathText(ommlXml, tokens) {
    let out = ommlXml;
    for (let i = 0; i < tokens.length; i++) {
      const { token, value } = tokens[i];
      out = out.split(token).join(escapeXml(value));
    }
    return out;
  }

  // ==================== LATEX -> MATHTYPE (TOGGLE TEX) ====================

  function normalizeLatexForMathType(latex, displayMode) {
    let s = String(latex == null ? '' : latex).trim();
    if (!s) return '';

    s = s
      .replace(/\\dfrac\b/g, '\\frac')
      .replace(/\\tfrac\b/g, '\\frac')
      .replace(/\\cfrac\b/g, '\\frac')
      .replace(/\\leqslant\b/g, '\\le')
      .replace(/\\geqslant\b/g, '\\ge')
      .replace(/\\implies\b/g, '\\Rightarrow')
      .replace(/\\iff\b/g, '\\Leftrightarrow')
      .replace(/\\varnothing\b/g, '\\emptyset')
      .replace(/\\dots\b/g, '\\ldots')
      .replace(/\\(displaystyle|textstyle|scriptstyle|scriptscriptstyle)\b\s*/g, '')
      .replace(/\\begin\{aligned\}([\s\S]*?)\\end\{aligned\}/g, '\\begin{array}{l}$1\\end{array}')
      .replace(/\s+/g, ' ')
      .trim();

    return displayMode ? `$$${s}$$` : `$${s}$`;
  }

  // ==================== MATHML -> OMML CONVERTER ====================

  function getElChildren(node) {
    const res = [];
    const list = node && node.childNodes ? node.childNodes : [];
    for (let i = 0; i < list.length; i++) {
      if (list[i].nodeType === 1) res.push(list[i]);
    }
    return res;
  }

  function tagOf(node) {
    if (!node || node.nodeType !== 1) return '';
    return String(node.localName || node.tagName || '').toLowerCase();
  }

  function textOf(node) {
    return stripInvisibleMathChars(node && node.textContent ? node.textContent : '');
  }

  function isFenceMo(node, kind) {
    if (!node || tagOf(node) !== 'mo') return false;
    const txt = textOf(node).trim();
    const fenceAttr = node.getAttribute && node.getAttribute('fence');
    if (fenceAttr === 'true') {
      if (kind === 'open') return OPEN_FENCES.has(txt);
      if (kind === 'close') return CLOSE_FENCES.has(txt) || txt === '';
      return true;
    }
    return false;
  }

  function isNaryBase(node) {
    if (!node) return null;
    const t = tagOf(node);
    if (t === 'mo') {
      const txt = textOf(node).trim();
      if (NARY_OPS.has(txt)) return txt;
    }
    if (t === 'mrow' || t === 'mstyle') {
      const ch = getElChildren(node);
      if (ch.length === 1) return isNaryBase(ch[0]);
    }
    return null;
  }

  function isLimitFuncBase(node) {
    if (!node) return false;
    const t = tagOf(node);
    if (t === 'mi' || t === 'mo' || t === 'mtext') {
      return LIMIT_FUNCS.has(textOf(node).trim());
    }
    if (t === 'mrow' || t === 'mstyle') {
      const ch = getElChildren(node);
      const nonEmpty = ch.filter((c) => textOf(c).trim() !== '');
      if (nonEmpty.length === 1) return isLimitFuncBase(nonEmpty[0]);
    }
    return false;
  }

  function tryRecombineTextAccent(node) {
    // Backup recombiner if KaTeX split an accented character inside <mtext> into <mover>
    const t = tagOf(node);
    if (t !== 'mover') return null;
    const ch = getElChildren(node);
    if (ch.length !== 2) return null;
    const accent = textOf(ch[1]).trim();
    const map = {
      '\u00B4': '\u0301',
      '\u02CA': '\u0301',
      '\u0301': '\u0301',
      '`': '\u0300',
      '\u02CB': '\u0300',
      '\u0300': '\u0300',
      '^': '\u0302',
      '\u02C6': '\u0302',
      '\u0302': '\u0302',
      '~': '\u0303',
      '\u02DC': '\u0303',
      '\u0303': '\u0303',
      '\u02D8': '\u0306',
      '\u0306': '\u0306',
    };
    const comb = map[accent];
    if (!comb) return null;

    let baseStr = null;
    if (tagOf(ch[0]) === 'mtext') {
      baseStr = textOf(ch[0]).replace(/\u0131/g, 'i');
    } else if (tagOf(ch[0]) === 'mover') {
      baseStr = tryRecombineTextAccent(ch[0]);
    }
    if (baseStr === null || baseStr.length === 0) return null;
    return (baseStr + comb).normalize('NFC');
  }

  function getTableColAlign(mtableNode) {
    const raw = (mtableNode.getAttribute && mtableNode.getAttribute('columnalign')) || '';
    const first = raw.trim().split(/\s+/)[0] || 'center';
    if (first === 'left' || first === 'right' || first === 'center') return first;
    return 'center';
  }

  function mathmlNodeToOmml(node, sz) {
    if (!node) return '';
    if (node.nodeType === 3) {
      const txt = stripInvisibleMathChars(node.nodeValue || '');
      return txt.trim() ? makeOmmlRun(txt, sz, '<m:nor/>', '') : '';
    }
    if (node.nodeType !== 1) return '';

    const tag = tagOf(node);
    const children = getElChildren(node);

    switch (tag) {
      case 'math':
      case 'semantics': {
        const first = children.find(
          (c) => tagOf(c) !== 'annotation' && tagOf(c) !== 'annotation-xml',
        );
        return first ? mathmlNodeToOmml(first, sz) : '';
      }

      case 'annotation':
      case 'annotation-xml':
        return '';

      case 'mstyle':
      case 'mpadded':
      case 'mphantom':
      case 'merror':
        return convertSequence(children, sz);

      case 'mi': {
        let txt = textOf(node);
        if (!txt) return '';
        const mv = (node.getAttribute && node.getAttribute('mathvariant')) || '';
        if (mv === 'double-struck') {
          txt = toDoubleStruck(txt);
          return makeOmmlRun(txt, sz, '<m:sty m:val="p"/>', '');
        }
        if (mv === 'bold') {
          return makeOmmlRun(txt, sz, '<m:sty m:val="b"/>', '');
        }
        if (mv === 'bold-italic') {
          return makeOmmlRun(txt, sz, '<m:sty m:val="bi"/>', '');
        }
        if (mv === 'normal' || Array.from(txt).length > 1) {
          return makeOmmlRun(txt, sz, '<m:nor/>', '');
        }
        return makeOmmlRun(txt, sz, '', '');
      }

      case 'mn': {
        const txt = textOf(node);
        if (!txt) return '';
        return makeOmmlRun(txt, sz, '', '');
      }

      case 'mo': {
        let txt = textOf(node);
        if (!txt) return '';
        // Convert minus U+2212 to keep math spacing crisp (Word handles U+2212 natively)
        if (txt === '\u2019') txt = "'";
        return makeOmmlRun(txt, sz, '<m:sty m:val="p"/>', '');
      }

      case 'mtext': {
        const txt = textOf(node).replace(/\u00A0/g, ' ');
        if (!txt) return '';
        return makeOmmlRun(txt, sz, '<m:nor/>', '');
      }

      case 'mspace':
        return makeOmmlRun(' ', sz, '<m:nor/>', '');

      case 'mfrac': {
        if (children.length < 2) return convertSequence(children, sz);
        const lt = (node.getAttribute && node.getAttribute('linethickness')) || '';
        const isNoBar = lt === '0' || lt === '0px' || lt === '0em' || lt === '0pt';
        const fPr = `<m:fPr>${isNoBar ? '<m:type m:val="noBar"/>' : ''}${makeOmmlCtrlPr(sz)}</m:fPr>`;
        return `<m:f>${fPr}<m:num>${mathmlNodeToOmml(children[0], sz)}</m:num><m:den>${mathmlNodeToOmml(children[1], sz)}</m:den></m:f>`;
      }

      case 'msqrt': {
        const radPr = `<m:radPr><m:degHide m:val="1"/>${makeOmmlCtrlPr(sz)}</m:radPr>`;
        return `<m:rad>${radPr}<m:deg/><m:e>${convertSequence(children, sz)}</m:e></m:rad>`;
      }

      case 'mroot': {
        if (children.length < 2) return convertSequence(children, sz);
        const radPr = `<m:radPr>${makeOmmlCtrlPr(sz)}</m:radPr>`;
        return `<m:rad>${radPr}<m:deg>${mathmlNodeToOmml(children[1], sz)}</m:deg><m:e>${mathmlNodeToOmml(children[0], sz)}</m:e></m:rad>`;
      }

      case 'msup': {
        if (children.length < 2) return convertSequence(children, sz);
        const naryChr = isNaryBase(children[0]);
        if (naryChr) {
          return buildNaryXml(
            naryChr,
            '',
            mathmlNodeToOmml(children[1], sz),
            makeOmmlRun(' ', sz, '', ''),
            'subSup',
            sz,
          );
        }
        return `<m:sSup><m:sSupPr>${makeOmmlCtrlPr(sz)}</m:sSupPr><m:e>${mathmlNodeToOmml(children[0], sz)}</m:e><m:sup>${mathmlNodeToOmml(children[1], sz)}</m:sup></m:sSup>`;
      }

      case 'msub': {
        if (children.length < 2) return convertSequence(children, sz);
        const naryChr = isNaryBase(children[0]);
        if (naryChr) {
          return buildNaryXml(
            naryChr,
            mathmlNodeToOmml(children[1], sz),
            '',
            makeOmmlRun(' ', sz, '', ''),
            'subSup',
            sz,
          );
        }
        if (isLimitFuncBase(children[0])) {
          return `<m:limLow><m:limLowPr>${makeOmmlCtrlPr(sz)}</m:limLowPr><m:e>${mathmlNodeToOmml(children[0], sz)}</m:e><m:lim>${mathmlNodeToOmml(children[1], sz)}</m:lim></m:limLow>`;
        }
        return `<m:sSub><m:sSubPr>${makeOmmlCtrlPr(sz)}</m:sSubPr><m:e>${mathmlNodeToOmml(children[0], sz)}</m:e><m:sub>${mathmlNodeToOmml(children[1], sz)}</m:sub></m:sSub>`;
      }

      case 'msubsup': {
        if (children.length < 3) return convertSequence(children, sz);
        const naryChr = isNaryBase(children[0]);
        if (naryChr) {
          return buildNaryXml(
            naryChr,
            mathmlNodeToOmml(children[1], sz),
            mathmlNodeToOmml(children[2], sz),
            makeOmmlRun(' ', sz, '', ''),
            'subSup',
            sz,
          );
        }
        return `<m:sSubSup><m:sSubSupPr>${makeOmmlCtrlPr(sz)}</m:sSubSupPr><m:e>${mathmlNodeToOmml(children[0], sz)}</m:e><m:sub>${mathmlNodeToOmml(children[1], sz)}</m:sub><m:sup>${mathmlNodeToOmml(children[2], sz)}</m:sup></m:sSubSup>`;
      }

      case 'mover': {
        const recombined = tryRecombineTextAccent(node);
        if (recombined !== null) {
          return makeOmmlRun(recombined, sz, '<m:nor/>', '');
        }
        if (children.length < 2) return convertSequence(children, sz);
        const baseXml = mathmlNodeToOmml(children[0], sz);
        const topRaw = textOf(children[1]).trim();
        const topXml = mathmlNodeToOmml(children[1], sz);

        // Overbar
        if (['\u203E', '\u00AF', '\u2015', '\u0304', '\u0305', '_'].includes(topRaw)) {
          return `<m:bar><m:barPr><m:pos m:val="top"/>${makeOmmlCtrlPr(sz)}</m:barPr><m:e>${baseXml}</m:e></m:bar>`;
        }
        // Overbrace
        if (['\u23DE', '\uFE37'].includes(topRaw)) {
          return `<m:groupChr><m:groupChrPr><m:chr m:val="\u23DE"/><m:pos m:val="top"/><m:vertJc m:val="bot"/>${makeOmmlCtrlPr(sz)}</m:groupChrPr><m:e>${baseXml}</m:e></m:groupChr>`;
        }
        // Over-arc (overparen / overfrown)
        if (['\u23DC', '\u2322', '\u23E0'].includes(topRaw)) {
          return `<m:groupChr><m:groupChrPr><m:chr m:val="\u23DC"/><m:pos m:val="top"/><m:vertJc m:val="bot"/>${makeOmmlCtrlPr(sz)}</m:groupChrPr><m:e>${baseXml}</m:e></m:groupChr>`;
        }
        // Vector / arrow accent
        if (['\u20D7', '\u2192', '\u27F6', '\u21C0', '\u2190', '\u2194'].includes(topRaw)) {
          const chr = topRaw === '\u2190' ? '\u20D6' : topRaw === '\u2194' ? '\u20E1' : '\u20D7';
          return `<m:acc><m:accPr><m:chr m:val="${chr}"/>${makeOmmlCtrlPr(sz)}</m:accPr><m:e>${baseXml}</m:e></m:acc>`;
        }
        // Hat / widehat
        if (['^', '\u02C6', '\u0302'].includes(topRaw)) {
          return `<m:acc><m:accPr><m:chr m:val="\u0302"/>${makeOmmlCtrlPr(sz)}</m:accPr><m:e>${baseXml}</m:e></m:acc>`;
        }
        // Tilde / widetilde
        if (['~', '\u02DC', '\u0303'].includes(topRaw)) {
          return `<m:acc><m:accPr><m:chr m:val="\u0303"/>${makeOmmlCtrlPr(sz)}</m:accPr><m:e>${baseXml}</m:e></m:acc>`;
        }
        // Dot / ddot
        if (['\u02D9', '\u0307', '.'].includes(topRaw)) {
          return `<m:acc><m:accPr><m:chr m:val="\u0307"/>${makeOmmlCtrlPr(sz)}</m:accPr><m:e>${baseXml}</m:e></m:acc>`;
        }
        if (['\u00A8', '\u0308'].includes(topRaw)) {
          return `<m:acc><m:accPr><m:chr m:val="\u0308"/>${makeOmmlCtrlPr(sz)}</m:accPr><m:e>${baseXml}</m:e></m:acc>`;
        }
        return `<m:limUpp><m:limUppPr>${makeOmmlCtrlPr(sz)}</m:limUppPr><m:e>${baseXml}</m:e><m:lim>${topXml}</m:lim></m:limUpp>`;
      }

      case 'munder': {
        if (children.length < 2) return convertSequence(children, sz);
        const naryChr = isNaryBase(children[0]);
        if (naryChr) {
          return buildNaryXml(
            naryChr,
            mathmlNodeToOmml(children[1], sz),
            '',
            makeOmmlRun(' ', sz, '', ''),
            'undOvr',
            sz,
          );
        }
        const baseXml = mathmlNodeToOmml(children[0], sz);
        const botRaw = textOf(children[1]).trim();
        const botXml = mathmlNodeToOmml(children[1], sz);

        if (['_', '\u2015', '\u203E', '\u00AF', '\u0332'].includes(botRaw)) {
          return `<m:bar><m:barPr><m:pos m:val="bot"/>${makeOmmlCtrlPr(sz)}</m:barPr><m:e>${baseXml}</m:e></m:bar>`;
        }
        if (['\u23DF', '\uFE38'].includes(botRaw)) {
          return `<m:groupChr><m:groupChrPr><m:chr m:val="\u23DF"/><m:pos m:val="bot"/><m:vertJc m:val="top"/>${makeOmmlCtrlPr(sz)}</m:groupChrPr><m:e>${baseXml}</m:e></m:groupChr>`;
        }
        return `<m:limLow><m:limLowPr>${makeOmmlCtrlPr(sz)}</m:limLowPr><m:e>${baseXml}</m:e><m:lim>${botXml}</m:lim></m:limLow>`;
      }

      case 'munderover': {
        if (children.length < 3) return convertSequence(children, sz);
        const naryChr = isNaryBase(children[0]);
        if (naryChr) {
          return buildNaryXml(
            naryChr,
            mathmlNodeToOmml(children[1], sz),
            mathmlNodeToOmml(children[2], sz),
            makeOmmlRun(' ', sz, '', ''),
            'undOvr',
            sz,
          );
        }
        // Handle \overbrace{x}^{y} and \underbrace{x}_{y}
        if (tagOf(children[0]) === 'mover') {
          const inner = getElChildren(children[0]);
          if (inner.length === 2 && ['\u23DE', '\uFE37'].includes(textOf(inner[1]).trim())) {
            const grp = `<m:groupChr><m:groupChrPr><m:chr m:val="\u23DE"/><m:pos m:val="top"/><m:vertJc m:val="bot"/>${makeOmmlCtrlPr(sz)}</m:groupChrPr><m:e>${mathmlNodeToOmml(inner[0], sz)}</m:e></m:groupChr>`;
            return `<m:limUpp><m:limUppPr>${makeOmmlCtrlPr(sz)}</m:limUppPr><m:e>${grp}</m:e><m:lim>${mathmlNodeToOmml(children[2], sz)}</m:lim></m:limUpp>`;
          }
        }
        if (tagOf(children[0]) === 'munder') {
          const inner = getElChildren(children[0]);
          if (inner.length === 2 && ['\u23DF', '\uFE38'].includes(textOf(inner[1]).trim())) {
            const grp = `<m:groupChr><m:groupChrPr><m:chr m:val="\u23DF"/><m:pos m:val="bot"/><m:vertJc m:val="top"/>${makeOmmlCtrlPr(sz)}</m:groupChrPr><m:e>${mathmlNodeToOmml(inner[0], sz)}</m:e></m:groupChr>`;
            return `<m:limLow><m:limLowPr>${makeOmmlCtrlPr(sz)}</m:limLowPr><m:e>${grp}</m:e><m:lim>${mathmlNodeToOmml(children[1], sz)}</m:lim></m:limLow>`;
          }
        }
        const low = `<m:limLow><m:limLowPr>${makeOmmlCtrlPr(sz)}</m:limLowPr><m:e>${mathmlNodeToOmml(children[0], sz)}</m:e><m:lim>${mathmlNodeToOmml(children[1], sz)}</m:lim></m:limLow>`;
        return `<m:limUpp><m:limUppPr>${makeOmmlCtrlPr(sz)}</m:limUppPr><m:e>${low}</m:e><m:lim>${mathmlNodeToOmml(children[2], sz)}</m:lim></m:limUpp>`;
      }

      case 'mrow':
        return convertMrow(children, sz);

      case 'mtable': {
        const rows = children.filter((c) => tagOf(c) === 'mtr' || tagOf(c) === 'mlabeledtr');
        if (!rows.length) return convertSequence(children, sz);
        let maxCols = 1;
        const parsedRows = rows.map((tr) => {
          const cells = getElChildren(tr).filter((c) => tagOf(c) === 'mtd');
          if (cells.length > maxCols) maxCols = cells.length;
          return cells;
        });
        const align = getTableColAlign(node);
        const mPr = `<m:mPr><m:mcs><m:mc><m:mcPr><m:count m:val="${maxCols}"/><m:mcJc m:val="${align}"/></m:mcPr></m:mc></m:mcs>${makeOmmlCtrlPr(sz)}</m:mPr>`;
        const mrXml = parsedRows
          .map((cells) => {
            const eList = [];
            for (let c = 0; c < maxCols; c++) {
              if (c < cells.length) {
                eList.push(`<m:e>${convertSequence(getElChildren(cells[c]), sz)}</m:e>`);
              } else {
                eList.push('<m:e/>');
              }
            }
            return `<m:mr>${eList.join('')}</m:mr>`;
          })
          .join('');
        return `<m:m>${mPr}${mrXml}</m:m>`;
      }

      case 'menclose': {
        const notation = (node.getAttribute && node.getAttribute('notation')) || '';
        if (notation.includes('box')) {
          return `<m:borderBox><m:borderBoxPr>${makeOmmlCtrlPr(sz)}</m:borderBoxPr><m:e>${convertSequence(children, sz)}</m:e></m:borderBox>`;
        }
        return convertSequence(children, sz);
      }

      default:
        return convertSequence(children, sz);
    }
  }

  function buildNaryXml(chr, subXml, supXml, eXml, limLoc, sz) {
    const subHide = subXml ? '' : '<m:subHide m:val="1"/>';
    const supHide = supXml ? '' : '<m:supHide m:val="1"/>';
    const naryPr = `<m:naryPr><m:chr m:val="${escapeXml(chr)}"/><m:limLoc m:val="${limLoc || 'subSup'}"/><m:grow m:val="1"/>${subHide}${supHide}${makeOmmlCtrlPr(sz)}</m:naryPr>`;
    const eSafe = eXml && eXml.trim() ? eXml : makeOmmlRun(' ', sz, '', '');
    return `<m:nary>${naryPr}<m:sub>${subXml}</m:sub><m:sup>${supXml}</m:sup><m:e>${eSafe}</m:e></m:nary>`;
  }

  function buildDelimXml(begChr, endChr, innerXml, sz) {
    const dPr = `<m:dPr><m:begChr m:val="${escapeXml(begChr)}"/><m:endChr m:val="${escapeXml(endChr)}"/><m:grow m:val="1"/>${makeOmmlCtrlPr(sz)}</m:dPr>`;
    return `<m:d>${dPr}<m:e>${innerXml}</m:e></m:d>`;
  }

  function unwrapSingleMtable(node) {
    if (!node) return null;
    const t = tagOf(node);
    if (t === 'mtable') return node;
    if (t === 'mstyle' || t === 'mpadded' || t === 'mrow') {
      const ch = getElChildren(node);
      if (ch.length === 1) return unwrapSingleMtable(ch[0]);
    }
    return null;
  }

  function convertMrow(children, sz) {
    if (!children.length) return '';

    // Case 1: Single opening fence + mtable (KaTeX \begin{cases} / \left\{\begin{array}...\right.)
    if (
      children.length === 2 &&
      isFenceMo(children[0], 'open') &&
      unwrapSingleMtable(children[1])
    ) {
      const beg = textOf(children[0]).trim();
      return buildDelimXml(beg, '', mathmlNodeToOmml(children[1], sz), sz);
    }

    // Case 2: mtable + single closing fence
    if (
      children.length === 2 &&
      unwrapSingleMtable(children[0]) &&
      isFenceMo(children[1], 'close')
    ) {
      const end = textOf(children[1]).trim();
      return buildDelimXml('', end, mathmlNodeToOmml(children[0], sz), sz);
    }

    // Case 3: Matching outer fences wrapping the whole mrow
    if (
      children.length >= 2 &&
      isFenceMo(children[0], 'open') &&
      isFenceMo(children[children.length - 1], 'close')
    ) {
      let depth = 0;
      let matchedOuter = true;
      for (let i = 0; i < children.length - 1; i++) {
        if (isFenceMo(children[i], 'open') && !isFenceMo(children[i], 'close')) depth++;
        else if (isFenceMo(children[i], 'close') && !isFenceMo(children[i], 'open')) depth--;
        if (i > 0 && depth === 0) {
          matchedOuter = false;
          break;
        }
      }
      if (matchedOuter) {
        const beg = textOf(children[0]).trim();
        const end = textOf(children[children.length - 1]).trim();
        return buildDelimXml(beg, end, convertSequence(children.slice(1, -1), sz), sz);
      }
    }

    return convertSequence(children, sz);
  }

  function convertSequence(children, sz) {
    let out = '';
    let i = 0;
    while (i < children.length) {
      const cur = children[i];
      const tag = tagOf(cur);
      const curChildren = getElChildren(cur);

      // Handle n-ary operator + optional sub/sup + operand grouping
      const isNaryNode =
        (tag === 'mo' && NARY_OPS.has(textOf(cur).trim())) ||
        ((tag === 'msub' ||
          tag === 'msup' ||
          tag === 'msubsup' ||
          tag === 'munder' ||
          tag === 'munderover') &&
          curChildren.length >= 1 &&
          isNaryBase(curChildren[0]));

      if (isNaryNode) {
        let chr;
        let subXml = '';
        let supXml = '';
        let limLoc = 'subSup';

        if (tag === 'mo') {
          chr = textOf(cur).trim();
        } else {
          chr = isNaryBase(curChildren[0]) || '\u222B';
          if (tag === 'msub' && curChildren.length >= 2)
            subXml = mathmlNodeToOmml(curChildren[1], sz);
          if (tag === 'msup' && curChildren.length >= 2)
            supXml = mathmlNodeToOmml(curChildren[1], sz);
          if (tag === 'msubsup' && curChildren.length >= 3) {
            subXml = mathmlNodeToOmml(curChildren[1], sz);
            supXml = mathmlNodeToOmml(curChildren[2], sz);
          }
          if (tag === 'munder' && curChildren.length >= 2) {
            subXml = mathmlNodeToOmml(curChildren[1], sz);
            limLoc = 'undOvr';
          }
          if (tag === 'munderover' && curChildren.length >= 3) {
            subXml = mathmlNodeToOmml(curChildren[1], sz);
            supXml = mathmlNodeToOmml(curChildren[2], sz);
            limLoc = 'undOvr';
          }
        }

        // Capture integrand / summand siblings up to the next top-level separator
        const operandNodes = [];
        let j = i + 1;
        while (j < children.length) {
          const nxt = children[j];
          const nxtTag = tagOf(nxt);
          if (nxtTag === 'mo' && NARY_STOP_OPS.has(textOf(nxt).trim())) break;
          if (nxtTag === 'mo' && NARY_OPS.has(textOf(nxt).trim())) break;
          if (
            (nxtTag === 'msub' ||
              nxtTag === 'msup' ||
              nxtTag === 'msubsup' ||
              nxtTag === 'munder' ||
              nxtTag === 'munderover') &&
            isNaryBase(getElChildren(nxt)[0])
          )
            break;
          operandNodes.push(nxt);
          j++;
        }

        const eXml = operandNodes.length
          ? convertSequence(operandNodes, sz)
          : makeOmmlRun(' ', sz, '', '');
        out += buildNaryXml(chr, subXml, supXml, eXml, limLoc, sz);
        i = j;
        continue;
      }

      // Handle fence pairs inside a flat sequence (e.g. open <mo fence="true"> ... close <mo fence="true">)
      if (isFenceMo(cur, 'open') && !isFenceMo(cur, 'close')) {
        let matchIdx = -1;
        let depth = 1;
        for (let k = i + 1; k < children.length; k++) {
          const ck = children[k];
          if (isFenceMo(ck, 'open') && !isFenceMo(ck, 'close')) depth++;
          else if (isFenceMo(ck, 'close') && !isFenceMo(ck, 'open')) {
            depth--;
            if (depth === 0) {
              matchIdx = k;
              break;
            }
          }
        }
        if (matchIdx > i) {
          const beg = textOf(cur).trim();
          const end = textOf(children[matchIdx]).trim();
          out += buildDelimXml(beg, end, convertSequence(children.slice(i + 1, matchIdx), sz), sz);
          i = matchIdx + 1;
          continue;
        }
      }

      out += mathmlNodeToOmml(cur, sz);
      i++;
    }
    return out;
  }

  // ==================== OFFLINE FALLBACK LATEX -> OMML ====================

  function fallbackLatexToOmmlInner(latex, sz) {
    let s = String(latex || '').trim();
    if (!s) return makeOmmlRun(' ', sz, '', '');

    let i = 0;
    const readGroup = () => {
      while (i < s.length && s[i] === ' ') i++;
      if (i >= s.length) return '';
      if (s[i] === '{') {
        const end = findBalancedBrace(s, i);
        if (end !== -1) {
          const inner = s.slice(i + 1, end);
          i = end + 1;
          return inner;
        }
      }
      if (s[i] === '\\') {
        const m = s.slice(i).match(/^\\[a-zA-Z]+|^\\./);
        if (m) {
          i += m[0].length;
          return m[0];
        }
      }
      return s[i++];
    };

    let out = '';
    const pushBase = (xml) => {
      // Check trailing ^ or _
      let sub = null;
      let sup = null;
      while (i < s.length) {
        while (i < s.length && s[i] === ' ') i++;
        if (s[i] === '_' && sub === null) {
          i++;
          sub = fallbackLatexToOmmlInner(readGroup(), sz);
        } else if (s[i] === '^' && sup === null) {
          i++;
          sup = fallbackLatexToOmmlInner(readGroup(), sz);
        } else {
          break;
        }
      }
      if (sub !== null && sup !== null) {
        out += `<m:sSubSup><m:sSubSupPr>${makeOmmlCtrlPr(sz)}</m:sSubSupPr><m:e>${xml}</m:e><m:sub>${sub}</m:sub><m:sup>${sup}</m:sup></m:sSubSup>`;
      } else if (sub !== null) {
        out += `<m:sSub><m:sSubPr>${makeOmmlCtrlPr(sz)}</m:sSubPr><m:e>${xml}</m:e><m:sub>${sub}</m:sub></m:sSub>`;
      } else if (sup !== null) {
        out += `<m:sSup><m:sSupPr>${makeOmmlCtrlPr(sz)}</m:sSupPr><m:e>${xml}</m:e><m:sup>${sup}</m:sup></m:sSup>`;
      } else {
        out += xml;
      }
    };

    while (i < s.length) {
      const ch = s[i];
      if (ch === ' ' || ch === '\t' || ch === '\n') {
        i++;
        continue;
      }
      if (ch === '\\') {
        const m = s.slice(i).match(/^\\[a-zA-Z]+|^\\./);
        if (m) {
          const cmd = m[0];
          i += cmd.length;
          if (cmd === '\\frac' || cmd === '\\dfrac' || cmd === '\\tfrac') {
            const num = readGroup();
            const den = readGroup();
            pushBase(
              `<m:f><m:fPr>${makeOmmlCtrlPr(sz)}</m:fPr><m:num>${fallbackLatexToOmmlInner(num, sz)}</m:num><m:den>${fallbackLatexToOmmlInner(den, sz)}</m:den></m:f>`,
            );
            continue;
          }
          if (cmd === '\\sqrt') {
            while (i < s.length && s[i] === ' ') i++;
            let deg = '';
            if (s[i] === '[') {
              const endBr = s.indexOf(']', i);
              if (endBr !== -1) {
                deg = s.slice(i + 1, endBr);
                i = endBr + 1;
              }
            }
            const rad = readGroup();
            if (deg) {
              pushBase(
                `<m:rad><m:radPr>${makeOmmlCtrlPr(sz)}</m:radPr><m:deg>${fallbackLatexToOmmlInner(deg, sz)}</m:deg><m:e>${fallbackLatexToOmmlInner(rad, sz)}</m:e></m:rad>`,
              );
            } else {
              pushBase(
                `<m:rad><m:radPr><m:degHide m:val="1"/>${makeOmmlCtrlPr(sz)}</m:radPr><m:deg/><m:e>${fallbackLatexToOmmlInner(rad, sz)}</m:e></m:rad>`,
              );
            }
            continue;
          }
          if (cmd === '\\mathbb') {
            const arg = readGroup();
            pushBase(makeOmmlRun(toDoubleStruck(arg), sz, '<m:sty m:val="p"/>', ''));
            continue;
          }
          if (
            cmd === '\\text' ||
            cmd === '\\textbf' ||
            cmd === '\\textit' ||
            cmd === '\\textrm' ||
            cmd === '\\mbox'
          ) {
            const arg = readGroup();
            pushBase(makeOmmlRun(arg, sz, '<m:nor/>', ''));
            continue;
          }
          if (cmd === '\\vec' || cmd === '\\overrightarrow') {
            const arg = readGroup();
            pushBase(
              `<m:acc><m:accPr><m:chr m:val="\u20D7"/>${makeOmmlCtrlPr(sz)}</m:accPr><m:e>${fallbackLatexToOmmlInner(arg, sz)}</m:e></m:acc>`,
            );
            continue;
          }
          if (cmd === '\\widehat' || cmd === '\\hat') {
            const arg = readGroup();
            pushBase(
              `<m:acc><m:accPr><m:chr m:val="\u0302"/>${makeOmmlCtrlPr(sz)}</m:accPr><m:e>${fallbackLatexToOmmlInner(arg, sz)}</m:e></m:acc>`,
            );
            continue;
          }
          if (cmd === '\\overline' || cmd === '\\bar') {
            const arg = readGroup();
            pushBase(
              `<m:bar><m:barPr><m:pos m:val="top"/>${makeOmmlCtrlPr(sz)}</m:barPr><m:e>${fallbackLatexToOmmlInner(arg, sz)}</m:e></m:bar>`,
            );
            continue;
          }
          if (Object.prototype.hasOwnProperty.call(FALLBACK_SYMBOLS, cmd)) {
            const sym = FALLBACK_SYMBOLS[cmd];
            if (sym) pushBase(makeOmmlRun(sym, sz, '<m:sty m:val="p"/>', ''));
            continue;
          }
          const bare = cmd.slice(1);
          pushBase(makeOmmlRun(bare, sz, '<m:nor/>', ''));
          continue;
        }
      }
      if (ch === '{') {
        const inner = readGroup();
        pushBase(fallbackLatexToOmmlInner(inner, sz));
        continue;
      }
      if (ch === '_') {
        i++;
        const sub = fallbackLatexToOmmlInner(readGroup(), sz);
        out += `<m:sSub><m:sSubPr>${makeOmmlCtrlPr(sz)}</m:sSubPr><m:e>${makeOmmlRun(' ', sz, '', '')}</m:e><m:sub>${sub}</m:sub></m:sSub>`;
        continue;
      }
      if (ch === '^') {
        i++;
        const sup = fallbackLatexToOmmlInner(readGroup(), sz);
        out += `<m:sSup><m:sSupPr>${makeOmmlCtrlPr(sz)}</m:sSupPr><m:e>${makeOmmlRun(' ', sz, '', '')}</m:e><m:sup>${sup}</m:sup></m:sSup>`;
        continue;
      }
      i++;
      const isLetter = /[a-zA-Z]/.test(ch);
      pushBase(makeOmmlRun(ch, sz, isLetter ? '' : '<m:sty m:val="p"/>', ''));
    }

    return out || makeOmmlRun(' ', sz, '', '');
  }

  function latexToOmml(latex, displayMode, opts) {
    const raw = String(latex == null ? '' : latex).trim();
    if (!raw) return '';
    const sz = (opts && opts.szHalfPt) || 24;
    const standalone = !!(opts && opts.standalone);
    const katexObj = (opts && opts.katex) || (typeof window !== 'undefined' ? window.katex : null);
    const DOMParserCtor =
      (opts && opts.DOMParser) ||
      (typeof window !== 'undefined' ? window.DOMParser : null) ||
      (typeof DOMParser !== 'undefined' ? DOMParser : null);

    let innerXml = '';
    if (katexObj && typeof katexObj.renderToString === 'function' && DOMParserCtor) {
      try {
        const protectedData = protectNonAsciiMathText(raw);
        const mathmlHtml = katexObj.renderToString(protectedData.latex, {
          output: 'mathml',
          displayMode: !!displayMode,
          throwOnError: false,
          strict: false,
        });
        const parser = new DOMParserCtor();
        const doc = parser.parseFromString(mathmlHtml, 'text/html');
        const mathEl = doc.querySelector('math');
        if (mathEl) {
          innerXml = mathmlNodeToOmml(mathEl, sz);
        }
        if (innerXml && protectedData.tokens.length) {
          innerXml = restoreNonAsciiMathText(innerXml, protectedData.tokens);
        }
      } catch {
        innerXml = '';
      }
    }

    if (!innerXml) {
      innerXml = fallbackLatexToOmmlInner(raw, sz);
    }

    const oMath = `<m:oMath>${innerXml}</m:oMath>`;
    return standalone ? `<m:oMathPara>${oMath}</m:oMathPara>` : oMath;
  }

  // ==================== TEXT / MATH / HTML TOKENIZER ====================

  function splitTextAndMath(str) {
    const s = String(str == null ? '' : str);
    const tokens = [];
    let i = 0;
    let buf = '';

    const flushText = () => {
      if (buf) {
        tokens.push({ type: 'text', value: buf });
        buf = '';
      }
    };

    while (i < s.length) {
      // Escaped dollar \$
      if (s[i] === '\\' && s[i + 1] === '$') {
        buf += '$';
        i += 2;
        continue;
      }
      // Display \[ ... \]
      if (s[i] === '\\' && s[i + 1] === '[') {
        const end = s.indexOf('\\]', i + 2);
        if (end !== -1) {
          flushText();
          tokens.push({ type: 'math', display: true, value: s.slice(i + 2, end) });
          i = end + 2;
          continue;
        }
      }
      // Inline \( ... \)
      if (s[i] === '\\' && s[i + 1] === '(') {
        const end = s.indexOf('\\)', i + 2);
        if (end !== -1) {
          flushText();
          tokens.push({ type: 'math', display: false, value: s.slice(i + 2, end) });
          i = end + 2;
          continue;
        }
      }
      // Display $$ ... $$
      if (s[i] === '$' && s[i + 1] === '$') {
        const end = s.indexOf('$$', i + 2);
        if (end !== -1) {
          flushText();
          tokens.push({ type: 'math', display: true, value: s.slice(i + 2, end) });
          i = end + 2;
          continue;
        }
      }
      // Inline $ ... $
      if (s[i] === '$') {
        let end = i + 1;
        while (end < s.length) {
          if (s[end] === '\\' && s[end + 1] === '$') {
            end += 2;
            continue;
          }
          if (s[end] === '$') break;
          end++;
        }
        if (end < s.length && end > i + 1) {
          flushText();
          tokens.push({ type: 'math', display: false, value: s.slice(i + 1, end) });
          i = end + 1;
          continue;
        }
      }

      buf += s[i];
      i++;
    }
    flushText();
    return tokens;
  }

  function splitHtmlBlocks(raw) {
    const str = String(raw == null ? '' : raw);
    const parts = [];
    const blockRe = /(<svg\b[\s\S]*?<\/svg>|<table\b[\s\S]*?<\/table>|<img\b[^>]*>)/gi;
    let last = 0;
    let m;
    while ((m = blockRe.exec(str)) !== null) {
      if (m.index > last) {
        parts.push({ type: 'html', value: str.slice(last, m.index) });
      }
      const chunk = m[0];
      if (/^<svg\b/i.test(chunk)) parts.push({ type: 'svg', value: chunk });
      else if (/^<table\b/i.test(chunk)) parts.push({ type: 'table', value: chunk });
      else parts.push({ type: 'img', value: chunk });
      last = m.index + chunk.length;
    }
    if (last < str.length) {
      parts.push({ type: 'html', value: str.slice(last) });
    }
    return parts;
  }

  // ==================== MEDIA (SVG / IMG) EMBEDDING ====================

  function ensureSvgNamespaces(svgHtml) {
    let out = String(svgHtml || '').trim();
    if (!/\bxmlns\s*=/i.test(out)) {
      out = out.replace(/<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
    }
    if (!/\bxmlns:xlink\s*=/i.test(out) && /xlink:href/i.test(out)) {
      out = out.replace(/<svg\b/i, '<svg xmlns:xlink="http://www.w3.org/1999/xlink"');
    }
    return out;
  }

  function extractSvgSize(svgHtml) {
    let w = 0;
    let h = 0;
    const vb = svgHtml.match(
      /\bviewBox\s*=\s*["']?\s*[-+\d.]+\s+[-+\d.]+\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s*["']?/i,
    );
    if (vb) {
      w = parseFloat(vb[1]) || 0;
      h = parseFloat(vb[2]) || 0;
    }
    const wAttr = svgHtml.match(/\bwidth\s*=\s*["']?(\d+(?:\.\d+)?)(?:px)?["']?/i);
    const hAttr = svgHtml.match(/\bheight\s*=\s*["']?(\d+(?:\.\d+)?)(?:px)?["']?/i);
    if (wAttr && parseFloat(wAttr[1]) > 0) w = parseFloat(wAttr[1]);
    if (hAttr && parseFloat(hAttr[1]) > 0) h = parseFloat(hAttr[1]);
    if (w <= 0) w = 320;
    if (h <= 0) h = 200;
    return { width: w, height: h };
  }

  function dataUrlToBytes(dataUrl) {
    const m = String(dataUrl || '').match(/^data:([^;,]+)?(;base64)?,(.*)$/s);
    if (!m) return null;
    const mime = (m[1] || 'image/png').toLowerCase();
    const isBase64 = !!m[2];
    const data = m[3];
    if (isBase64) {
      const bin = atob(data);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return { mime, bytes };
    }
    const decoded = decodeURIComponent(data);
    const bytes = new TextEncoder().encode(decoded);
    return { mime, bytes };
  }

  async function rasterizeSvgToPng(svgHtml) {
    if (typeof document === 'undefined' || typeof Image === 'undefined') return null;
    const cleanSvg = ensureSvgNamespaces(svgHtml);
    const size = extractSvgSize(cleanSvg);
    const scale = 2;
    const targetW = Math.max(40, Math.min(1800, Math.round(size.width * scale)));
    const targetH = Math.max(40, Math.min(1800, Math.round(size.height * scale)));

    const blob = new Blob([cleanSvg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    try {
      const img = await new Promise((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('SVG render failed'));
        el.src = url;
      });
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);
      const pngBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!pngBlob) return null;
      const buf = await pngBlob.arrayBuffer();
      return {
        bytes: new Uint8Array(buf),
        ext: 'png',
        mime: 'image/png',
        widthPx: size.width,
        heightPx: size.height,
      };
    } catch {
      return null;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  async function loadImageToMedia(imgSrc) {
    const src = String(imgSrc || '').trim();
    if (!src) return null;

    // SVG data URI -> rasterize
    if (/^data:image\/svg\+xml/i.test(src)) {
      const parsed = dataUrlToBytes(src);
      if (!parsed) return null;
      const svgText = new TextDecoder().decode(parsed.bytes);
      return rasterizeSvgToPng(svgText);
    }

    // Raster data URI
    if (/^data:image\/(png|jpeg|jpg)/i.test(src)) {
      const parsed = dataUrlToBytes(src);
      if (!parsed) return null;
      const ext = parsed.mime.includes('png') ? 'png' : 'jpg';
      const dims = await getImageDimensionsFromBlob(
        new Blob([parsed.bytes], { type: parsed.mime }),
      );
      return {
        bytes: parsed.bytes,
        ext,
        mime: ext === 'png' ? 'image/png' : 'image/jpeg',
        widthPx: dims.width,
        heightPx: dims.height,
      };
    }

    // HTTP / relative image URL (CORS required)
    if (typeof fetch === 'function') {
      try {
        const res = await fetch(src, { mode: 'cors' });
        if (!res.ok) return null;
        const blob = await res.blob();
        if (blob.type === 'image/svg+xml') {
          return rasterizeSvgToPng(await blob.text());
        }
        const dims = await getImageDimensionsFromBlob(blob);
        const isPng = blob.type.includes('png');
        const isJpg = blob.type.includes('jpeg') || blob.type.includes('jpg');
        if (isPng || isJpg) {
          return {
            bytes: new Uint8Array(await blob.arrayBuffer()),
            ext: isPng ? 'png' : 'jpg',
            mime: isPng ? 'image/png' : 'image/jpeg',
            widthPx: dims.width,
            heightPx: dims.height,
          };
        }
        // Convert webp/gif to png via canvas if available
        if (typeof document !== 'undefined' && typeof createImageBitmap === 'function') {
          const bmp = await createImageBitmap(blob);
          const canvas = document.createElement('canvas');
          canvas.width = bmp.width;
          canvas.height = bmp.height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(bmp, 0, 0);
          const pngBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
          if (pngBlob) {
            return {
              bytes: new Uint8Array(await pngBlob.arrayBuffer()),
              ext: 'png',
              mime: 'image/png',
              widthPx: bmp.width,
              heightPx: bmp.height,
            };
          }
        }
      } catch {
        return null;
      }
    }
    return null;
  }

  async function getImageDimensionsFromBlob(blob) {
    if (typeof createImageBitmap === 'function') {
      try {
        const bmp = await createImageBitmap(blob);
        const res = { width: bmp.width || 300, height: bmp.height || 180 };
        if (typeof bmp.close === 'function') bmp.close();
        return res;
      } catch {
        /* fall through */
      }
    }
    return { width: 300, height: 180 };
  }

  function createDrawingXml(rId, widthPx, heightPx, maxWidthInches, docPrId) {
    const pxW = Math.max(16, Number(widthPx) || 240);
    const pxH = Math.max(16, Number(heightPx) || 150);
    const maxIn = Math.max(1, Number(maxWidthInches) || 5.2);
    let wIn = pxW / 96;
    let hIn = pxH / 96;
    if (wIn > maxIn) {
      const ratio = maxIn / wIn;
      wIn *= ratio;
      hIn *= ratio;
    }
    const maxHIn = 4.2;
    if (hIn > maxHIn) {
      const ratio = maxHIn / hIn;
      wIn *= ratio;
      hIn *= ratio;
    }
    const cx = Math.round(wIn * 914400);
    const cy = Math.round(hIn * 914400);
    const id = docPrId || 1;
    return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:docPr id="${id}" name="Image ${id}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${id}" name="img_${id}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
  }

  // ==================== WORD RUN & PARAGRAPH BUILDERS ====================

  function makeRunProps(ctx, style) {
    const st = style || {};
    const font = st.font || ctx.fontName;
    const sz = st.szHalfPt || ctx.szHalfPt;
    const color = st.color ? `<w:color w:val="${hexColor(st.color)}"/>` : '';
    const b = st.bold ? '<w:b/>' : '';
    const i = st.italic ? '<w:i/>' : '';
    const u = st.underline ? '<w:u w:val="single"/>' : '';
    const vert = st.vert ? `<w:vertAlign w:val="${st.vert}"/>` : '';
    return `<w:rPr><w:rFonts w:ascii="${escapeXml(font)}" w:hAnsi="${escapeXml(font)}" w:cs="${escapeXml(font)}"/>${b}${i}${u}${color}${vert}<w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/></w:rPr>`;
  }

  function makeTextRun(text, ctx, style) {
    if (text === '' || text == null) return '';
    return `<w:r>${makeRunProps(ctx, style)}<w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r>`;
  }

  function makeParagraph(innerXml, opts) {
    const o = opts || {};
    const pPrParts = [];
    if (o.jc) pPrParts.push(`<w:jc w:val="${o.jc}"/>`);
    if (o.spacingBefore !== undefined || o.spacingAfter !== undefined || o.line !== undefined) {
      const attrs = [];
      if (o.spacingBefore !== undefined) attrs.push(`w:before="${o.spacingBefore}"`);
      if (o.spacingAfter !== undefined) attrs.push(`w:after="${o.spacingAfter}"`);
      if (o.line !== undefined) attrs.push(`w:line="${o.line}" w:lineRule="auto"`);
      pPrParts.push(`<w:spacing ${attrs.join(' ')}/>`);
    }
    if (o.keepNext) pPrParts.push('<w:keepNext/>');
    if (o.keepLines) pPrParts.push('<w:keepLines/>');
    if (o.pageBreakBefore) pPrParts.push('<w:pageBreakBefore/>');
    if (o.shading)
      pPrParts.push(`<w:shd w:val="clear" w:color="auto" w:fill="${hexColor(o.shading)}"/>`);
    if (o.pBdr) pPrParts.push(`<w:pBdr>${o.pBdr}</w:pBdr>`);
    if (o.ind) pPrParts.push(`<w:ind ${o.ind}/>`);
    if (o.tabs) pPrParts.push(`<w:tabs>${o.tabs}</w:tabs>`);
    if (o.sectPr) pPrParts.push(o.sectPr);
    const pPr = pPrParts.length ? `<w:pPr>${pPrParts.join('')}</w:pPr>` : '';
    return `<w:p>${pPr}${innerXml || ''}</w:p>`;
  }

  function makeLineBreak() {
    return '<w:r><w:br/></w:r>';
  }

  function makePageBreakParagraph() {
    return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
  }

  function renderMathInlineOrDisplay(latex, displayMode, ctx, style) {
    if (ctx.wordMathMode === 'mathtype') {
      if (ns.mtef && typeof ns.mtef.latexToOleBin === 'function') {
        return buildMathTypeOleRun(latex, displayMode, ctx, style);
      }
      const tex = normalizeLatexForMathType(latex, displayMode);
      return makeTextRun(tex, ctx, style);
    }
    return latexToOmml(latex, displayMode, {
      szHalfPt: (style && style.szHalfPt) || ctx.szHalfPt,
      standalone: false,
      katex: ctx.katex,
      DOMParser: ctx.DOMParser,
    });
  }

  // ==================== MATHTYPE OLE EMBEDDING & PREVIEWS ====================

  // Valid 1x1 white PNG fallback (used only when DOM/Canvas/html2canvas are unavailable)
  const MINIMAL_WHITE_PNG = new Uint8Array([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53,
    0xde, 0x00, 0x00, 0x00, 0x0c, 0x49, 0x44, 0x41, 0x54, 0x08, 0xd7, 0x63, 0xf8, 0xff, 0xff, 0x3f,
    0x00, 0x05, 0xfe, 0x02, 0xfe, 0xdc, 0xcc, 0x59, 0xe7, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e,
    0x44, 0xae, 0x42, 0x60, 0x82,
  ]);

  function formulaCacheKey(latex, displayMode) {
    return `${displayMode ? 'D' : 'I'}:${String(latex == null ? '' : latex).trim()}`;
  }

  function estimateFormulaBox(latex, fontSizePt) {
    const s = String(latex || '').trim();
    const cleaned = s.replace(/\\[a-zA-Z]+/g, 'x').replace(/[{}^_\s]/g, '');
    const chars = Math.max(1, cleaned.length);
    const hasTall =
      /\\(frac|dfrac|tfrac|cfrac|int|iint|sum|prod|lim|cases|matrix|pmatrix|bmatrix|binom)/.test(s);
    const widthPt = Math.min(420, Math.max(14, chars * fontSizePt * 0.52 + 8));
    const heightPt = hasTall ? fontSizePt * 2.4 : fontSizePt * 1.25;
    const descentHalfPt = hasTall ? Math.round(fontSizePt * 0.9) : Math.round(fontSizePt * 0.35);
    return { widthPt, heightPt, descentHalfPt };
  }

  function registerMathPreviewMedia(bytes, ctx) {
    const idNum = ctx.mediaList.length + 1;
    const fileName = `math${idNum}.png`;
    const rId = `rIdMathImg${idNum}`;
    ctx.mediaList.push({ rId, fileName, bytes, ext: 'png' });
    return rId;
  }

  function collectUniqueFormulasFromText(raw, seenMap) {
    if (!raw) return;
    const tokens = splitTextAndMath(String(raw));
    for (const tok of tokens) {
      if (tok.type === 'math') {
        const trimmed = String(tok.value || '').trim();
        if (!trimmed) continue;
        const key = formulaCacheKey(trimmed, !!tok.display);
        if (!seenMap.has(key)) {
          seenMap.set(key, { key, latex: trimmed, display: !!tok.display });
        }
      }
    }
  }

  function collectUniqueFormulas(variants) {
    const seen = new Map();
    const fields = ['question', 'option_a', 'option_b', 'option_c', 'option_d', 'explanation'];
    for (const v of variants) {
      const qs = v && Array.isArray(v.questions) ? v.questions : [];
      for (const q of qs) {
        if (!q) continue;
        for (const f of fields) {
          if (q[f]) collectUniqueFormulasFromText(q[f], seen);
        }
      }
    }
    return Array.from(seen.values());
  }

  async function renderFallbackCanvasPreview(latex, fontSizePt, fontName) {
    if (typeof document === 'undefined') return null;
    try {
      const canvas = document.createElement('canvas');
      const tmpCtx = canvas.getContext('2d');
      if (!tmpCtx) return null;
      const scale = 3;
      const pxSize = Math.round((fontSizePt * 96) / 72);
      const fontSpec = `italic ${pxSize}px "${fontName}", "Times New Roman", serif`;
      tmpCtx.font = fontSpec;
      const text = String(latex || '').trim() || ' ';
      const metrics = tmpCtx.measureText(text);
      const wPx = Math.max(18, Math.ceil(metrics.width) + 8);
      const hPx = Math.max(18, Math.ceil(pxSize * 1.45));
      canvas.width = wPx * scale;
      canvas.height = hPx * scale;
      const c = canvas.getContext('2d');
      c.fillStyle = '#FFFFFF';
      c.fillRect(0, 0, canvas.width, canvas.height);
      c.scale(scale, scale);
      c.fillStyle = '#000000';
      c.font = fontSpec;
      c.textBaseline = 'middle';
      c.fillText(text, 4, hPx / 2);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) return null;
      const bytes = new Uint8Array(await blob.arrayBuffer());
      return {
        bytes,
        widthPt: (wPx * 72) / 96,
        heightPt: (hPx * 72) / 96,
        descentHalfPt: Math.round(fontSizePt * 0.45),
      };
    } catch {
      return null;
    }
  }

  async function prepareMathTypePreviews(variants, ctx) {
    const items = collectUniqueFormulas(variants);
    if (!items.length) return;
    const fontSizePt = ctx.szHalfPt / 2;

    const canUseHtml2Canvas =
      typeof document !== 'undefined' &&
      ctx.katex &&
      typeof ctx.katex.renderToString === 'function' &&
      typeof window !== 'undefined' &&
      typeof window.html2canvas === 'function';

    if (canUseHtml2Canvas) {
      const stage = document.createElement('div');
      stage.style.cssText = [
        'position:fixed',
        'left:-99999px',
        'top:0',
        'width:920px',
        'background:#ffffff',
        'color:#000000',
        'padding:20px',
        'box-sizing:border-box',
        `font-family:"${ctx.fontName}","Times New Roman",serif`,
        `font-size:${fontSizePt}pt`,
        'line-height:1.5',
        'z-index:-1',
        'pointer-events:none',
      ].join(';');

      const entries = [];
      for (const item of items) {
        const row = document.createElement('div');
        row.style.cssText = 'display:block;margin:10px 0;white-space:nowrap;';

        const eqSpan = document.createElement('span');
        eqSpan.style.cssText = 'display:inline-block;padding:2px 3px;vertical-align:baseline;';
        try {
          eqSpan.innerHTML = ctx.katex.renderToString(item.latex, {
            output: 'html',
            displayMode: item.display,
            throwOnError: false,
            strict: false,
          });
        } catch {
          eqSpan.textContent = item.latex;
        }

        const strut = document.createElement('span');
        strut.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline;';

        row.appendChild(eqSpan);
        row.appendChild(strut);
        stage.appendChild(row);
        entries.push({ item, eqSpan, strut });
      }

      document.body.appendChild(stage);
      try {
        if (document.fonts && document.fonts.ready) {
          try {
            await document.fonts.ready;
          } catch {
            /* ignore */
          }
        }
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

        const stageRect = stage.getBoundingClientRect();
        const rects = entries.map(({ eqSpan, strut }) => {
          const b = eqSpan.getBoundingClientRect();
          const st = strut.getBoundingClientRect();
          return {
            x: Math.max(0, b.left - stageRect.left),
            y: Math.max(0, b.top - stageRect.top),
            w: Math.max(8, b.width),
            h: Math.max(8, b.height),
            descentPx: Math.max(0, b.bottom - st.bottom),
          };
        });

        const scale = 3;
        const masterCanvas = await window.html2canvas(stage, {
          scale,
          backgroundColor: '#ffffff',
          logging: false,
          useCORS: true,
          width: Math.ceil(stageRect.width),
          height: Math.ceil(stageRect.height),
        });

        const cropCanvas = document.createElement('canvas');
        const cropCtx = cropCanvas.getContext('2d');

        for (let i = 0; i < entries.length; i++) {
          const r = rects[i];
          const pad = 1;
          const sx = Math.max(0, Math.floor((r.x - pad) * scale));
          const sy = Math.max(0, Math.floor((r.y - pad) * scale));
          const sw = Math.min(
            masterCanvas.width - sx,
            Math.max(4, Math.ceil((r.w + pad * 2) * scale)),
          );
          const sh = Math.min(
            masterCanvas.height - sy,
            Math.max(4, Math.ceil((r.h + pad * 2) * scale)),
          );

          cropCanvas.width = sw;
          cropCanvas.height = sh;
          cropCtx.fillStyle = '#FFFFFF';
          cropCtx.fillRect(0, 0, sw, sh);
          cropCtx.drawImage(masterCanvas, sx, sy, sw, sh, 0, 0, sw, sh);

          const pngBlob = await new Promise((resolve) => cropCanvas.toBlob(resolve, 'image/png'));
          if (pngBlob) {
            const bytes = new Uint8Array(await pngBlob.arrayBuffer());
            const widthPt = (r.w * 72) / 96;
            const heightPt = (r.h * 72) / 96;
            const descentPt = (r.descentPx * 72) / 96;
            const imgRId = registerMathPreviewMedia(bytes, ctx);
            ctx.mathPreviewCache.set(entries[i].item.key, {
              imgRId,
              widthPt,
              heightPt,
              descentHalfPt: Math.round(descentPt * 2),
            });
          }
        }
        masterCanvas.width = 0;
        masterCanvas.height = 0;
        cropCanvas.width = 0;
        cropCanvas.height = 0;
      } catch {
        // Fall through to per-item fallback below
      } finally {
        stage.remove();
      }
    }

    // Ensure every formula has a preview entry (Canvas fallback or minimal PNG)
    for (const item of items) {
      if (ctx.mathPreviewCache.has(item.key)) continue;
      const fallback = await renderFallbackCanvasPreview(item.latex, fontSizePt, ctx.fontName);
      if (fallback) {
        const imgRId = registerMathPreviewMedia(fallback.bytes, ctx);
        ctx.mathPreviewCache.set(item.key, {
          imgRId,
          widthPt: fallback.widthPt,
          heightPt: fallback.heightPt,
          descentHalfPt: fallback.descentHalfPt,
        });
      } else {
        const est = estimateFormulaBox(item.latex, fontSizePt);
        const imgRId = registerMathPreviewMedia(MINIMAL_WHITE_PNG, ctx);
        ctx.mathPreviewCache.set(item.key, {
          imgRId,
          widthPt: est.widthPt,
          heightPt: est.heightPt,
          descentHalfPt: est.descentHalfPt,
        });
      }
    }
  }

  function buildMathTypeOleRun(latex, displayMode, ctx, style) {
    const trimmed = String(latex == null ? '' : latex).trim();
    if (!trimmed) return '';

    const szHalfPt = (style && style.szHalfPt) || ctx.szHalfPt;
    const fontSizePt = szHalfPt / 2;

    // Generate unique OLE2 CFB binary (Equation Native / MTEF v5) for this occurrence
    const oleBytes = ns.mtef.latexToOleBin(trimmed, !!displayMode, {
      fontName: ctx.fontName,
      fontSizePt,
      katex: ctx.katex,
      DOMParser: ctx.DOMParser,
    });

    const oleIdx = ctx.oleList.length + 1;
    const oleRId = `rIdOle${oleIdx}`;
    const oleFileName = `oleObject${oleIdx}.bin`;
    ctx.oleList.push({ rId: oleRId, fileName: oleFileName, bytes: oleBytes });

    // Look up cached PNG preview
    const key = formulaCacheKey(trimmed, !!displayMode);
    let preview = ctx.mathPreviewCache.get(key);
    if (!preview) {
      const est = estimateFormulaBox(trimmed, fontSizePt);
      const imgRId = registerMathPreviewMedia(MINIMAL_WHITE_PNG, ctx);
      preview = {
        imgRId,
        widthPt: est.widthPt,
        heightPt: est.heightPt,
        descentHalfPt: est.descentHalfPt,
      };
      ctx.mathPreviewCache.set(key, preview);
    }

    ctx.oleShapeCounter += 1;
    const shapeNum = 1024 + ctx.oleShapeCounter;
    const objId = 1800000000 + ctx.oleShapeCounter;
    const dxaOrig = Math.max(60, Math.round(preview.widthPt * 20));
    const dyaOrig = Math.max(60, Math.round(preview.heightPt * 20));
    const posVal = -Math.min(Math.round(preview.heightPt), Math.max(0, preview.descentHalfPt));

    let shapetypeXml = '';
    if (!ctx.hasShapetypeDef) {
      ctx.hasShapetypeDef = true;
      shapetypeXml =
        '<v:shapetype id="_x0000_t75" coordsize="21600,21600" o:spt="75" o:preferrelative="t" path="m@4@5l@4@11@9@11@9@5xe" filled="f" stroked="f"><v:stroke joinstyle="miter"/><v:formulas><v:f eqn="if lineDrawn pixelLineWidth 0"/><v:f eqn="sum @0 1 0"/><v:f eqn="sum 0 0 @1"/><v:f eqn="prod @2 1 2"/><v:f eqn="prod @3 21600 pixelWidth"/><v:f eqn="prod @3 21600 pixelHeight"/><v:f eqn="sum @0 0 1"/><v:f eqn="prod @6 1 2"/><v:f eqn="prod @7 21600 pixelWidth"/><v:f eqn="sum @8 21600 0"/><v:f eqn="prod @7 21600 pixelHeight"/><v:f eqn="sum @10 21600 0"/></v:formulas><v:path o:extrusionok="f" gradientshapeok="t" o:connecttype="rect"/><o:lock v:ext="edit" aspectratio="t"/></v:shapetype>';
    }

    const shapeStyle = `width:${preview.widthPt.toFixed(1)}pt;height:${preview.heightPt.toFixed(1)}pt`;
    return `<w:r><w:rPr><w:position w:val="${posVal}"/></w:rPr><w:object w:dxaOrig="${dxaOrig}" w:dyaOrig="${dyaOrig}">${shapetypeXml}<v:shape id="_x0000_i${shapeNum}" type="#_x0000_t75" style="${shapeStyle}" o:ole=""><v:imagedata r:id="${preview.imgRId}" o:title=""/></v:shape><o:OLEObject Type="Embed" ProgID="Equation.DSMT4" ShapeID="_x0000_i${shapeNum}" DrawAspect="Content" ObjectID="_${objId}" r:id="${oleRId}"/></w:object></w:r>`;
  }

  function renderTextWithMath(text, ctx, style) {
    const tokens = splitTextAndMath(text);
    let out = '';
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      if (tok.type === 'math') {
        out += renderMathInlineOrDisplay(tok.value, tok.display, ctx, style);
      } else {
        out += makeTextRun(tok.value, ctx, style);
      }
    }
    return out;
  }

  function renderInlineHtml(htmlStr, ctx, baseStyle) {
    // Handles inline tags: <b>/<strong>, <i>/<em>, <u>, <sup>, <sub>, <br>, and math
    const s = String(htmlStr == null ? '' : htmlStr);
    const tagRe = /(<\/?(?:b|strong|i|em|u|sup|sub|br|p|div|span|center)\b[^>]*>)/gi;
    const stack = [{ ...(baseStyle || {}) }];
    const current = () => stack[stack.length - 1];
    let out = '';
    let last = 0;
    let m;

    const pushTextChunk = (rawChunk) => {
      if (!rawChunk) return;
      const lines = rawChunk.split(/\r?\n/);
      lines.forEach((line, idx) => {
        if (idx > 0) out += makeLineBreak();
        const decoded = decodeHtmlEntities(line);
        if (decoded) out += renderTextWithMath(decoded, ctx, current());
      });
    };

    while ((m = tagRe.exec(s)) !== null) {
      if (m.index > last) {
        pushTextChunk(s.slice(last, m.index));
      }
      const tag = m[0];
      const nameMatch = tag.match(/^<\/?([a-z]+)/i);
      const name = nameMatch ? nameMatch[1].toLowerCase() : '';
      const isClose = tag.startsWith('</');

      if (name === 'br') {
        out += makeLineBreak();
      } else if (isClose) {
        if (name === 'p' || name === 'div' || name === 'center') {
          out += makeLineBreak();
        }
        if (stack.length > 1) stack.pop();
      } else {
        const nextStyle = { ...current() };
        if (name === 'b' || name === 'strong') nextStyle.bold = true;
        else if (name === 'i' || name === 'em') nextStyle.italic = true;
        else if (name === 'u') nextStyle.underline = true;
        else if (name === 'sup') nextStyle.vert = 'superscript';
        else if (name === 'sub') nextStyle.vert = 'subscript';
        stack.push(nextStyle);
      }
      last = m.index + tag.length;
    }

    if (last < s.length) {
      pushTextChunk(s.slice(last));
    }

    // Strip any leftover unrecognized tags
    return out;
  }

  async function registerMediaAndDrawing(media, maxWidthInches, ctx) {
    if (!media || !media.bytes) return null;
    const idNum = ctx.mediaList.length + 1;
    const fileName = `image${idNum}.${media.ext}`;
    const rId = `rIdImg${idNum}`;
    ctx.mediaList.push({ rId, fileName, bytes: media.bytes, ext: media.ext });
    return createDrawingXml(rId, media.widthPx, media.heightPx, maxWidthInches, idNum);
  }

  async function convertHtmlTableToWordTable(tableHtml, ctx) {
    const DOMParserCtor =
      ctx.DOMParser ||
      (typeof window !== 'undefined' ? window.DOMParser : null) ||
      (typeof DOMParser !== 'undefined' ? DOMParser : null);
    if (!DOMParserCtor) return makeParagraph(makeTextRun('[Bảng số liệu]', ctx, { italic: true }));

    const doc = new DOMParserCtor().parseFromString(tableHtml, 'text/html');
    const trNodes = Array.from(doc.querySelectorAll('tr'));
    if (!trNodes.length) return '';

    // Track column occupancy for rowspan / colspan
    const grid = [];
    let maxCols = 0;

    for (let r = 0; r < trNodes.length; r++) {
      if (!grid[r]) grid[r] = [];
      let c = 0;
      const cellNodes = Array.from(trNodes[r].children).filter((el) => {
        const t = el.tagName.toLowerCase();
        return t === 'td' || t === 'th';
      });

      for (const cell of cellNodes) {
        while (grid[r][c]) c++;
        const colSpan = Math.max(1, parseInt(cell.getAttribute('colspan') || '1', 10) || 1);
        const rowSpan = Math.max(1, parseInt(cell.getAttribute('rowspan') || '1', 10) || 1);
        const isHeader = cell.tagName.toLowerCase() === 'th';
        const contentHtml = cell.innerHTML || '';

        grid[r][c] = {
          contentHtml,
          colSpan,
          rowSpan,
          isHeader,
          vMerge: rowSpan > 1 ? 'restart' : null,
        };
        for (let dc = 1; dc < colSpan; dc++) {
          grid[r][c + dc] = { skip: true };
        }
        for (let dr = 1; dr < rowSpan; dr++) {
          if (!grid[r + dr]) grid[r + dr] = [];
          grid[r + dr][c] = { colSpan, vMerge: 'continue', isHeader: false, contentHtml: '' };
          for (let dc = 1; dc < colSpan; dc++) {
            grid[r + dr][c + dc] = { skip: true };
          }
        }
        c += colSpan;
        if (c > maxCols) maxCols = c;
      }
    }

    if (maxCols <= 0) return '';
    const tblWidth = ctx.contentWidthTwips;
    const colW = Math.floor(tblWidth / maxCols);
    const gridCols = Array.from({ length: maxCols }, () => `<w:gridCol w:w="${colW}"/>`).join('');

    const rowXmlParts = [];
    for (let r = 0; r < grid.length; r++) {
      const cellsXml = [];
      let c = 0;
      while (c < maxCols) {
        const slot = grid[r][c];
        if (!slot) {
          cellsXml.push(
            `<w:tc><w:tcPr><w:tcW w:w="${colW}" w:type="dxa"/></w:tcPr>${makeParagraph('', { spacingBefore: 40, spacingAfter: 40 })}</w:tc>`,
          );
          c++;
          continue;
        }
        if (slot.skip) {
          c++;
          continue;
        }
        const span = slot.colSpan || 1;
        const tcPrParts = [`<w:tcW w:w="${colW * span}" w:type="dxa"/>`];
        if (span > 1) tcPrParts.push(`<w:gridSpan w:val="${span}"/>`);
        if (slot.vMerge === 'restart') tcPrParts.push('<w:vMerge w:val="restart"/>');
        else if (slot.vMerge === 'continue') tcPrParts.push('<w:vMerge/>');
        tcPrParts.push('<w:vAlign w:val="center"/>');
        if (slot.isHeader) tcPrParts.push('<w:shd w:val="clear" w:color="auto" w:fill="F1F5F9"/>');

        const innerRuns =
          slot.vMerge === 'continue'
            ? ''
            : await renderRichContentInline(
                slot.contentHtml,
                ctx,
                { bold: slot.isHeader, szHalfPt: Math.max(18, ctx.szHalfPt - 2) },
                (ctx.contentWidthInches / maxCols) * span - 0.15,
              );

        cellsXml.push(
          `<w:tc><w:tcPr>${tcPrParts.join('')}</w:tcPr>${makeParagraph(innerRuns, { jc: 'center', spacingBefore: 40, spacingAfter: 40, line: ctx.lineSpacingTwips })}</w:tc>`,
        );
        c += span;
      }
      rowXmlParts.push(`<w:tr>${cellsXml.join('')}</w:tr>`);
    }

    const borders = `<w:tblBorders><w:top w:val="single" w:sz="6" w:space="0" w:color="334155"/><w:left w:val="single" w:sz="6" w:space="0" w:color="334155"/><w:bottom w:val="single" w:sz="6" w:space="0" w:color="334155"/><w:right w:val="single" w:sz="6" w:space="0" w:color="334155"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="64748B"/><w:insideV w:val="single" w:sz="4" w:space="0" w:color="64748B"/></w:tblBorders>`;
    const cellMar = `<w:tblCellMar><w:top w:w="50" w:type="dxa"/><w:left w:w="80" w:type="dxa"/><w:bottom w:w="50" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar>`;
    return `<w:tbl><w:tblPr><w:tblW w:w="${tblWidth}" w:type="dxa"/><w:jc w:val="center"/>${borders}${cellMar}</w:tblPr><w:tblGrid>${gridCols}</w:tblGrid>${rowXmlParts.join('')}</w:tbl>`;
  }

  async function renderRichContentInline(raw, ctx, style, maxImgWidthIn) {
    const blocks = splitHtmlBlocks(raw);
    let out = '';
    for (const blk of blocks) {
      if (blk.type === 'html') {
        out += renderInlineHtml(blk.value, ctx, style);
      } else if (blk.type === 'svg') {
        const media = await rasterizeSvgToPng(blk.value);
        const drawing = await registerMediaAndDrawing(media, maxImgWidthIn || 3.2, ctx);
        out += drawing || makeTextRun(' [Hình SVG] ', ctx, { italic: true, color: '64748B' });
      } else if (blk.type === 'img') {
        const srcMatch = blk.value.match(/\bsrc\s*=\s*["']([^"']+)["']/i);
        const media = srcMatch ? await loadImageToMedia(srcMatch[1]) : null;
        const drawing = await registerMediaAndDrawing(media, maxImgWidthIn || 3.2, ctx);
        out += drawing || makeTextRun(' [Hình minh họa] ', ctx, { italic: true, color: '64748B' });
      } else if (blk.type === 'table') {
        out += makeTextRun(' [Bảng] ', ctx, { italic: true, color: '64748B' });
      }
    }
    return out;
  }

  async function renderRichContentParagraphs(raw, prefixXml, ctx, pOpts) {
    const blocks = splitHtmlBlocks(raw);
    const out = [];
    let pendingInline = prefixXml || '';

    const flushPending = (extraOpts) => {
      if (pendingInline) {
        out.push(
          makeParagraph(pendingInline, {
            spacingBefore: (pOpts && pOpts.spacingBefore) !== undefined ? pOpts.spacingBefore : 50,
            spacingAfter: (pOpts && pOpts.spacingAfter) !== undefined ? pOpts.spacingAfter : 50,
            line: ctx.lineSpacingTwips,
            jc: (pOpts && pOpts.jc) || 'both',
            shading: pOpts && pOpts.shading,
            pBdr: pOpts && pOpts.pBdr,
            ind: pOpts && pOpts.ind,
            keepNext: extraOpts && extraOpts.keepNext,
          }),
        );
        pendingInline = '';
      }
    };

    for (const blk of blocks) {
      if (blk.type === 'html') {
        pendingInline += renderInlineHtml(blk.value, ctx, pOpts && pOpts.style);
      } else if (blk.type === 'table') {
        flushPending({ keepNext: false });
        out.push(await convertHtmlTableToWordTable(blk.value, ctx));
      } else if (blk.type === 'svg') {
        flushPending({ keepNext: false });
        const media = await rasterizeSvgToPng(blk.value);
        const drawing = await registerMediaAndDrawing(
          media,
          Math.min(4.8, ctx.contentWidthInches * 0.78),
          ctx,
        );
        out.push(
          makeParagraph(
            drawing ||
              makeTextRun('[Hình SVG không xuất được]', ctx, { italic: true, color: '64748B' }),
            {
              jc: 'center',
              spacingBefore: 60,
              spacingAfter: 60,
            },
          ),
        );
      } else if (blk.type === 'img') {
        flushPending({ keepNext: false });
        const srcMatch = blk.value.match(/\bsrc\s*=\s*["']([^"']+)["']/i);
        const media = srcMatch ? await loadImageToMedia(srcMatch[1]) : null;
        const drawing = await registerMediaAndDrawing(
          media,
          Math.min(4.8, ctx.contentWidthInches * 0.78),
          ctx,
        );
        out.push(
          makeParagraph(
            drawing ||
              makeTextRun('[Hình minh họa không tải được do CORS]', ctx, {
                italic: true,
                color: '64748B',
              }),
            {
              jc: 'center',
              spacingBefore: 60,
              spacingAfter: 60,
            },
          ),
        );
      }
    }
    flushPending();
    if (!out.length) out.push(makeParagraph(prefixXml || '', pOpts));
    return out.join('');
  }

  // ==================== EXAM LAYOUT HELPERS ====================

  function fallbackGroupQuestions(questions) {
    return {
      mcq: questions.filter((q) => (q.type || '').toLowerCase() === 'mcq'),
      msq: questions.filter((q) => (q.type || '').toLowerCase() === 'msq'),
      sa: questions.filter((q) => (q.type || '').toLowerCase() === 'sa'),
      tl: questions.filter((q) => (q.type || '').toLowerCase() === 'tl'),
    };
  }

  function fallbackStripPrefix(text) {
    return text
      ? String(text)
          .replace(/^\s*[A-Da-d][.)]\s*/, '')
          .trim()
      : '';
  }

  function fallbackFormatMsqAns(str) {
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

  function fallbackDetectCols(q, pref) {
    if (pref && pref !== 'auto') return `cols-${pref}`;
    const opts = [q.option_a, q.option_b, q.option_c, q.option_d].map((o) => String(o || ''));
    if (opts.some((o) => o.includes('<svg') || o.includes('<img'))) return 'cols-2';
    const maxLen = Math.max(
      ...opts.map((o) => o.replace(/\\frac|\\dfrac|\\sqrt|\\mathbb|\\vec/g, 'xx').length),
    );
    return maxLen <= 18 ? 'cols-4' : maxLen <= 55 ? 'cols-2' : 'cols-1';
  }

  function borderlessTableXml(widthTwips, colWidths, rowsXml, cellMarTopBottom) {
    const padTB = cellMarTopBottom !== undefined ? cellMarTopBottom : 25;
    const grid = colWidths.map((w) => `<w:gridCol w:w="${w}"/>`).join('');
    const noBorders =
      '<w:tblBorders><w:top w:val="none"/><w:left w:val="none"/><w:bottom w:val="none"/><w:right w:val="none"/><w:insideH w:val="none"/><w:insideV w:val="none"/></w:tblBorders>';
    const mar = `<w:tblCellMar><w:top w:w="${padTB}" w:type="dxa"/><w:left w:w="40" w:type="dxa"/><w:bottom w:w="${padTB}" w:type="dxa"/><w:right w:w="40" w:type="dxa"/></w:tblCellMar>`;
    return `<w:tbl><w:tblPr><w:tblW w:w="${widthTwips}" w:type="dxa"/>${noBorders}${mar}</w:tblPr><w:tblGrid>${grid}</w:tblGrid>${rowsXml}</w:tbl>`;
  }

  async function buildMcqOptionsTable(q, corr, colPref, ctx, stripPrefixFn) {
    const colCls =
      ns.engine && typeof ns.engine.detectCols === 'function'
        ? ns.engine.detectCols(q, colPref || 'auto', false)
        : fallbackDetectCols(q, colPref);
    const numCols = colCls === 'cols-4' ? 4 : colCls === 'cols-2' ? 2 : 1;
    const items = [
      { label: 'A', raw: q.option_a },
      { label: 'B', raw: q.option_b },
      { label: 'C', raw: q.option_c },
      { label: 'D', raw: q.option_d },
    ];

    const colW = Math.floor(ctx.contentWidthTwips / numCols);
    const colWidths = Array.from({ length: numCols }, () => colW);
    const maxImgIn = Math.max(1.2, ctx.contentWidthInches / numCols - 0.35);

    const rows = [];
    for (let i = 0; i < items.length; i += numCols) {
      const slice = items.slice(i, i + numCols);
      const tcs = [];
      for (const item of slice) {
        const isCorrect = ctx.mode === 'solution' && corr === item.label;
        const lblRun = makeTextRun(`${item.label}. `, ctx, {
          bold: true,
          underline: isCorrect,
          color: isCorrect ? ctx.accentHex : undefined,
        });
        const contentXml = await renderRichContentInline(
          stripPrefixFn(item.raw),
          ctx,
          {},
          maxImgIn,
        );
        tcs.push(
          `<w:tc><w:tcPr><w:tcW w:w="${colW}" w:type="dxa"/></w:tcPr>${makeParagraph(lblRun + contentXml, { spacingBefore: 20, spacingAfter: 20, line: ctx.lineSpacingTwips })}</w:tc>`,
        );
      }
      rows.push(`<w:tr>${tcs.join('')}</w:tr>`);
    }

    return borderlessTableXml(ctx.contentWidthTwips, colWidths, rows.join(''), 20);
  }

  async function buildSolutionXml(q, shortAns, ctx) {
    const titleText = shortAns ? `Lời giải (${shortAns}): ` : 'Lời giải: ';
    const titleRun = makeTextRun(titleText, ctx, { bold: true, color: ctx.accentHex });
    const pBdr = `<w:left w:val="single" w:sz="16" w:space="6" w:color="${ctx.accentHex}"/>`;
    const bodyRaw = q.explanation ? String(q.explanation) : '(Chưa có lời giải)';
    return renderRichContentParagraphs(bodyRaw, titleRun, ctx, {
      spacingBefore: 60,
      spacingAfter: 80,
      shading: ctx.accentLightHex,
      pBdr,
      ind: 'w:left="140" w:right="80"',
      style: q.explanation ? {} : { italic: true, color: '64748B' },
    });
  }

  function buildAnswerKeyXml(groups, code, ctx, formatMsqAnsFn) {
    const parts = [];
    parts.push(makePageBreakParagraph());
    parts.push(
      makeParagraph(
        makeTextRun(`BẢNG ĐÁP ÁN - MÃ ĐỀ ${code}`, ctx, {
          bold: true,
          szHalfPt: ctx.szHalfPt + 4,
          color: ctx.accentHex,
        }),
        { jc: 'center', spacingBefore: 80, spacingAfter: 140 },
      ),
    );

    const tblBorders =
      '<w:tblBorders><w:top w:val="single" w:sz="6" w:space="0" w:color="334155"/><w:left w:val="single" w:sz="6" w:space="0" w:color="334155"/><w:bottom w:val="single" w:sz="6" w:space="0" w:color="334155"/><w:right w:val="single" w:sz="6" w:space="0" w:color="334155"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="64748B"/><w:insideV w:val="single" w:sz="4" w:space="0" w:color="64748B"/></w:tblBorders>';
    const cellMar =
      '<w:tblCellMar><w:top w:w="50" w:type="dxa"/><w:left w:w="60" w:type="dxa"/><w:bottom w:w="50" w:type="dxa"/><w:right w:w="60" w:type="dxa"/></w:tblCellMar>';

    const makeStyledCell = (text, w, bold, fill) => {
      const shd = fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${fill}"/>` : '';
      return `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${shd}<w:vAlign w:val="center"/></w:tcPr>${makeParagraph(makeTextRun(text, ctx, { bold: !!bold, szHalfPt: Math.max(18, ctx.szHalfPt - 2) }), { jc: 'center', spacingBefore: 30, spacingAfter: 30 })}</w:tc>`;
    };

    if (groups.mcq.length) {
      parts.push(
        makeParagraph(
          makeTextRun('PHẦN I. Trắc nghiệm nhiều lựa chọn', ctx, {
            bold: true,
            color: ctx.accentHex,
          }),
          { spacingBefore: 100, spacingAfter: 60 },
        ),
      );
      for (let s = 0; s < groups.mcq.length; s += 10) {
        const sl = groups.mcq.slice(s, s + 10);
        const firstW = 1200;
        const cellW = Math.floor((ctx.contentWidthTwips - firstW) / Math.max(1, sl.length));
        const grid =
          `<w:gridCol w:w="${firstW}"/>` + sl.map(() => `<w:gridCol w:w="${cellW}"/>`).join('');
        const hdr = `<w:tr>${makeStyledCell('Câu', firstW, true, 'F1F5F9')}${sl.map((_, i) => makeStyledCell(String(s + i + 1), cellW, true, 'F1F5F9')).join('')}</w:tr>`;
        const ans = `<w:tr>${makeStyledCell('Đáp án', firstW, true, '')}${sl.map((q) => makeStyledCell(String(q.correct_option || '').toUpperCase(), cellW, true, '')).join('')}</w:tr>`;
        parts.push(
          `<w:tbl><w:tblPr><w:tblW w:w="${ctx.contentWidthTwips}" w:type="dxa"/>${tblBorders}${cellMar}</w:tblPr><w:tblGrid>${grid}</w:tblGrid>${hdr}${ans}</w:tbl>`,
        );
        parts.push(makeParagraph('', { spacingBefore: 20, spacingAfter: 40 }));
      }
    }

    if (groups.msq.length) {
      parts.push(
        makeParagraph(
          makeTextRun('PHẦN II. Trắc nghiệm đúng sai', ctx, { bold: true, color: ctx.accentHex }),
          { spacingBefore: 100, spacingAfter: 60 },
        ),
      );
      const w1 = 1600;
      const w2 = ctx.contentWidthTwips - w1;
      const rows = [
        `<w:tr>${makeStyledCell('Câu', w1, true, 'F1F5F9')}${makeStyledCell('Đáp án', w2, true, 'F1F5F9')}</w:tr>`,
        ...groups.msq.map(
          (q, i) =>
            `<w:tr>${makeStyledCell(`Câu ${i + 1}`, w1, true, '')}${makeStyledCell(formatMsqAnsFn(q.correct_option), w2, false, '')}</w:tr>`,
        ),
      ];
      parts.push(
        `<w:tbl><w:tblPr><w:tblW w:w="${ctx.contentWidthTwips}" w:type="dxa"/>${tblBorders}${cellMar}</w:tblPr><w:tblGrid><w:gridCol w:w="${w1}"/><w:gridCol w:w="${w2}"/></w:tblGrid>${rows.join('')}</w:tbl>`,
      );
    }

    if (groups.sa.length) {
      parts.push(
        makeParagraph(
          makeTextRun('PHẦN III. Trả lời ngắn', ctx, { bold: true, color: ctx.accentHex }),
          { spacingBefore: 100, spacingAfter: 60 },
        ),
      );
      for (let s = 0; s < groups.sa.length; s += 6) {
        const sl = groups.sa.slice(s, s + 6);
        const firstW = 1300;
        const cellW = Math.floor((ctx.contentWidthTwips - firstW) / Math.max(1, sl.length));
        const grid =
          `<w:gridCol w:w="${firstW}"/>` + sl.map(() => `<w:gridCol w:w="${cellW}"/>`).join('');
        const hdr = `<w:tr>${makeStyledCell('Câu', firstW, true, 'F1F5F9')}${sl.map((_, i) => makeStyledCell(`Câu ${s + i + 1}`, cellW, true, 'F1F5F9')).join('')}</w:tr>`;
        const ans = `<w:tr>${makeStyledCell('Đáp số', firstW, true, '')}${sl.map((q) => makeStyledCell(String(q.correct_option || ''), cellW, true, '')).join('')}</w:tr>`;
        parts.push(
          `<w:tbl><w:tblPr><w:tblW w:w="${ctx.contentWidthTwips}" w:type="dxa"/>${tblBorders}${cellMar}</w:tblPr><w:tblGrid>${grid}</w:tblGrid>${hdr}${ans}</w:tbl>`,
        );
        parts.push(makeParagraph('', { spacingBefore: 20, spacingAfter: 40 }));
      }
    }

    return parts.join('');
  }

  function buildExamHeaderXml(totalQuestions, cfg, ctx) {
    const leftW = Math.round(ctx.contentWidthTwips * 0.43);
    const rightW = ctx.contentWidthTwips - leftW;
    const smallSz = Math.max(18, ctx.szHalfPt - 2);

    const leftCell =
      `<w:tc><w:tcPr><w:tcW w:w="${leftW}" w:type="dxa"/></w:tcPr>` +
      makeParagraph(makeTextRun(String(cfg.dept || '').toUpperCase(), ctx, { szHalfPt: smallSz }), {
        jc: 'center',
        spacingBefore: 0,
        spacingAfter: 20,
      }) +
      makeParagraph(
        makeTextRun(String(cfg.school || '').toUpperCase(), ctx, { bold: true, szHalfPt: smallSz }),
        {
          jc: 'center',
          spacingBefore: 0,
          spacingAfter: 20,
          pBdr: '<w:bottom w:val="single" w:sz="6" w:space="2" w:color="334155"/>',
        },
      ) +
      makeParagraph(
        makeTextRun(`(Đề thi gồm ${totalQuestions} câu hỏi)`, ctx, {
          italic: true,
          szHalfPt: Math.max(18, smallSz - 2),
        }),
        { jc: 'center', spacingBefore: 40, spacingAfter: 0 },
      ) +
      `</w:tc>`;

    const rightCell =
      `<w:tc><w:tcPr><w:tcW w:w="${rightW}" w:type="dxa"/></w:tcPr>` +
      makeParagraph(
        makeTextRun(String(cfg.title || '').toUpperCase(), ctx, {
          bold: true,
          szHalfPt: ctx.szHalfPt,
          color: ctx.accentHex,
        }),
        { jc: 'center', spacingBefore: 0, spacingAfter: 20 },
      ) +
      makeParagraph(
        makeTextRun(String(cfg.subject || ''), ctx, { bold: true, szHalfPt: smallSz }),
        { jc: 'center', spacingBefore: 0, spacingAfter: 20 },
      ) +
      makeParagraph(
        makeTextRun(
          `Thời gian làm bài: ${cfg.time || '90 phút'}, không kể thời gian phát đề`,
          ctx,
          { italic: true, szHalfPt: Math.max(18, smallSz - 2) },
        ),
        { jc: 'center', spacingBefore: 20, spacingAfter: 0 },
      ) +
      `</w:tc>`;

    const headerTbl = borderlessTableXml(
      ctx.contentWidthTwips,
      [leftW, rightW],
      `<w:tr>${leftCell}${rightCell}</w:tr>`,
      10,
    );

    // Student info row with bordered "Mã đề" box
    const nameW = Math.round(ctx.contentWidthTwips * 0.56);
    const sbdW = Math.round(ctx.contentWidthTwips * 0.26);
    const codeW = ctx.contentWidthTwips - nameW - sbdW;

    const codeBoxBorders = `<w:tcBorders><w:top w:val="single" w:sz="10" w:space="0" w:color="${ctx.accentHex}"/><w:left w:val="single" w:sz="10" w:space="0" w:color="${ctx.accentHex}"/><w:bottom w:val="single" w:sz="10" w:space="0" w:color="${ctx.accentHex}"/><w:right w:val="single" w:sz="10" w:space="0" w:color="${ctx.accentHex}"/></w:tcBorders>`;
    const infoRow =
      `<w:tr>` +
      `<w:tc><w:tcPr><w:tcW w:w="${nameW}" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>${makeParagraph(makeTextRun('Họ và tên: ........................................................', ctx, { szHalfPt: smallSz }), { spacingBefore: 60, spacingAfter: 40 })}</w:tc>` +
      `<w:tc><w:tcPr><w:tcW w:w="${sbdW}" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>${makeParagraph(makeTextRun('SBD: ......................', ctx, { szHalfPt: smallSz }), { spacingBefore: 60, spacingAfter: 40 })}</w:tc>` +
      `<w:tc><w:tcPr><w:tcW w:w="${codeW}" w:type="dxa"/>${codeBoxBorders}<w:vAlign w:val="center"/></w:tcPr>${makeParagraph(makeTextRun(`Mã đề ${cfg.code || '101'}`, ctx, { bold: true, szHalfPt: smallSz, color: ctx.accentHex }), { jc: 'center', spacingBefore: 40, spacingAfter: 40 })}</w:tc>` +
      `</w:tr>`;

    const infoTbl = borderlessTableXml(ctx.contentWidthTwips, [nameW, sbdW, codeW], infoRow, 40);
    return headerTbl + makeParagraph('', { spacingBefore: 40, spacingAfter: 40 }) + infoTbl;
  }

  function buildPartHeadingXml(label, note, cfg, ctx) {
    const pOpts = {
      spacingBefore: 160,
      spacingAfter: 70,
      keepNext: true,
      line: ctx.lineSpacingTwips,
    };
    if (cfg.fillPart) {
      pOpts.shading = ctx.accentLightHex;
      pOpts.pBdr = `<w:left w:val="single" w:sz="18" w:space="6" w:color="${ctx.accentHex}"/>`;
      pOpts.ind = 'w:left="80"';
    }
    return makeParagraph(
      makeTextRun(label + ' ', ctx, { bold: true, color: ctx.accentHex }) +
        makeTextRun(note, ctx, { italic: true, szHalfPt: Math.max(18, ctx.szHalfPt - 1) }),
      pOpts,
    );
  }

  async function buildSingleExamBodyXml(questions, examCfg, ctx) {
    const groupFn =
      ns.engine && typeof ns.engine.groupQuestions === 'function'
        ? ns.engine.groupQuestions
        : fallbackGroupQuestions;
    const stripPrefixFn =
      ns.engine && typeof ns.engine.stripPrefix === 'function'
        ? ns.engine.stripPrefix
        : fallbackStripPrefix;
    const formatMsqAnsFn =
      ns.engine && typeof ns.engine.formatMsqAns === 'function'
        ? ns.engine.formatMsqAns
        : fallbackFormatMsqAns;
    const groups = groupFn(questions);

    const parts = [];
    parts.push(buildExamHeaderXml(questions.length, examCfg, ctx));

    const roman = ['I', 'II', 'III', 'IV'];
    let pIdx = 1;

    const appendDedicatedMedia = (q) => {
      let extra = '';
      if (q && q.svg && String(q.svg).includes('<svg')) extra += String(q.svg);
      if (q && q.image && String(q.image).trim()) {
        const imgVal = String(q.image).trim();
        extra += imgVal.startsWith('<img') ? imgVal : `<img src="${imgVal}" alt="Hình minh họa" />`;
      }
      return extra;
    };

    if (groups.mcq.length) {
      parts.push(
        buildPartHeadingXml(
          `PHẦN ${roman[pIdx++ - 1]}. Câu trắc nghiệm nhiều phương án lựa chọn.`,
          `Thí sinh trả lời từ câu 1 đến câu ${groups.mcq.length}.`,
          examCfg,
          ctx,
        ),
      );

      for (let i = 0; i < groups.mcq.length; i++) {
        const q = groups.mcq[i];
        const corr = String(q.correct_option || '')
          .trim()
          .toUpperCase();
        const qLabel = makeTextRun(`Câu ${i + 1}. `, ctx, { bold: true, color: ctx.accentHex });
        const stemRaw = String(q.question || '') + appendDedicatedMedia(q);
        parts.push(
          await renderRichContentParagraphs(stemRaw, qLabel, ctx, {
            spacingBefore: 80,
            spacingAfter: 30,
            shading: examCfg.fillQuestion === 'card' ? ctx.accentLightHex : undefined,
          }),
        );
        parts.push(await buildMcqOptionsTable(q, corr, examCfg.colPref, ctx, stripPrefixFn));
        if (examCfg.mode === 'solution') {
          parts.push(await buildSolutionXml(q, `Chọn ${corr}`, ctx));
        }
      }
    }

    if (groups.msq.length) {
      parts.push(
        buildPartHeadingXml(
          `PHẦN ${roman[pIdx++ - 1]}. Câu trắc nghiệm đúng sai.`,
          'Trong mỗi ý a), b), c), d) ở mỗi câu, thí sinh chọn đúng hoặc sai.',
          examCfg,
          ctx,
        ),
      );

      for (let i = 0; i < groups.msq.length; i++) {
        const q = groups.msq[i];
        const qLabel = makeTextRun(`Câu ${i + 1}. `, ctx, { bold: true, color: ctx.accentHex });
        parts.push(
          await renderRichContentParagraphs(
            String(q.question || '') + appendDedicatedMedia(q),
            qLabel,
            ctx,
            {
              spacingBefore: 80,
              spacingAfter: 30,
            },
          ),
        );
        const letters = ['a', 'b', 'c', 'd'];
        const keys = ['option_a', 'option_b', 'option_c', 'option_d'];
        for (let k = 0; k < 4; k++) {
          const lbl = makeTextRun(`${letters[k]}) `, ctx, { bold: true });
          parts.push(
            await renderRichContentParagraphs(stripPrefixFn(q[keys[k]]), lbl, ctx, {
              spacingBefore: 20,
              spacingAfter: 20,
              ind: 'w:left="320"',
            }),
          );
        }
        if (examCfg.mode === 'solution') {
          parts.push(await buildSolutionXml(q, formatMsqAnsFn(q.correct_option), ctx));
        }
      }
    }

    if (groups.sa.length) {
      parts.push(
        buildPartHeadingXml(
          `PHẦN ${roman[pIdx++ - 1]}. Câu trắc nghiệm trả lời ngắn.`,
          `Thí sinh trả lời từ câu 1 đến câu ${groups.sa.length}.`,
          examCfg,
          ctx,
        ),
      );

      for (let i = 0; i < groups.sa.length; i++) {
        const q = groups.sa[i];
        const qLabel = makeTextRun(`Câu ${i + 1}. `, ctx, { bold: true, color: ctx.accentHex });
        parts.push(
          await renderRichContentParagraphs(
            String(q.question || '') + appendDedicatedMedia(q),
            qLabel,
            ctx,
            {
              spacingBefore: 80,
              spacingAfter: 30,
            },
          ),
        );
        if (examCfg.mode === 'student') {
          parts.push(
            makeParagraph(
              makeTextRun('Đáp số: ...............................', ctx, { italic: true }),
              { spacingBefore: 20, spacingAfter: 40 },
            ),
          );
        }
        if (examCfg.mode === 'solution') {
          parts.push(await buildSolutionXml(q, `Đáp số: ${q.correct_option || ''}`, ctx));
        }
      }
    }

    if (groups.tl.length) {
      parts.push(
        buildPartHeadingXml(
          `PHẦN ${roman[pIdx - 1]}. Tự luận.`,
          'Thí sinh trình bày lời giải chi tiết.',
          examCfg,
          ctx,
        ),
      );

      for (let i = 0; i < groups.tl.length; i++) {
        const q = groups.tl[i];
        const qLabel = makeTextRun(`Câu ${i + 1}. `, ctx, { bold: true, color: ctx.accentHex });
        parts.push(
          await renderRichContentParagraphs(
            String(q.question || '') + appendDedicatedMedia(q),
            qLabel,
            ctx,
            {
              spacingBefore: 80,
              spacingAfter: 40,
            },
          ),
        );
        if (examCfg.mode === 'solution') {
          parts.push(await buildSolutionXml(q, '', ctx));
        }
      }
    }

    parts.push(
      makeParagraph(makeTextRun('-------------- HẾT --------------', ctx, { bold: true }), {
        jc: 'center',
        spacingBefore: 160,
        spacingAfter: 80,
      }),
    );

    if (examCfg.mode === 'answer_key') {
      parts.push(buildAnswerKeyXml(groups, examCfg.code || '101', ctx, formatMsqAnsFn));
    }

    return parts.join('');
  }

  // ==================== OOXML PACKAGE ASSEMBLY ====================

  function buildSectionPropsXml(margins, headerRId, footerRId, showHF, pageBorder, startPage1) {
    const parts = [];
    if (showHF && headerRId) {
      parts.push(`<w:headerReference w:type="default" r:id="${headerRId}"/>`);
    }
    if (showHF && footerRId) {
      parts.push(`<w:footerReference w:type="default" r:id="${footerRId}"/>`);
    }
    parts.push(`<w:pgSz w:w="${A4_WIDTH_TWIPS}" w:h="${A4_HEIGHT_TWIPS}"/>`);
    parts.push(
      `<w:pgMar w:top="${margins.top}" w:right="${margins.right}" w:bottom="${margins.bottom}" w:left="${margins.left}" w:header="${margins.header}" w:footer="${margins.footer}" w:gutter="0"/>`,
    );
    if (pageBorder === 'single' || pageBorder === 'double') {
      const val = pageBorder === 'double' ? 'double' : 'single';
      parts.push(
        `<w:pgBorders w:offsetFrom="page"><w:top w:val="${val}" w:sz="6" w:space="18" w:color="334155"/><w:left w:val="${val}" w:sz="6" w:space="18" w:color="334155"/><w:bottom w:val="${val}" w:sz="6" w:space="18" w:color="334155"/><w:right w:val="${val}" w:sz="6" w:space="18" w:color="334155"/></w:pgBorders>`,
      );
    }
    if (startPage1) {
      parts.push('<w:pgNumType w:start="1"/>');
    }
    parts.push('<w:titlePg/>');
    return `<w:sectPr>${parts.join('')}</w:sectPr>`;
  }

  function buildStylesXml(fontName, szHalfPt, lineSpacingTwips) {
    return `${XML_DECL}
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults>
    <w:rPrDefault>
      <w:rPr>
        <w:rFonts w:ascii="${escapeXml(fontName)}" w:hAnsi="${escapeXml(fontName)}" w:cs="${escapeXml(fontName)}"/>
        <w:sz w:val="${szHalfPt}"/>
        <w:szCs w:val="${szHalfPt}"/>
        <w:lang w:val="vi-VN"/>
      </w:rPr>
    </w:rPrDefault>
    <w:pPrDefault>
      <w:pPr>
        <w:spacing w:after="60" w:line="${lineSpacingTwips}" w:lineRule="auto"/>
      </w:pPr>
    </w:pPrDefault>
  </w:docDefaults>
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal"/>
    <w:qFormat/>
  </w:style>
</w:styles>`;
  }

  function buildHeaderXml(titleText, rightText, fontName, contentWidthTwips) {
    const smallStyle = { font: fontName, szHalfPt: 18, italic: true, color: '475569' };
    const fakeCtx = { fontName, szHalfPt: 18 };
    const inner =
      makeTextRun(String(titleText || ''), fakeCtx, smallStyle) +
      '<w:r><w:tab/></w:r>' +
      makeTextRun(String(rightText || ''), fakeCtx, smallStyle);
    const tabs = `<w:tab w:val="right" w:pos="${contentWidthTwips}"/>`;
    const pBdr = '<w:bottom w:val="single" w:sz="4" w:space="3" w:color="CBD5E1"/>';
    return `${XML_DECL}
<w:hdr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  ${makeParagraph(inner, { tabs, pBdr, spacingBefore: 0, spacingAfter: 40 })}
</w:hdr>`;
  }

  function buildFooterXml(footerLeft, code, fontName, contentWidthTwips) {
    const smallStyle = { font: fontName, szHalfPt: 19, color: '475569' };
    const boldStyle = { font: fontName, szHalfPt: 19, bold: true, color: '475569' };
    const fakeCtx = { fontName, szHalfPt: 19 };
    const inner =
      makeTextRun(String(footerLeft || ''), fakeCtx, smallStyle) +
      '<w:r><w:tab/></w:r>' +
      makeTextRun(`Mã đề ${code} - Trang `, fakeCtx, boldStyle) +
      `<w:fldSimple w:instr="PAGE">${makeTextRun('1', fakeCtx, boldStyle)}</w:fldSimple>` +
      makeTextRun('/', fakeCtx, boldStyle) +
      `<w:fldSimple w:instr="NUMPAGES">${makeTextRun('1', fakeCtx, boldStyle)}</w:fldSimple>`;
    const tabs = `<w:tab w:val="right" w:pos="${contentWidthTwips}"/>`;
    const pBdr = '<w:top w:val="single" w:sz="4" w:space="3" w:color="CBD5E1"/>';
    return `${XML_DECL}
<w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  ${makeParagraph(inner, { tabs, pBdr, spacingBefore: 40, spacingAfter: 0 })}
</w:ftr>`;
  }

  function buildContentTypesXml(hasPng, hasJpg, hasBin, hasHeader, footerCount) {
    const defaults = [
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>',
      '<Default Extension="xml" ContentType="application/xml"/>',
    ];
    if (hasPng) defaults.push('<Default Extension="png" ContentType="image/png"/>');
    if (hasJpg) defaults.push('<Default Extension="jpg" ContentType="image/jpeg"/>');
    if (hasBin)
      defaults.push(
        '<Default Extension="bin" ContentType="application/vnd.openxmlformats-officedocument.oleObject"/>',
      );

    const overrides = [
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>',
      '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>',
    ];
    if (hasHeader) {
      overrides.push(
        '<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>',
      );
    }
    for (let i = 1; i <= footerCount; i++) {
      overrides.push(
        `<Override PartName="/word/footer${i}.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>`,
      );
    }

    return `${XML_DECL}
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  ${defaults.join('\n  ')}
  ${overrides.join('\n  ')}
</Types>`;
  }

  function buildRootRelsXml() {
    return `${XML_DECL}
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;
  }

  function buildDocRelsXml(hasHeader, footerCount, mediaList, oleList) {
    const rels = [
      '<Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>',
    ];
    if (hasHeader) {
      rels.push(
        '<Relationship Id="rIdHeader1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/>',
      );
    }
    for (let i = 1; i <= footerCount; i++) {
      rels.push(
        `<Relationship Id="rIdFooter${i}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer${i}.xml"/>`,
      );
    }
    for (const m of mediaList) {
      rels.push(
        `<Relationship Id="${m.rId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${m.fileName}"/>`,
      );
    }
    for (const o of oleList || []) {
      rels.push(
        `<Relationship Id="${o.rId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/oleObject" Target="embeddings/${o.fileName}"/>`,
      );
    }
    return `${XML_DECL}
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${rels.join('\n  ')}
</Relationships>`;
  }

  async function buildMultiExamDocxBlob(variants, baseCfg, mode, opts) {
    const JSZipCtor = (opts && opts.JSZip) || (typeof window !== 'undefined' ? window.JSZip : null);
    if (!JSZipCtor) {
      throw new Error('Thư viện JSZip chưa được tải. Vui lòng kiểm tra kết nối mạng.');
    }
    if (!Array.isArray(variants) || !variants.length) {
      throw new Error('Chưa có dữ liệu câu hỏi để xuất Word.');
    }

    const cfg = baseCfg || {};
    const fontName = mapFontFamily(cfg.fontFamily);
    const szHalfPt = parseFontSizeHalfPt(cfg.fontSize);
    const margins = marginTwips(cfg.margin);
    const contentWidthTwips = A4_WIDTH_TWIPS - margins.left - margins.right;
    const contentWidthInches = contentWidthTwips / 1440;
    const lineFactor = Math.max(1.05, Math.min(2.0, Number(cfg.lineHeight) || 1.35));
    const lineSpacingTwips = Math.round(lineFactor * 240);
    const accentHex = hexColor(cfg.accentColor, '111827');
    const accentLightHex = blendHexWithWhite(accentHex, 0.08);
    const wordMathMode = cfg.wordMathMode === 'mathtype' ? 'mathtype' : 'equation';
    const showHF = !!cfg.showRunHF;

    const ctx = {
      fontName,
      szHalfPt,
      lineSpacingTwips,
      contentWidthTwips,
      contentWidthInches,
      accentHex,
      accentLightHex,
      wordMathMode,
      mode: mode || cfg.mode || 'student',
      mediaList: [],
      oleList: [],
      oleShapeCounter: 0,
      hasShapetypeDef: false,
      mathPreviewCache: new Map(),
      katex: (opts && opts.katex) || (typeof window !== 'undefined' ? window.katex : null),
      DOMParser:
        (opts && opts.DOMParser) || (typeof window !== 'undefined' ? window.DOMParser : null),
    };

    if (wordMathMode === 'mathtype' && ns.mtef && typeof ns.mtef.latexToOleBin === 'function') {
      await prepareMathTypePreviews(variants, ctx);
    }

    const bodyParts = [];
    for (let i = 0; i < variants.length; i++) {
      const v = variants[i];
      const examCfg = { ...cfg, code: v.code || cfg.code || '101', mode: ctx.mode };
      const sectionHtml = await buildSingleExamBodyXml(v.questions || [], examCfg, ctx);
      bodyParts.push(sectionHtml);

      if (i < variants.length - 1) {
        const sectPr = buildSectionPropsXml(
          margins,
          showHF ? 'rIdHeader1' : null,
          showHF ? `rIdFooter${i + 1}` : null,
          showHF,
          cfg.pageBorder,
          true,
        );
        bodyParts.push(makeParagraph('', { sectPr }));
      }
    }

    const finalSectPr = buildSectionPropsXml(
      margins,
      showHF ? 'rIdHeader1' : null,
      showHF ? `rIdFooter${variants.length}` : null,
      showHF,
      cfg.pageBorder,
      variants.length > 1,
    );

    const documentXml = `${XML_DECL}
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
  xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math"
  xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
  xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"
  xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
  xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"
  xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"
  xmlns:v="urn:schemas-microsoft-com:vml"
  xmlns:o="urn:schemas-microsoft-com:office:office">
  <w:body>
    ${bodyParts.join('\n    ')}
    ${finalSectPr}
  </w:body>
</w:document>`;

    const zip = new JSZipCtor();
    const hasPng = ctx.mediaList.some((m) => m.ext === 'png');
    const hasJpg = ctx.mediaList.some((m) => m.ext === 'jpg');
    const hasBin = ctx.oleList.length > 0;

    zip.file(
      '[Content_Types].xml',
      buildContentTypesXml(hasPng, hasJpg, hasBin, showHF, showHF ? variants.length : 0),
    );
    zip.file('_rels/.rels', buildRootRelsXml());
    zip.file('word/document.xml', documentXml);
    zip.file('word/styles.xml', buildStylesXml(fontName, szHalfPt, lineSpacingTwips));
    if (showHF) {
      zip.file(
        'word/header1.xml',
        buildHeaderXml(cfg.title, cfg.runHeader, fontName, contentWidthTwips),
      );
      for (let i = 0; i < variants.length; i++) {
        zip.file(
          `word/footer${i + 1}.xml`,
          buildFooterXml(
            cfg.runFooter,
            variants[i].code || cfg.code || '101',
            fontName,
            contentWidthTwips,
          ),
        );
      }
    }
    zip.file(
      'word/_rels/document.xml.rels',
      buildDocRelsXml(showHF, showHF ? variants.length : 0, ctx.mediaList, ctx.oleList),
    );
    for (const m of ctx.mediaList) {
      zip.file(`word/media/${m.fileName}`, m.bytes);
    }
    for (const o of ctx.oleList) {
      zip.file(`word/embeddings/${o.fileName}`, o.bytes);
    }

    const blobType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    if (opts && opts.returnZip) {
      return { zip, documentXml, mediaCount: ctx.mediaList.length, oleCount: ctx.oleList.length };
    }
    return zip.generateAsync({
      type: 'blob',
      mimeType: blobType,
      compression: 'DEFLATE',
      compressionOptions: { level: 6 },
    });
  }

  async function buildExamDocxBlob(resolvedQuestions, cfg, opts) {
    const variant = {
      code: (cfg && cfg.code) || '101',
      questions: resolvedQuestions || [],
    };
    return buildMultiExamDocxBlob([variant], cfg, (cfg && cfg.mode) || 'student', opts);
  }

  function triggerDownload(blob, filename) {
    if (ns.batch && typeof ns.batch.triggerBlobDownload === 'function') {
      ns.batch.triggerBlobDownload(blob, filename);
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  async function exportCurrentExamToWord(resolvedQuestions, cfg) {
    const blob = await buildExamDocxBlob(resolvedQuestions, cfg);
    const code = String((cfg && cfg.code) || '101')
      .trim()
      .replace(/\s+/g, '-');
    const mathTag = cfg && cfg.wordMathMode === 'mathtype' ? 'mathtype' : 'equation';
    const modeTag =
      cfg && cfg.mode === 'solution'
        ? 'loi-giai'
        : cfg && cfg.mode === 'answer_key'
          ? 'kem-dap-an'
          : 'de-thi';
    const filename = `De_${modeTag}_ma_${code}_${mathTag}.docx`;
    triggerDownload(blob, filename);
    return { filename, wordMathMode: mathTag };
  }

  async function exportBatchExamsToWord(variants, baseCfg, mode) {
    const blob = await buildMultiExamDocxBlob(variants, baseCfg, mode);
    const firstCode = variants[0].code;
    const lastCode = variants[variants.length - 1].code;
    const codeSpan = variants.length === 1 ? firstCode : `${firstCode}-${lastCode}`;
    const mathTag = baseCfg && baseCfg.wordMathMode === 'mathtype' ? 'mathtype' : 'equation';
    const modeTag = mode === 'solution' ? 'loi_giai' : 'de_hs';
    const filename = `Bo_${variants.length}_de_${modeTag}_${codeSpan}_${mathTag}.docx`;
    triggerDownload(blob, filename);
    return { filename, wordMathMode: mathTag, count: variants.length };
  }

  ns.word = {
    latexToOmml,
    normalizeLatexForMathType,
    buildExamDocxBlob,
    buildMultiExamDocxBlob,
    exportCurrentExamToWord,
    exportBatchExamsToWord,
  };
})((window.ExamPDF = window.ExamPDF || {}));

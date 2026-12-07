/**
 * MathType MTEF v5 -> LaTeX (browser).
 * Includes a minimal OLE/CFB compound-file reader to extract the
 * "Equation Native" stream from an oleObject*.bin, then parses MTEF.
 *
 * Exposes: window.Mtef2Latex.binToLatex(uint8array) -> string
 */
(function (global) {
  "use strict";

  // ---------------- Minimal CFB (OLE compound file) reader ----------------
  function readCFBStream(buf, wantName) {
    const dv = new DataView(buf.buffer || buf, buf.byteOffset || 0, buf.byteLength);
    const u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    // signature
    const sig = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
    for (let i = 0; i < 8; i++) if (u8[i] !== sig[i]) return null;

    const sectorShift = dv.getUint16(30, true);
    const miniShift = dv.getUint16(32, true);
    const secSize = 1 << sectorShift; // usually 512
    const miniSize = 1 << miniShift; // usually 64
    const numFatSectors = dv.getUint32(44, true);
    const dirStart = dv.getUint32(48, true);
    const miniCutoff = dv.getUint32(56, true); // usually 4096
    const miniFatStart = dv.getUint32(60, true);
    const numMiniFat = dv.getUint32(64, true);
    const difatStart = dv.getUint32(68, true);
    const numDifat = dv.getUint32(72, true);

    const sectorOffset = (sid) => (sid + 1) * secSize;

    // Build DIFAT (list of FAT sector ids)
    const fatSectors = [];
    for (let i = 0; i < 109; i++) {
      const v = dv.getUint32(76 + i * 4, true);
      if (v === 0xffffffff) break;
      fatSectors.push(v);
    }
    // extended DIFAT
    let ds = difatStart;
    let guard = 0;
    while (ds !== 0xfffffffe && ds !== 0xffffffff && guard++ < 100000) {
      const base = sectorOffset(ds);
      const cnt = secSize / 4 - 1;
      for (let i = 0; i < cnt; i++) {
        const v = dv.getUint32(base + i * 4, true);
        if (v !== 0xffffffff) fatSectors.push(v);
      }
      ds = dv.getUint32(base + cnt * 4, true);
    }

    // Read FAT
    const fat = [];
    for (const fs of fatSectors) {
      const base = sectorOffset(fs);
      for (let i = 0; i < secSize / 4; i++) fat.push(dv.getUint32(base + i * 4, true));
    }

    const readChain = (start) => {
      const out = [];
      let s = start;
      let g = 0;
      while (s !== 0xfffffffe && s !== 0xffffffff && g++ < 1000000) {
        const base = sectorOffset(s);
        for (let i = 0; i < secSize; i++) out.push(u8[base + i]);
        s = fat[s];
        if (s === undefined) break;
      }
      return new Uint8Array(out);
    };

    // Mini FAT
    const miniFat = [];
    {
      let s = miniFatStart;
      let g = 0;
      while (s !== 0xfffffffe && s !== 0xffffffff && g++ < 100000) {
        const base = sectorOffset(s);
        for (let i = 0; i < secSize / 4; i++) miniFat.push(dv.getUint32(base + i * 4, true));
        s = fat[s];
        if (s === undefined) break;
      }
    }

    // Directory
    const dirBytes = readChain(dirStart);
    const ddv = new DataView(dirBytes.buffer, dirBytes.byteOffset, dirBytes.byteLength);
    const entries = [];
    const entrySize = 128;
    for (let off = 0; off + entrySize <= dirBytes.length; off += entrySize) {
      const nameLen = ddv.getUint16(off + 64, true);
      if (nameLen <= 0) continue;
      let name = "";
      for (let i = 0; i < nameLen - 2; i += 2) {
        const cc = ddv.getUint16(off + i, true);
        if (cc === 0) break;
        name += String.fromCharCode(cc);
      }
      const type = dirBytes[off + 66];
      const startSector = ddv.getUint32(off + 116, true);
      const size = ddv.getUint32(off + 120, true);
      entries.push({ name, type, startSector, size });
    }

    // Root entry (type 5) holds the mini stream container
    const root = entries.find((e) => e.type === 5);
    let miniStreamBytes = null;
    if (root) miniStreamBytes = readChain(root.startSector);

    const readMini = (start, size) => {
      const out = [];
      let s = start;
      let g = 0;
      while (s !== 0xfffffffe && s !== 0xffffffff && g++ < 1000000) {
        const base = s * miniSize;
        for (let i = 0; i < miniSize; i++) out.push(miniStreamBytes[base + i]);
        s = miniFat[s];
        if (s === undefined) break;
      }
      return new Uint8Array(out.slice(0, size));
    };

    const target = entries.find((e) => e.name === wantName);
    if (!target) return null;
    if (target.size < miniCutoff && miniStreamBytes) {
      return readMini(target.startSector, target.size);
    }
    return readChain(target.startSector).slice(0, target.size);
  }

  // ---------------- Unicode -> LaTeX ----------------
  const UNI = {
    0x00d7: "\\times ", 0x00f7: "\\div ", 0x00b1: "\\pm ", 0x2213: "\\mp ",
    0x2260: "\\ne ", 0x2264: "\\le ", 0x2265: "\\ge ", 0x2248: "\\approx ",
    0x2261: "\\equiv ", 0x223c: "\\sim ", 0x2245: "\\cong ", 0x221e: "\\infty ",
    0x2192: "\\to ", 0x2190: "\\leftarrow ", 0x2194: "\\leftrightarrow ",
    0x21d2: "\\Rightarrow ", 0x21d0: "\\Leftarrow ", 0x21d4: "\\Leftrightarrow ",
    0x2208: "\\in ", 0x2209: "\\notin ", 0x2282: "\\subset ", 0x2286: "\\subseteq ",
    0x2283: "\\supset ", 0x2287: "\\supseteq ", 0x222a: "\\cup ", 0x2229: "\\cap ",
    0x2205: "\\varnothing ", 0x2200: "\\forall ", 0x2203: "\\exists ",
    0x2202: "\\partial ", 0x2207: "\\nabla ", 0x2211: "\\sum ", 0x220f: "\\prod ",
    0x222b: "\\int ", 0x221a: "\\sqrt ", 0x2220: "\\angle ", 0x22a5: "\\perp ",
    0x2225: "\\parallel ", 0x22c5: "\\cdot ", 0x2219: "\\cdot ", 0x00b7: "\\cdot ",
    0x2026: "\\ldots ", 0x22ef: "\\cdots ", 0x2032: "'", 0x2033: "''",
    0x00b0: "^{\\circ}", 0x212f: "e", 0x2113: "\\ell ",
    0x211d: "\\mathbb{R}", 0x2115: "\\mathbb{N}", 0x2124: "\\mathbb{Z}",
    0x211a: "\\mathbb{Q}", 0x2102: "\\mathbb{C}",
    0x2135: "\\aleph ", 0x27e8: "\\langle ", 0x27e9: "\\rangle ",
    0x230a: "\\lfloor ", 0x230b: "\\rfloor ", 0x2308: "\\lceil ", 0x2309: "\\rceil ",
    0x21a6: "\\mapsto ", 0x2218: "\\circ ", 0x2295: "\\oplus ",
    0x2297: "\\otimes ", 0x2216: "\\setminus ", 0x2223: "\\mid ",
    0x00a0: " ", 0x2212: "-", 0x2044: "/", 0x2062: "", 0x2061: "",
    0x0394: "\\Delta ", 0x03a9: "\\Omega ", 0x03a3: "\\Sigma ", 0x03a0: "\\Pi ",
    0x0393: "\\Gamma ", 0x039b: "\\Lambda ", 0x03a6: "\\Phi ", 0x03a8: "\\Psi ",
    0x0398: "\\Theta ", 0x039e: "\\Xi ", 0x03a5: "\\Upsilon ",
    0x03b1: "\\alpha ", 0x03b2: "\\beta ", 0x03b3: "\\gamma ", 0x03b4: "\\delta ",
    0x03b5: "\\varepsilon ", 0x03b6: "\\zeta ", 0x03b7: "\\eta ", 0x03b8: "\\theta ",
    0x03b9: "\\iota ", 0x03ba: "\\kappa ", 0x03bb: "\\lambda ", 0x03bc: "\\mu ",
    0x03bd: "\\nu ", 0x03be: "\\xi ", 0x03c0: "\\pi ", 0x03c1: "\\rho ",
    0x03c3: "\\sigma ", 0x03c4: "\\tau ", 0x03c5: "\\upsilon ", 0x03c6: "\\varphi ",
    0x03c7: "\\chi ", 0x03c8: "\\psi ", 0x03c9: "\\omega ", 0x03d5: "\\phi ",
    0x03f5: "\\epsilon ", 0x03d1: "\\vartheta ",
  };

  function uniToLatex(cp) {
    if (cp == null) return "";
    if (UNI[cp] !== undefined) return UNI[cp];
    if (cp >= 0xe000 && cp <= 0xf8ff) return " "; // MT Extra / private use
    if (cp < 0x80) {
      const ch = String.fromCharCode(cp);
      if ("#$%&_{}".includes(ch)) return "\\" + ch;
      return ch;
    }
    try {
      return String.fromCharCode(cp);
    } catch (e) {
      return "";
    }
  }

  const EMBELL = {
    2: ["\\dot", true], 3: ["\\ddot", true], 4: ["\\dddot", true],
    5: ["PRIME", false], 6: ["PRIME2", false], 18: ["PRIME3", false],
    8: ["\\tilde", true], 9: ["\\hat", true], 10: ["\\not", false],
    11: ["\\vec", true], 12: ["\\overleftarrow", true], 13: ["\\overleftrightarrow", true],
    16: ["\\bar", true], 17: ["\\overline", true], 19: ["\\overfrown", true],
    20: ["\\overparen", true],
  };

  // ---------------- MTEF reader ----------------
  const NUDGE = 0x08, CH_EMBELL = 0x01, CH_FUNC = 0x02, CH_ENC8 = 0x04,
    CH_ENC16 = 0x10, CH_NOMT = 0x20, LINE_NULL = 0x01, LP_RULER = 0x02,
    LINE_LSPACE = 0x04;

  function MtefReader(d) {
    this.d = d;
    this.i = 0;
  }
  MtefReader.prototype.eof = function () { return this.i >= this.d.length; };
  MtefReader.prototype.u8 = function () { return this.d[this.i++]; };
  MtefReader.prototype.u16 = function () {
    const v = this.d[this.i] | (this.d[this.i + 1] << 8); this.i += 2; return v;
  };
  MtefReader.prototype.uint = function () {
    const v = this.u8(); return v < 255 ? v : this.u16();
  };
  MtefReader.prototype.sint = function () {
    const v = this.u8(); if (v !== 255) return v - 128; return this.u16() - 32768;
  };
  MtefReader.prototype.cstr = function () {
    let s = "";
    while (!this.eof()) { const b = this.u8(); if (b === 0) break; s += String.fromCharCode(b); }
    return s;
  };

  function Mtef(data) { this.r = new MtefReader(data); }

  Mtef.prototype.parse = function () {
    const r = this.r;
    r.u8(); r.u8(); r.u8(); r.u8(); r.u8(); // header 5
    r.cstr(); // appkey
    r.u8(); // eqopt
    const objs = this.readList();
    return this.renderSeq(objs);
  };

  Mtef.prototype.skipNudge = function () {
    const r = this.r; const b = r.u8();
    if (b === 128) { r.u16(); r.u16(); } else { r.u8(); }
  };

  Mtef.prototype.readList = function () {
    const r = this.r; const out = [];
    while (!r.eof()) {
      const rec = r.u8();
      if (rec === 0) break;
      if (rec === 1) out.push(this.readLine());
      else if (rec === 2) out.push(this.readChar());
      else if (rec === 3) out.push(this.readTmpl());
      else if (rec === 4) out.push(this.readPile());
      else if (rec === 5) out.push(this.readMatrix());
      else if (rec === 6) out.push(this.readEmbell());
      else if (rec === 7) this.readRuler();
      else if (rec === 8) { r.uint(); r.u8(); }
      else if (rec === 9) this.readSize();
      else if (rec >= 10 && rec <= 14) { /* typesize */ }
      else if (rec === 15) r.uint();
      else if (rec === 16) this.readColorDef();
      else if (rec === 17) { r.uint(); r.cstr(); }
      else if (rec === 18) this.readEqnPrefs();
      else if (rec === 19) r.cstr();
      else if (rec >= 100) { const n = r.uint(); r.i += n; }
    }
    return out;
  };

  Mtef.prototype.readLine = function () {
    const r = this.r; const opt = r.u8();
    if (opt & NUDGE) this.skipNudge();
    if (opt & LINE_LSPACE) r.u16();
    if (opt & LP_RULER) { const rec = r.u8(); if (rec === 7) this.readRuler(); }
    if (opt & LINE_NULL) return { t: "line", objs: [] };
    return { t: "line", objs: this.readList() };
  };

  Mtef.prototype.readChar = function () {
    const r = this.r; const opt = r.u8();
    if (opt & NUDGE) this.skipNudge();
    const tf = r.sint();
    let cp = null;
    if (!(opt & CH_NOMT)) cp = r.u16();
    if (opt & CH_ENC8) r.u8();
    if (opt & CH_ENC16) r.u16();
    let emb = [];
    if (opt & CH_EMBELL) emb = this.readEmbellList();
    return { t: "char", cp: cp, tf: tf, func: !!(opt & CH_FUNC), emb: emb };
  };

  Mtef.prototype.readEmbellList = function () {
    const r = this.r; const out = [];
    while (!r.eof()) {
      const rec = r.u8();
      if (rec === 0) break;
      if (rec === 6) out.push(this.readEmbell());
      else if (rec === 8) { r.uint(); r.u8(); }
      else if (rec >= 10 && rec <= 14) { /* size */ }
      else break;
    }
    return out;
  };

  Mtef.prototype.readEmbell = function () {
    const r = this.r; const opt = r.u8();
    if (opt & NUDGE) this.skipNudge();
    return { t: "embell", e: r.u8() };
  };

  Mtef.prototype.readTmpl = function () {
    const r = this.r; const opt = r.u8();
    if (opt & NUDGE) this.skipNudge();
    const sel = r.u8();
    let vr = r.u8();
    if (vr & 0x80) vr = (vr & 0x7f) | (r.u8() << 8);
    r.u8(); // template options byte (present in practice)
    return { t: "tmpl", sel: sel, var: vr, objs: this.readList() };
  };

  Mtef.prototype.readPile = function () {
    const r = this.r; const opt = r.u8();
    if (opt & NUDGE) this.skipNudge();
    r.u8(); r.u8();
    if (opt & LP_RULER) { const rec = r.u8(); if (rec === 7) this.readRuler(); }
    return { t: "pile", objs: this.readList() };
  };

  Mtef.prototype.readMatrix = function () {
    const r = this.r; const opt = r.u8();
    if (opt & NUDGE) this.skipNudge();
    r.u8(); r.u8(); r.u8();
    const rows = r.u8(); const cols = r.u8();
    r.i += (2 * (rows + 1) + 7) >> 3;
    r.i += (2 * (cols + 1) + 7) >> 3;
    return { t: "matrix", rows: rows, cols: cols, objs: this.readList() };
  };

  Mtef.prototype.readRuler = function () {
    const r = this.r; const n = r.u8();
    for (let i = 0; i < n; i++) { r.u8(); r.u16(); }
  };

  Mtef.prototype.readSize = function () {
    const r = this.r; const a = r.u8();
    if (a === 101) r.u16();
    else if (a === 100) { r.u8(); r.u16(); }
    else r.u8();
  };

  Mtef.prototype.readColorDef = function () {
    const r = this.r; const opt = r.u8();
    const n = (opt & 0x01) ? 4 : 3;
    for (let i = 0; i < n; i++) r.u16();
    if (opt & 0x04) r.cstr();
  };

  Mtef.prototype.readEqnPrefs = function () {
    const r = this.r; r.u8();
    this.readDimArray(); this.readDimArray();
    const n = r.u8();
    for (let i = 0; i < n; i++) { const idx = r.uint(); if (idx !== 0) r.u8(); }
  };

  Mtef.prototype.readDimArray = function () {
    const r = this.r; const count = r.u8();
    let hi = true, terms = 0;
    while (terms < count && !r.eof()) {
      const b = r.d[r.i];
      const v = hi ? (b >> 4) : (b & 0xf);
      if (hi) hi = false; else { hi = true; r.i += 1; }
      if (v === 0xf) terms += 1;
    }
    if (!hi) r.i += 1;
  };

  // ---------------- Render ----------------
  Mtef.prototype.renderSeq = function (objs) {
    const out = [];
    for (let i = 0; i < objs.length; i++) {
      const o = objs[i];
      if (o.t === "tmpl" && (o.sel === 27 || o.sel === 28 || o.sel === 29)) {
        const prev = out.length ? out.pop() : "";
        out.push(this.renderScript(prev, o));
      } else {
        out.push(this.renderObj(o));
      }
    }
    return out.join("");
  };

  Mtef.prototype.renderObj = function (o) {
    switch (o.t) {
      case "char": return this.renderChar(o);
      case "line": return this.renderSeq(o.objs);
      case "pile": {
        const lines = o.objs.filter((l) => l.t === "line").map((l) => this.renderSeq(l.objs));
        if (lines.length > 1) return "\\begin{array}{l}" + lines.join(" \\\\ ") + "\\end{array}";
        return lines.join("");
      }
      case "matrix": return this.renderMatrix(o);
      case "tmpl": return this.renderTmpl(o);
      default: return "";
    }
  };

  Mtef.prototype.renderChar = function (o) {
    let base = o.cp == null ? "" : uniToLatex(o.cp);
    let primes = "";
    (o.emb || []).forEach((e) => {
      const spec = EMBELL[e.e];
      if (!spec) return;
      const [cmd, wraps] = spec;
      if (cmd === "PRIME") primes += "'";
      else if (cmd === "PRIME2") primes += "''";
      else if (cmd === "PRIME3") primes += "'''";
      else if (cmd === "\\not") base = "\\not" + base;
      else if (wraps) base = cmd + "{" + base.trim() + "}";
    });
    return base + primes;
  };

  Mtef.prototype.renderScript = function (base, o) {
    const slots = o.objs.filter((l) => l.t === "line").map((l) => this.renderSeq(l.objs));
    base = (base || "").trim();
    if (base === "") base = "{}";
    const b = (base.length === 1 || base.startsWith("\\")) ? base : "{" + base + "}";
    const sub = slots.length > 0 ? slots[0] : "";
    const sup = slots.length > 1 ? slots[1] : (slots.length ? slots[0] : "");
    if (o.sel === 27) return `${b}_{${sub}}`;
    if (o.sel === 28) {
      if (sup === "'" || sup === "''" || sup === "'''") return `${base}${sup}`;
      return `${b}^{${sup}}`;
    }
    if (o.sel === 29) return `${b}_{${sub}}^{${sup}}`;
    return base;
  };

  Mtef.prototype.renderMatrix = function (o) {
    const cells = o.objs.filter((l) => l.t === "line").map((l) => this.renderSeq(l.objs));
    const lines = [];
    for (let r = 0; r < o.rows; r++) lines.push(cells.slice(r * o.cols, (r + 1) * o.cols).join(" & "));
    return "\\begin{matrix}" + lines.join(" \\\\ ") + "\\end{matrix}";
  };

  Mtef.prototype.renderTmpl = function (o) {
    const sel = o.sel, vr = o.var;
    const slots = o.objs.filter((l) => l.t === "line");
    const S = (idx) => (idx < slots.length ? this.renderSeq(slots[idx].objs) : "");

    if (sel === 11) {
      const num = S(0), den = S(1);
      if (vr & 0x0002) return `{${num}}/{${den}}`;
      return `\\frac{${num}}{${den}}`;
    }
    if (sel === 10) {
      if (vr === 1) return `\\sqrt[${S(0)}]{${S(1)}}`;
      let rad = slots.length > 1 ? S(1) : S(0);
      if (!rad) rad = S(0);
      return `\\sqrt{${rad}}`;
    }
    if (sel >= 0 && sel <= 9) {
      const pairs = {
        0: ["\\langle", "\\rangle"], 1: ["(", ")"], 2: ["\\{", "\\}"],
        3: ["[", "]"], 4: ["|", "|"], 5: ["\\|", "\\|"],
        6: ["\\lfloor", "\\rfloor"], 7: ["\\lceil", "\\rceil"],
        8: ["[", "]"], 9: ["(", ")"],
      };
      const [L, R] = pairs[sel] || ["(", ")"];
      let hasL = true, hasR = true;
      if (sel <= 8) { hasL = !!(vr & 0x0001); hasR = !!(vr & 0x0002); }
      const body = o.objs.filter((x) => ["line", "pile", "matrix", "tmpl"].includes(x.t));
      let content;
      if (body.length === 1 && body[0].t === "pile") {
        const rows = body[0].objs.filter((l) => l.t === "line").map((l) => this.renderSeq(l.objs));
        if (rows.length > 1 && hasL && !hasR) {
          if (sel === 2) return "\\begin{cases}" + rows.join(" \\\\ ") + "\\end{cases}";
          return `\\left${L}\\begin{array}{l}` + rows.join(" \\\\ ") + "\\end{array}\\right.";
        }
        content = rows.length > 1 ? ("\\begin{array}{l}" + rows.join(" \\\\ ") + "\\end{array}") : (rows[0] || "");
      } else {
        content = body.map((x) => this.renderObj(x)).join("");
      }
      const lft = hasL ? L : ".", rgt = hasR ? R : ".";
      return `\\left${lft}${content}\\right${rgt}`;
    }
    if (sel === 12) return `\\underline{${S(0)}}`;
    if (sel === 13) return `\\overline{${S(0)}}`;
    if (sel === 15) {
      const integrand = S(0), upper = S(1), lower = S(2);
      let n = 1;
      if (vr & 0x0002) n = 2;
      if ((vr & 0x0003) === 3) n = 3;
      let op = { 1: "\\int", 2: "\\iint", 3: "\\iiint" }[n] || "\\int";
      if (vr & 0x0004 || vr & 0x0008 || vr & 0x000c) op = "\\oint";
      const sub = lower ? `_{${lower}}` : "", sup = upper ? `^{${upper}}` : "";
      return `${op}${sub}${sup} ${integrand}`;
    }
    if (sel >= 16 && sel <= 22) {
      const main = S(0), upper = S(1), lower = S(2);
      const ops = { 16: "\\sum", 17: "\\prod", 18: "\\coprod", 19: "\\bigcup", 20: "\\bigcap", 21: "\\int", 22: "\\sum" };
      const op = ops[sel] || "\\sum";
      const sub = lower ? `_{${lower}}` : "", sup = upper ? `^{${upper}}` : "";
      return `${op}${sub}${sup} ${main}`;
    }
    if (sel === 23) return `${S(0)}_{${S(1)}}`;
    if (sel === 24) return `\\overbrace{${S(0)}}`;
    if (sel === 25) return `\\underbrace{${S(0)}}`;
    if (sel === 31) return `\\vec{${S(0)}}`;
    if (sel === 32) return `\\tilde{${S(0)}}`;
    if (sel === 33) return `\\hat{${S(0)}}`;
    if (sel === 34) return `\\overparen{${S(0)}}`;
    if (sel === 35) return S(0);
    let out = "";
    for (let i = 0; i < slots.length; i++) out += S(i);
    return out;
  };

  function tidy(latex) {
    return latex
      .replace(/\s+/g, " ")
      .replace(/\s*([_^])\s*/g, "$1")
      .replace(/\s+'/g, "'")
      .trim();
  }

  function binToLatex(u8) {
    try {
      const stream = readCFBStream(u8, "Equation Native");
      if (!stream) return null;
      const mtef = stream.subarray(28);
      const latex = new Mtef(mtef).parse();
      return tidy(latex);
    } catch (e) {
      console.warn("MTEF parse failed:", e);
      return null;
    }
  }

  global.Mtef2Latex = { binToLatex, readCFBStream };
})(typeof window !== "undefined" ? window : globalThis);

/* global DOMParser */
/**
 * MathType MTEF v5 & OLE2 Compound File Binary (CFB v3) Encoder (browser & Node).
 * Produces genuine `oleObject*.bin` streams (ProgID: Equation.DSMT4) containing:
 *   - "\x01Ole"           ([MS-OLEDS] §2.3.3)
 *   - "\x01CompObj"       ([MS-OLEDS] §2.3.8, CLSID {0002CE02-0000-0000-C000-000000000046})
 *   - "Equation Native"   (28-byte EQNOLEFILEHDR + MTEF v5 binary payload)
 *
 * Exposes: window.ExamPDF.mtef
 */
(function (ns) {
  'use strict';

  const NOSTREAM = 0xffffffff;
  const ENDOFCHAIN = 0xfffffffe;
  const FATSECT = 0xfffffffd;
  const FREESECT = 0xffffffff;

  const SEC_SIZE = 512;
  const MINI_SIZE = 64;
  const MINI_CUTOFF = 4096;

  // CLSID {0002CE02-0000-0000-C000-000000000046} (MathType / Equation Editor)
  const MATHTYPE_CLSID = new Uint8Array([
    0x02, 0xce, 0x02, 0x00, 0x00, 0x00, 0x00, 0x00, 0xc0, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x46,
  ]);

  // MTEF v5 Record tags
  const REC_END = 0;
  const REC_LINE = 1;
  const REC_CHAR = 2;
  const REC_TMPL = 3;
  const REC_PILE = 4;
  const REC_MATRIX = 5;
  const REC_FULL = 10;
  const REC_FONT_DEF = 17;
  const REC_EQN_PREFS = 18;

  // MTEF v5 Logical style (fn*) codes (biased by +128 when written as CHAR typeface)
  const FN_TEXT = 1;
  const FN_FUNCTION = 2;
  const FN_VARIABLE = 3;
  const FN_LCGREEK = 4;
  const FN_UCGREEK = 5;
  const FN_SYMBOL = 6;
  const FN_VECTOR = 7;
  const FN_NUMBER = 8;

  // MTEF v5 Template selectors
  const TM_ANGLE = 0;
  const TM_PAREN = 1;
  const TM_BRACE = 2;
  const TM_BRACK = 3;
  const TM_BAR = 4;
  const TM_DBAR = 5;
  const TM_FLOOR = 6;
  const TM_CEIL = 7;
  const TM_ROOT = 10;
  const TM_FRACT = 11;
  const TM_UBAR = 12;
  const TM_OBAR = 13;
  const TM_INTEG = 15;
  const TM_SUM = 16;
  const TM_PROD = 17;
  const TM_COPROD = 18;
  const TM_UNION = 19;
  const TM_INTER = 20;
  const TM_LIM = 23;
  const TM_HBRACE = 24;
  const TM_SUB = 27;
  const TM_SUP = 28;
  const TM_SUBSUP = 29;
  const TM_VEC = 31;
  const TM_TILDE = 32;
  const TM_HAT = 33;
  const TM_ARC = 34;

  // Variation flags
  const TV_ROOT_SQ = 0x00;
  const TV_ROOT_NTH = 0x01;
  const TV_INT_1 = 0x01;
  const TV_INT_2 = 0x02;
  const TV_INT_3 = 0x03;
  const TV_INT_LOOP = 0x04;
  const TV_BO_LOWER = 0x10;
  const TV_BO_UPPER = 0x20;
  const TV_BO_SUM = 0x40;
  const TV_HB_TOP = 0x01;
  const TV_VE_LEFT = 0x01;
  const TV_VE_RIGHT = 0x02;

  const NARY_OPS = new Set([
    '\u222B',
    '\u222C',
    '\u222D',
    '\u222E',
    '\u222F',
    '\u2230',
    '\u2211',
    '\u220F',
    '\u2210',
    '\u22C3',
    '\u22C2',
    '\u2A01',
    '\u2A02',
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
  const OPEN_FENCES = new Set(['(', '[', '{', '|', '\u2016', '\u27E8', '\u230A', '\u2308']);
  const CLOSE_FENCES = new Set([')', ']', '}', '|', '\u2016', '\u27E9', '\u230B', '\u2309']);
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

  // Map double-struck BMP/astral back to ASCII/BMP MTCode for MTEF compatibility
  const DOUBLE_STRUCK_TO_BMP = {
    '\u2102': 0x2102,
    '\u210D': 0x210d,
    '\u2115': 0x2115,
    '\u2119': 0x2119,
    '\u211A': 0x211a,
    '\u211D': 0x211d,
    '\u2124': 0x2124,
  };

  const FALLBACK_SYMBOLS = {
    '\\alpha': '\u03B1',
    '\\beta': '\u03B2',
    '\\gamma': '\u03B3',
    '\\delta': '\u03B4',
    '\\varepsilon': '\u03B5',
    '\\epsilon': '\u03F5',
    '\\zeta': '\u03B6',
    '\\eta': '\u03B7',
    '\\theta': '\u03B8',
    '\\vartheta': '\u03D1',
    '\\iota': '\u03B9',
    '\\kappa': '\u03BA',
    '\\lambda': '\u03BB',
    '\\mu': '\u03BC',
    '\\nu': '\u03BD',
    '\\xi': '\u03BE',
    '\\pi': '\u03C0',
    '\\rho': '\u03C1',
    '\\sigma': '\u03C3',
    '\\tau': '\u03C4',
    '\\upsilon': '\u03C5',
    '\\varphi': '\u03C6',
    '\\phi': '\u03D5',
    '\\chi': '\u03C7',
    '\\psi': '\u03C8',
    '\\omega': '\u03C9',
    '\\Gamma': '\u0393',
    '\\Delta': '\u0394',
    '\\Theta': '\u0398',
    '\\Lambda': '\u039B',
    '\\Xi': '\u039E',
    '\\Pi': '\u03A0',
    '\\Sigma': '\u03A3',
    '\\Upsilon': '\u03A5',
    '\\Phi': '\u03A6',
    '\\Psi': '\u03A8',
    '\\Omega': '\u03A9',
    '\\le': '\u2264',
    '\\leq': '\u2264',
    '\\leqslant': '\u2264',
    '\\ge': '\u2265',
    '\\geq': '\u2265',
    '\\geqslant': '\u2265',
    '\\ne': '\u2260',
    '\\neq': '\u2260',
    '\\approx': '\u2248',
    '\\equiv': '\u2261',
    '\\sim': '\u223C',
    '\\simeq': '\u2243',
    '\\cong': '\u2245',
    '\\infty': '\u221E',
    '\\pm': '\u00B1',
    '\\mp': '\u2213',
    '\\times': '\u00D7',
    '\\div': '\u00F7',
    '\\cdot': '\u22C5',
    '\\circ': '\u2218',
    '\\to': '\u2192',
    '\\rightarrow': '\u2192',
    '\\leftarrow': '\u2190',
    '\\leftrightarrow': '\u2194',
    '\\Rightarrow': '\u21D2',
    '\\implies': '\u21D2',
    '\\Leftarrow': '\u21D0',
    '\\Leftrightarrow': '\u21D4',
    '\\iff': '\u21D4',
    '\\in': '\u2208',
    '\\notin': '\u2209',
    '\\subset': '\u2282',
    '\\subseteq': '\u2286',
    '\\supset': '\u2283',
    '\\supseteq': '\u2287',
    '\\setminus': '\u2216',
    '\\cup': '\u222A',
    '\\cap': '\u2229',
    '\\emptyset': '\u2205',
    '\\varnothing': '\u2205',
    '\\forall': '\u2200',
    '\\exists': '\u2203',
    '\\partial': '\u2202',
    '\\nabla': '\u2207',
    '\\angle': '\u2220',
    '\\perp': '\u22A5',
    '\\parallel': '\u2225',
    '\\ldots': '\u2026',
    '\\cdots': '\u22EF',
    '\\dots': '\u2026',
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

  // ==================== BYTE WRITER ====================

  function ByteWriter() {
    this.buf = [];
  }
  ByteWriter.prototype.u8 = function (v) {
    this.buf.push(v & 0xff);
  };
  ByteWriter.prototype.u16 = function (v) {
    this.buf.push(v & 0xff, (v >>> 8) & 0xff);
  };
  ByteWriter.prototype.u32 = function (v) {
    this.buf.push(v & 0xff, (v >>> 8) & 0xff, (v >>> 16) & 0xff, (v >>> 24) & 0xff);
  };
  ByteWriter.prototype.bytes = function (arr) {
    for (let i = 0; i < arr.length; i++) this.buf.push(arr[i] & 0xff);
  };
  ByteWriter.prototype.cstr = function (str) {
    for (let i = 0; i < str.length; i++) {
      const code = str.charCodeAt(i);
      this.buf.push(code <= 0x7f ? code : 0x3f);
    }
    this.buf.push(0);
  };
  ByteWriter.prototype.toUint8Array = function () {
    return new Uint8Array(this.buf);
  };

  function writeLenPrefixedAnsi(w, str) {
    const len = str.length + 1;
    w.u32(len);
    w.cstr(str);
  }

  function writeLenPrefixedUtf16(w, str) {
    const len = str.length + 1;
    w.u32(len);
    for (let i = 0; i < str.length; i++) {
      w.u16(str.charCodeAt(i));
    }
    w.u16(0);
  }

  // ==================== STANDARD OLE STREAMS ====================

  function buildOleStream() {
    // [MS-OLEDS] §2.3.3 — 20 bytes
    const out = new Uint8Array(20);
    out[0] = 0x01;
    out[1] = 0x00;
    out[2] = 0x00;
    out[3] = 0x02;
    return out;
  }

  function buildCompObjStream() {
    // [MS-OLEDS] §2.3.8
    const w = new ByteWriter();
    // CompObjHeader (28 bytes)
    w.u32(0xfffe0001); // Reserved1 (LE bytes: 01 00 FE FF)
    w.u32(0x00000a03); // Version
    w.u32(0xffffffff); // Reserved2
    w.bytes(MATHTYPE_CLSID); // 16-byte CLSID

    // ANSI strings
    writeLenPrefixedAnsi(w, 'MathType 6.0 Equation');
    writeLenPrefixedAnsi(w, 'MathType EF');
    writeLenPrefixedAnsi(w, 'Equation.DSMT4');

    // UnicodeMarker + Unicode strings
    w.u32(0x71b239f4);
    writeLenPrefixedUtf16(w, 'MathType 6.0 Equation');
    writeLenPrefixedUtf16(w, 'MathType EF');
    writeLenPrefixedUtf16(w, 'Equation.DSMT4');
    return w.toUint8Array();
  }

  function buildEquationNativeStream(mtefBytes) {
    const payload = mtefBytes instanceof Uint8Array ? mtefBytes : new Uint8Array(mtefBytes);
    const w = new ByteWriter();
    // EQNOLEFILEHDR (28 bytes)
    w.u16(28); // cbHdr
    w.u32(0x00020000); // version 2.0
    w.u16(0x0000); // cf
    w.u32(payload.length); // cbObject
    w.u32(0); // reserved1
    w.u32(0); // reserved2
    w.u32(0); // reserved3
    w.u32(0); // reserved4
    w.bytes(payload);
    return w.toUint8Array();
  }

  // ==================== OLE2 CFB v3 WRITER ====================

  function writeDirEntry(buf, offset, opts) {
    const name = opts.name || '';
    const dv = new DataView(buf.buffer, buf.byteOffset + offset, 128);
    if (name.length > 0) {
      for (let i = 0; i < name.length && i < 31; i++) {
        dv.setUint16(i * 2, name.charCodeAt(i), true);
      }
      dv.setUint16(64, (Math.min(name.length, 31) + 1) * 2, true);
    } else {
      dv.setUint16(64, 0, true);
    }
    buf[offset + 66] = opts.type || 0; // 5=root, 2=stream, 0=unallocated
    buf[offset + 67] = opts.color !== undefined ? opts.color : 1; // 0=red, 1=black
    dv.setUint32(68, opts.left !== undefined ? opts.left : NOSTREAM, true);
    dv.setUint32(72, opts.right !== undefined ? opts.right : NOSTREAM, true);
    dv.setUint32(76, opts.child !== undefined ? opts.child : NOSTREAM, true);
    if (opts.clsid) {
      buf.set(opts.clsid, offset + 80);
    }
    dv.setUint32(116, opts.startSector !== undefined ? opts.startSector : ENDOFCHAIN, true);
    dv.setUint32(120, opts.size || 0, true);
    dv.setUint32(124, 0, true);
  }

  /**
   * Build a valid OLE2 Compound File Binary (CFB v3) containing:
   *   - "\x01Ole"
   *   - "\x01CompObj"
   *   - "Equation Native"
   * Supports both MiniStream (< 4096 bytes) and regular 512-byte FAT sectors (>= 4096 bytes).
   */
  function buildOleCfb(streams) {
    const oleData = (streams && streams.ole) || buildOleStream();
    const compObjData = (streams && streams.compObj) || buildCompObjStream();
    const eqNativeData = (streams && streams.equationNative) || new Uint8Array(0);

    // Order in [MS-CFB] Red-Black tree (by UTF-16 length, then uppercase code unit):
    //   1: "\x01Ole" (len 4, RED)
    //   2: "\x01CompObj" (len 8, BLACK, left=1, right=3)
    //   3: "Equation Native" (len 15, RED)
    const entries = [
      { id: 1, name: '\x01Ole', data: oleData, color: 0, left: NOSTREAM, right: NOSTREAM },
      { id: 2, name: '\x01CompObj', data: compObjData, color: 1, left: 1, right: 3 },
      {
        id: 3,
        name: 'Equation Native',
        data: eqNativeData,
        color: 0,
        left: NOSTREAM,
        right: NOSTREAM,
      },
    ];

    const miniFat = [];
    const miniStreamChunks = [];
    let miniCursor = 0;

    // Assign MiniStream chains for streams < MINI_CUTOFF
    for (const e of entries) {
      if (e.data.length < MINI_CUTOFF) {
        if (e.data.length === 0) {
          e.startSector = ENDOFCHAIN;
        } else {
          const numMini = Math.ceil(e.data.length / MINI_SIZE);
          e.startSector = miniCursor;
          for (let i = 0; i < numMini; i++) {
            miniFat.push(i === numMini - 1 ? ENDOFCHAIN : miniCursor + i + 1);
          }
          const padded = new Uint8Array(numMini * MINI_SIZE);
          padded.set(e.data, 0);
          miniStreamChunks.push(padded);
          miniCursor += numMini;
        }
        e.isMini = true;
      } else {
        e.isMini = false;
      }
    }

    const miniStreamBytes = new Uint8Array(miniCursor * MINI_SIZE);
    let msOff = 0;
    for (const chunk of miniStreamChunks) {
      miniStreamBytes.set(chunk, msOff);
      msOff += chunk.length;
    }

    // Build regular 512-byte sectors (excluding header sector -1)
    const dataSectors = [];
    const fat = [];
    const allocChain = (byteData) => {
      if (!byteData || byteData.length === 0) return ENDOFCHAIN;
      const count = Math.ceil(byteData.length / SEC_SIZE);
      const start = dataSectors.length;
      for (let i = 0; i < count; i++) {
        const sec = new Uint8Array(SEC_SIZE);
        const sliceStart = i * SEC_SIZE;
        sec.set(byteData.subarray(sliceStart, Math.min(byteData.length, sliceStart + SEC_SIZE)), 0);
        dataSectors.push(sec);
        fat.push(i === count - 1 ? ENDOFCHAIN : start + i + 1);
      }
      return start;
    };

    // Sector 0: Directory (4 entries * 128 bytes = 512 bytes)
    const dirSector = new Uint8Array(SEC_SIZE);
    const dirStart = dataSectors.length;
    dataSectors.push(dirSector);
    fat.push(ENDOFCHAIN);

    // MiniFAT sectors (if needed)
    let miniFatStart = ENDOFCHAIN;
    let numMiniFat = 0;
    if (miniFat.length > 0) {
      numMiniFat = Math.ceil((miniFat.length * 4) / SEC_SIZE);
      const mfBytes = new Uint8Array(numMiniFat * SEC_SIZE);
      mfBytes.fill(0xff); // FREESECT
      const mfdv = new DataView(mfBytes.buffer);
      for (let i = 0; i < miniFat.length; i++) {
        mfdv.setUint32(i * 4, miniFat[i], true);
      }
      miniFatStart = allocChain(mfBytes);
    }

    // MiniStream sectors (attached to Root Entry)
    const rootStartSector = miniStreamBytes.length > 0 ? allocChain(miniStreamBytes) : ENDOFCHAIN;

    // Large streams (>= 4096 bytes) stored directly in regular FAT sectors
    for (const e of entries) {
      if (!e.isMini) {
        e.startSector = allocChain(e.data);
      }
    }

    // Populate directory sector
    writeDirEntry(dirSector, 0, {
      name: 'Root Entry',
      type: 5,
      color: 1,
      left: NOSTREAM,
      right: NOSTREAM,
      child: 2,
      clsid: MATHTYPE_CLSID,
      startSector: rootStartSector,
      size: miniStreamBytes.length,
    });
    for (const e of entries) {
      writeDirEntry(dirSector, e.id * 128, {
        name: e.name,
        type: 2,
        color: e.color,
        left: e.left,
        right: e.right,
        child: NOSTREAM,
        startSector: e.startSector,
        size: e.data.length,
      });
    }

    // Determine exact number of FAT sectors (each FAT sector holds 128 uint32 entries)
    let numFatSectors = 1;
    while (dataSectors.length + numFatSectors > numFatSectors * 128) {
      numFatSectors++;
    }
    const fatSectorIds = [];
    for (let i = 0; i < numFatSectors; i++) {
      const sid = dataSectors.length + i;
      fatSectorIds.push(sid);
      fat.push(FATSECT);
    }

    const totalSectors = dataSectors.length + numFatSectors;
    const output = new Uint8Array((1 + totalSectors) * SEC_SIZE);
    const hdv = new DataView(output.buffer, 0, SEC_SIZE);

    // Header (512 bytes)
    output.set([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1], 0);
    hdv.setUint16(24, 0x003e, true); // minor version
    hdv.setUint16(26, 0x0003, true); // major version 3 (512-byte sectors)
    hdv.setUint16(28, 0xfffe, true); // little-endian
    hdv.setUint16(30, 9, true); // sectorShift (512)
    hdv.setUint16(32, 6, true); // miniSectorShift (64)
    hdv.setUint32(44, numFatSectors, true);
    hdv.setUint32(48, dirStart, true);
    hdv.setUint32(56, MINI_CUTOFF, true);
    hdv.setUint32(60, miniFatStart, true);
    hdv.setUint32(64, numMiniFat, true);
    hdv.setUint32(68, ENDOFCHAIN, true); // difatStart
    hdv.setUint32(72, 0, true); // numDifat
    for (let i = 0; i < 109; i++) {
      hdv.setUint32(76 + i * 4, i < fatSectorIds.length ? fatSectorIds[i] : FREESECT, true);
    }

    // Copy data sectors
    for (let i = 0; i < dataSectors.length; i++) {
      output.set(dataSectors[i], (1 + i) * SEC_SIZE);
    }

    // Write FAT sectors (unused slots = FREESECT 0xFFFFFFFF)
    for (let fIdx = 0; fIdx < numFatSectors; fIdx++) {
      const base = (1 + fatSectorIds[fIdx]) * SEC_SIZE;
      const fdv = new DataView(output.buffer, base, SEC_SIZE);
      for (let i = 0; i < 128; i++) {
        const entryIdx = fIdx * 128 + i;
        fdv.setUint32(i * 4, entryIdx < fat.length ? fat[entryIdx] : FREESECT, true);
      }
    }

    return output;
  }

  // ==================== MTEF v5 HELPERS ====================

  function writeDimArray(w, dims) {
    // dims: array of { unit: 2(pt)|4(%), val: string }
    w.u8(dims.length);
    const nibbles = [];
    for (const d of dims) {
      nibbles.push(d.unit & 0x0f);
      const s = String(d.val);
      for (let i = 0; i < s.length; i++) {
        const ch = s[i];
        if (ch >= '0' && ch <= '9') nibbles.push(ch.charCodeAt(0) - 48);
        else if (ch === '.') nibbles.push(0x0a);
        else if (ch === '-') nibbles.push(0x0b);
      }
      nibbles.push(0x0f); // terminator
    }
    if (nibbles.length % 2 === 1) nibbles.push(0x00);
    for (let i = 0; i < nibbles.length; i += 2) {
      w.u8(((nibbles[i] & 0x0f) << 4) | (nibbles[i + 1] & 0x0f));
    }
  }

  function writeMtefPreamble(w, displayMode, opts) {
    const fontName = (opts && opts.fontName) || 'Times New Roman';
    const fontSizePt = Math.max(8, Math.min(24, Number((opts && opts.fontSizePt) || 12)));

    // 5-byte MTEF v5 header
    w.u8(5); // version 5
    w.u8(1); // platform: Windows
    w.u8(0); // product: MathType
    w.u8(6); // product version 6
    w.u8(0); // product subversion 0
    w.cstr('DSMT6'); // application key
    w.u8(displayMode ? 0 : 1); // equation options: 0=display, 1=inline

    // FONT_DEF records (1-indexed)
    w.u8(REC_FONT_DEF);
    w.u8(1);
    w.cstr(fontName); // Font 1: text/math
    w.u8(REC_FONT_DEF);
    w.u8(2);
    w.cstr('Symbol'); // Font 2: Symbol
    w.u8(REC_FONT_DEF);
    w.u8(3);
    w.cstr('MT Extra'); // Font 3: MT Extra

    // EQN_PREFS record
    w.u8(REC_EQN_PREFS);
    w.u8(0x00); // options
    writeDimArray(w, [
      { unit: 2, val: String(fontSizePt) }, // Full (pt)
      { unit: 4, val: '58' }, // Subscript (%)
      { unit: 4, val: '42' }, // Sub-subscript (%)
      { unit: 4, val: '150' }, // Symbol (%)
      { unit: 4, val: '100' }, // Sub-symbol (%)
      { unit: 4, val: '75' }, // User 1 (%)
      { unit: 4, val: '150' }, // User 2 (%)
    ]);
    w.u8(0); // spaces count = 0 (use MathType defaults)
    // styles count = 11 (fnTEXT..fnMTEXTRA)
    const styles = [
      [1, 0x00], // 1: TEXT (regular)
      [1, 0x00], // 2: FUNCTION (regular)
      [1, 0x02], // 3: VARIABLE (italic)
      [2, 0x02], // 4: LCGREEK (italic Symbol)
      [2, 0x00], // 5: UCGREEK (regular Symbol)
      [2, 0x00], // 6: SYMBOL
      [1, 0x01], // 7: VECTOR (bold)
      [1, 0x00], // 8: NUMBER
      [1, 0x00], // 9: USER1
      [1, 0x00], // 10: USER2
      [3, 0x00], // 11: MTEXTRA
    ];
    w.u8(styles.length);
    for (const [fontIdx, charStyle] of styles) {
      w.u8(fontIdx);
      w.u8(charStyle);
    }

    // FULL size record
    w.u8(REC_FULL);
  }

  function writeChar(w, cp, fn) {
    if (cp == null) return;
    w.u8(REC_CHAR);
    w.u8(0x00); // options: no nudge, no embell, includes 16-bit MTCode
    w.u8((fn + 128) & 0xff); // biased typeface
    w.u16(cp & 0xffff);
  }

  function writeNullLine(w) {
    w.u8(REC_LINE);
    w.u8(0x01); // LINE_NULL
  }

  function writeLineStart(w) {
    w.u8(REC_LINE);
    w.u8(0x00);
  }

  function writeTmplStart(w, selector, variation) {
    w.u8(REC_TMPL);
    w.u8(0x00); // options
    w.u8(selector & 0xff);
    if (variation <= 0x7f) {
      w.u8(variation & 0x7f);
    } else {
      w.u8((variation & 0x7f) | 0x80);
      w.u8((variation >>> 8) & 0xff);
    }
    w.u8(0x00); // template options byte
  }

  function classifyCharStyle(ch, contextFn) {
    if (contextFn) return contextFn;
    const cp = ch.charCodeAt(0);
    if ((cp >= 0x03b1 && cp <= 0x03c9) || cp === 0x03d1 || cp === 0x03d5 || cp === 0x03f5)
      return FN_LCGREEK;
    if (cp >= 0x0391 && cp <= 0x03a9) return FN_UCGREEK;
    if (cp >= 0x30 && cp <= 0x39) return FN_NUMBER;
    if ((cp >= 0x41 && cp <= 0x5a) || (cp >= 0x61 && cp <= 0x7a)) return FN_VARIABLE;
    if (cp >= 0x2000) return FN_SYMBOL;
    if ('+-=<>*/!()[]{}|,:;.'.includes(ch)) return FN_SYMBOL;
    return FN_TEXT;
  }

  function writeTextChars(w, str, fnOverride) {
    const chars = Array.from(String(str == null ? '' : str));
    for (const ch of chars) {
      if (
        ch === '\u2061' ||
        ch === '\u2062' ||
        ch === '\u2063' ||
        ch === '\u2064' ||
        ch === '\uFEFF'
      )
        continue;
      if (DOUBLE_STRUCK_TO_BMP[ch]) {
        writeChar(w, DOUBLE_STRUCK_TO_BMP[ch], FN_TEXT);
        continue;
      }
      // Handle surrogate pairs (e.g. mathematical double-struck letters outside BMP)
      const cp = ch.codePointAt(0);
      if (cp > 0xffff) {
        if (cp >= 0x1d538 && cp <= 0x1d551) {
          writeChar(w, 65 + (cp - 0x1d538), FN_VECTOR);
        } else if (cp >= 0x1d552 && cp <= 0x1d56b) {
          writeChar(w, 97 + (cp - 0x1d552), FN_VECTOR);
        }
        continue;
      }
      const normCp = cp === 0x00a0 ? 0x20 : cp;
      writeChar(w, normCp, classifyCharStyle(ch, fnOverride));
    }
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

  function restoreTokensInText(str, tokens) {
    if (!tokens || !tokens.length) return str;
    let out = str;
    for (let i = 0; i < tokens.length; i++) {
      if (out.includes(tokens[i].token)) {
        out = out.split(tokens[i].token).join(tokens[i].value);
      }
    }
    return out;
  }

  // ==================== MATHML DOM -> MTEF v5 ====================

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
    return String(node && node.textContent ? node.textContent : '').replace(
      /[\u2061-\u2064\uFEFF]/g,
      '',
    );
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

  function fenceSelectorAndChars(beg, end) {
    const pair = `${beg || ''}|${end || ''}`;
    if (beg === '(' || end === ')') return { sel: TM_PAREN, l: '(', r: ')' };
    if (beg === '[' || end === ']') return { sel: TM_BRACK, l: '[', r: ']' };
    if (beg === '{' || end === '}') return { sel: TM_BRACE, l: '{', r: '}' };
    if (beg === '\u2016' || end === '\u2016') return { sel: TM_DBAR, l: '\u2016', r: '\u2016' };
    if (beg === '|' || end === '|') return { sel: TM_BAR, l: '|', r: '|' };
    if (beg === '\u27E8' || end === '\u27E9') return { sel: TM_ANGLE, l: '\u27E8', r: '\u27E9' };
    if (beg === '\u230A' || end === '\u230B') return { sel: TM_FLOOR, l: '\u230A', r: '\u230B' };
    if (beg === '\u2308' || end === '\u2309') return { sel: TM_CEIL, l: '\u2308', r: '\u2309' };
    return { sel: TM_PAREN, l: pair ? beg || '(' : '(', r: end || ')' };
  }

  function emitFenceTmpl(w, beg, end, bodyFn) {
    const hasL = !!(beg && beg.trim());
    const hasR = !!(end && end.trim());
    const info = fenceSelectorAndChars(beg, end);
    const vr = (hasL ? 0x01 : 0) | (hasR ? 0x02 : 0);
    writeTmplStart(w, info.sel, vr);
    bodyFn();
    if (hasL) writeChar(w, info.l.charCodeAt(0), FN_SYMBOL);
    if (hasR) writeChar(w, info.r.charCodeAt(0), FN_SYMBOL);
    w.u8(REC_END);
  }

  function emitBigOp(w, opChr, subNode, supNode, operandNodes, isSumStyle, tokens) {
    let sel;
    let vr = 0;
    if (opChr === '\u222B') {
      sel = TM_INTEG;
      vr = TV_INT_1;
    } else if (opChr === '\u222C') {
      sel = TM_INTEG;
      vr = TV_INT_2;
    } else if (opChr === '\u222D') {
      sel = TM_INTEG;
      vr = TV_INT_3;
    } else if (opChr === '\u222E' || opChr === '\u222F' || opChr === '\u2230') {
      sel = TM_INTEG;
      vr = TV_INT_1 | TV_INT_LOOP;
    } else if (opChr === '\u220F') {
      sel = TM_PROD;
    } else if (opChr === '\u2210') {
      sel = TM_COPROD;
    } else if (opChr === '\u22C3') {
      sel = TM_UNION;
    } else if (opChr === '\u22C2') {
      sel = TM_INTER;
    } else {
      sel = TM_SUM;
    }

    if (subNode) vr |= TV_BO_LOWER;
    if (supNode) vr |= TV_BO_UPPER;
    if (isSumStyle && sel !== TM_INTEG) vr |= TV_BO_SUM;

    writeTmplStart(w, sel, vr);
    // Slot 0: integrand / summand (main slot)
    if (operandNodes && operandNodes.length) {
      writeLineStart(w);
      emitSequence(w, operandNodes, tokens);
      w.u8(REC_END);
    } else {
      writeNullLine(w);
    }
    // Slot 1: upper limit
    if (supNode) {
      writeLineStart(w);
      emitMathmlNode(w, supNode, tokens);
      w.u8(REC_END);
    } else {
      writeNullLine(w);
    }
    // Slot 2: lower limit
    if (subNode) {
      writeLineStart(w);
      emitMathmlNode(w, subNode, tokens);
      w.u8(REC_END);
    } else {
      writeNullLine(w);
    }
    // Subobject 3: operator glyph
    writeChar(w, opChr.charCodeAt(0), FN_SYMBOL);
    w.u8(REC_END);
  }

  function emitMtable(w, tableNode, tokens) {
    const rows = getElChildren(tableNode).filter(
      (c) => tagOf(c) === 'mtr' || tagOf(c) === 'mlabeledtr',
    );
    if (!rows.length) return;
    let maxCols = 1;
    const parsedRows = rows.map((tr) => {
      const cells = getElChildren(tr).filter((c) => tagOf(c) === 'mtd');
      if (cells.length > maxCols) maxCols = cells.length;
      return cells;
    });

    // Single-column tables (e.g. \begin{cases} equations) -> PILE
    if (maxCols === 1) {
      const alignAttr = (tableNode.getAttribute && tableNode.getAttribute('columnalign')) || 'left';
      const halign = alignAttr.startsWith('left') ? 1 : alignAttr.startsWith('right') ? 3 : 2;
      w.u8(REC_PILE);
      w.u8(0x00);
      w.u8(halign);
      w.u8(0x01); // valign: center
      for (const cells of parsedRows) {
        if (cells.length && getElChildren(cells[0]).length) {
          writeLineStart(w);
          emitSequence(w, getElChildren(cells[0]), tokens);
          w.u8(REC_END);
        } else {
          writeNullLine(w);
        }
      }
      w.u8(REC_END);
      return;
    }

    // Multi-column -> MATRIX
    w.u8(REC_MATRIX);
    w.u8(0x00); // options
    w.u8(0x01); // valign: center
    w.u8(0x02); // h_just: center
    w.u8(0x01); // v_just: baseline/center
    w.u8(parsedRows.length);
    w.u8(maxCols);
    // Partition lines (2 bits per partition, zeroed)
    const rowPartBytes = (2 * (parsedRows.length + 1) + 7) >> 3;
    const colPartBytes = (2 * (maxCols + 1) + 7) >> 3;
    for (let i = 0; i < rowPartBytes + colPartBytes; i++) w.u8(0);
    for (const cells of parsedRows) {
      for (let c = 0; c < maxCols; c++) {
        if (c < cells.length && getElChildren(cells[c]).length) {
          writeLineStart(w);
          emitSequence(w, getElChildren(cells[c]), tokens);
          w.u8(REC_END);
        } else {
          writeNullLine(w);
        }
      }
    }
    w.u8(REC_END);
  }

  function emitMathmlNode(w, node, tokens) {
    if (!node) return;
    if (node.nodeType === 3) {
      const txt = restoreTokensInText(node.nodeValue || '', tokens);
      if (txt.trim()) writeTextChars(w, txt, FN_TEXT);
      return;
    }
    if (node.nodeType !== 1) return;

    const tag = tagOf(node);
    const ch = getElChildren(node);

    switch (tag) {
      case 'math':
      case 'semantics': {
        const first = ch.find((c) => tagOf(c) !== 'annotation' && tagOf(c) !== 'annotation-xml');
        if (first) emitMathmlNode(w, first, tokens);
        break;
      }
      case 'annotation':
      case 'annotation-xml':
        break;

      case 'mstyle':
      case 'mpadded':
      case 'mphantom':
      case 'merror':
      case 'menclose':
        emitSequence(w, ch, tokens);
        break;

      case 'mi': {
        const txt = restoreTokensInText(textOf(node), tokens);
        if (!txt) break;
        const mv = (node.getAttribute && node.getAttribute('mathvariant')) || '';
        if (mv === 'double-struck') {
          const ds = DOUBLE_STRUCK_MAP[txt] || txt;
          writeTextChars(w, ds, FN_TEXT);
        } else if (mv === 'bold' || mv === 'bold-italic') {
          writeTextChars(w, txt, FN_VECTOR);
        } else if (mv === 'normal' || Array.from(txt).length > 1) {
          writeTextChars(w, txt, FN_FUNCTION);
        } else {
          writeTextChars(w, txt, null);
        }
        break;
      }

      case 'mn': {
        const txt = textOf(node);
        if (txt) writeTextChars(w, txt, FN_NUMBER);
        break;
      }

      case 'mo': {
        const txt = textOf(node);
        if (!txt) break;
        writeTextChars(w, txt === '\u2019' ? "'" : txt, FN_SYMBOL);
        break;
      }

      case 'mtext': {
        const txt = restoreTokensInText(textOf(node).replace(/\u00A0/g, ' '), tokens);
        if (txt) writeTextChars(w, txt, FN_TEXT);
        break;
      }

      case 'mspace':
        writeChar(w, 0x20, FN_TEXT);
        break;

      case 'mfrac': {
        if (ch.length < 2) {
          emitSequence(w, ch, tokens);
          break;
        }
        const lt = (node.getAttribute && node.getAttribute('linethickness')) || '';
        if (lt === '0' || lt === '0px' || lt === '0em' || lt === '0pt') {
          // \binom without bar -> PILE
          w.u8(REC_PILE);
          w.u8(0x00);
          w.u8(2);
          w.u8(1);
          writeLineStart(w);
          emitMathmlNode(w, ch[0], tokens);
          w.u8(REC_END);
          writeLineStart(w);
          emitMathmlNode(w, ch[1], tokens);
          w.u8(REC_END);
          w.u8(REC_END);
          break;
        }
        writeTmplStart(w, TM_FRACT, 0x00);
        writeLineStart(w);
        emitMathmlNode(w, ch[0], tokens);
        w.u8(REC_END);
        writeLineStart(w);
        emitMathmlNode(w, ch[1], tokens);
        w.u8(REC_END);
        w.u8(REC_END);
        break;
      }

      case 'msqrt': {
        writeTmplStart(w, TM_ROOT, TV_ROOT_SQ);
        // Official MTEF v5 RootBoxClass order: Slot 0 = radicand (main), Slot 1 = nth-root (null)
        writeLineStart(w);
        emitSequence(w, ch, tokens);
        w.u8(REC_END);
        writeNullLine(w);
        w.u8(REC_END);
        break;
      }

      case 'mroot': {
        if (ch.length < 2) {
          emitSequence(w, ch, tokens);
          break;
        }
        writeTmplStart(w, TM_ROOT, TV_ROOT_NTH);
        // Official MTEF v5 RootBoxClass order: Slot 0 = radicand (ch[0]), Slot 1 = index (ch[1])
        writeLineStart(w);
        emitMathmlNode(w, ch[0], tokens);
        w.u8(REC_END);
        writeLineStart(w);
        emitMathmlNode(w, ch[1], tokens);
        w.u8(REC_END);
        w.u8(REC_END);
        break;
      }

      case 'msub': {
        if (ch.length < 2) {
          emitSequence(w, ch, tokens);
          break;
        }
        const nary = isNaryBase(ch[0]);
        if (nary) {
          emitBigOp(w, nary, ch[1], null, null, false, tokens);
          break;
        }
        if (isLimitFuncBase(ch[0])) {
          writeTmplStart(w, TM_LIM, 0x00);
          writeLineStart(w);
          emitMathmlNode(w, ch[0], tokens);
          w.u8(REC_END);
          writeLineStart(w);
          emitMathmlNode(w, ch[1], tokens);
          w.u8(REC_END);
          writeNullLine(w);
          w.u8(REC_END);
          break;
        }
        emitMathmlNode(w, ch[0], tokens);
        writeTmplStart(w, TM_SUB, 0x00);
        writeLineStart(w);
        emitMathmlNode(w, ch[1], tokens);
        w.u8(REC_END);
        writeNullLine(w);
        w.u8(REC_END);
        break;
      }

      case 'msup': {
        if (ch.length < 2) {
          emitSequence(w, ch, tokens);
          break;
        }
        const nary = isNaryBase(ch[0]);
        if (nary) {
          emitBigOp(w, nary, null, ch[1], null, false, tokens);
          break;
        }
        emitMathmlNode(w, ch[0], tokens);
        writeTmplStart(w, TM_SUP, 0x00);
        writeNullLine(w);
        writeLineStart(w);
        emitMathmlNode(w, ch[1], tokens);
        w.u8(REC_END);
        w.u8(REC_END);
        break;
      }

      case 'msubsup': {
        if (ch.length < 3) {
          emitSequence(w, ch, tokens);
          break;
        }
        const nary = isNaryBase(ch[0]);
        if (nary) {
          emitBigOp(w, nary, ch[1], ch[2], null, false, tokens);
          break;
        }
        emitMathmlNode(w, ch[0], tokens);
        writeTmplStart(w, TM_SUBSUP, 0x00);
        writeLineStart(w);
        emitMathmlNode(w, ch[1], tokens);
        w.u8(REC_END);
        writeLineStart(w);
        emitMathmlNode(w, ch[2], tokens);
        w.u8(REC_END);
        w.u8(REC_END);
        break;
      }

      case 'mover': {
        if (ch.length < 2) {
          emitSequence(w, ch, tokens);
          break;
        }
        const top = textOf(ch[1]).trim();
        if (['\u203E', '\u00AF', '\u2015', '\u0304', '\u0305', '_'].includes(top)) {
          writeTmplStart(w, TM_OBAR, 0x00);
        } else if (['\u20D7', '\u2192', '\u27F6', '\u21C0'].includes(top)) {
          writeTmplStart(w, TM_VEC, TV_VE_RIGHT);
        } else if (top === '\u2190') {
          writeTmplStart(w, TM_VEC, TV_VE_LEFT);
        } else if (top === '\u2194') {
          writeTmplStart(w, TM_VEC, TV_VE_LEFT | TV_VE_RIGHT);
        } else if (['^', '\u02C6', '\u0302'].includes(top)) {
          writeTmplStart(w, TM_HAT, 0x00);
        } else if (['~', '\u02DC', '\u0303'].includes(top)) {
          writeTmplStart(w, TM_TILDE, 0x00);
        } else if (['\u23DC', '\u2322', '\u23E0'].includes(top)) {
          writeTmplStart(w, TM_ARC, 0x00);
        } else if (['\u23DE', '\uFE37'].includes(top)) {
          writeTmplStart(w, TM_HBRACE, TV_HB_TOP);
        } else {
          writeTmplStart(w, TM_LIM, 0x00);
          writeLineStart(w);
          emitMathmlNode(w, ch[0], tokens);
          w.u8(REC_END);
          writeNullLine(w);
          writeLineStart(w);
          emitMathmlNode(w, ch[1], tokens);
          w.u8(REC_END);
          w.u8(REC_END);
          break;
        }
        writeLineStart(w);
        emitMathmlNode(w, ch[0], tokens);
        w.u8(REC_END);
        w.u8(REC_END);
        break;
      }

      case 'munder': {
        if (ch.length < 2) {
          emitSequence(w, ch, tokens);
          break;
        }
        const nary = isNaryBase(ch[0]);
        if (nary) {
          emitBigOp(w, nary, ch[1], null, null, true, tokens);
          break;
        }
        const bot = textOf(ch[1]).trim();
        if (['_', '\u2015', '\u203E', '\u00AF', '\u0332'].includes(bot)) {
          writeTmplStart(w, TM_UBAR, 0x00);
          writeLineStart(w);
          emitMathmlNode(w, ch[0], tokens);
          w.u8(REC_END);
          w.u8(REC_END);
        } else if (['\u23DF', '\uFE38'].includes(bot)) {
          writeTmplStart(w, TM_HBRACE, 0x00);
          writeLineStart(w);
          emitMathmlNode(w, ch[0], tokens);
          w.u8(REC_END);
          w.u8(REC_END);
        } else {
          writeTmplStart(w, TM_LIM, 0x00);
          writeLineStart(w);
          emitMathmlNode(w, ch[0], tokens);
          w.u8(REC_END);
          writeLineStart(w);
          emitMathmlNode(w, ch[1], tokens);
          w.u8(REC_END);
          writeNullLine(w);
          w.u8(REC_END);
        }
        break;
      }

      case 'munderover': {
        if (ch.length < 3) {
          emitSequence(w, ch, tokens);
          break;
        }
        const nary = isNaryBase(ch[0]);
        if (nary) {
          emitBigOp(w, nary, ch[1], ch[2], null, true, tokens);
          break;
        }
        writeTmplStart(w, TM_LIM, 0x00);
        writeLineStart(w);
        emitMathmlNode(w, ch[0], tokens);
        w.u8(REC_END);
        writeLineStart(w);
        emitMathmlNode(w, ch[1], tokens);
        w.u8(REC_END);
        writeLineStart(w);
        emitMathmlNode(w, ch[2], tokens);
        w.u8(REC_END);
        w.u8(REC_END);
        break;
      }

      case 'mrow':
        emitMrow(w, ch, tokens);
        break;

      case 'mtable':
        emitMtable(w, node, tokens);
        break;

      default:
        emitSequence(w, ch, tokens);
        break;
    }
  }

  function emitMrow(w, children, tokens) {
    if (!children.length) return;
    // Opening fence + mtable (\begin{cases})
    if (
      children.length === 2 &&
      isFenceMo(children[0], 'open') &&
      unwrapSingleMtable(children[1])
    ) {
      const beg = textOf(children[0]).trim();
      emitFenceTmpl(w, beg, '', () => emitMtable(w, unwrapSingleMtable(children[1]), tokens));
      return;
    }
    // mtable + closing fence
    if (
      children.length === 2 &&
      unwrapSingleMtable(children[0]) &&
      isFenceMo(children[1], 'close')
    ) {
      const end = textOf(children[1]).trim();
      emitFenceTmpl(w, '', end, () => emitMtable(w, unwrapSingleMtable(children[0]), tokens));
      return;
    }
    // Matching outer fences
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
        emitFenceTmpl(w, beg, end, () => {
          writeLineStart(w);
          emitSequence(w, children.slice(1, -1), tokens);
          w.u8(REC_END);
        });
        return;
      }
    }
    emitSequence(w, children, tokens);
  }

  function emitSequence(w, children, tokens) {
    let i = 0;
    while (i < children.length) {
      const cur = children[i];
      const tag = tagOf(cur);
      const curCh = getElChildren(cur);

      // N-ary operator + optional operand siblings
      const isNaryNode =
        (tag === 'mo' && NARY_OPS.has(textOf(cur).trim())) ||
        ((tag === 'msub' ||
          tag === 'msup' ||
          tag === 'msubsup' ||
          tag === 'munder' ||
          tag === 'munderover') &&
          curCh.length >= 1 &&
          isNaryBase(curCh[0]));

      if (isNaryNode) {
        let opChr;
        let subNode = null;
        let supNode = null;
        let isSumStyle = false;
        if (tag === 'mo') {
          opChr = textOf(cur).trim();
        } else {
          opChr = isNaryBase(curCh[0]) || '\u222B';
          if (tag === 'msub' && curCh.length >= 2) subNode = curCh[1];
          if (tag === 'msup' && curCh.length >= 2) supNode = curCh[1];
          if (tag === 'msubsup' && curCh.length >= 3) {
            subNode = curCh[1];
            supNode = curCh[2];
          }
          if (tag === 'munder' && curCh.length >= 2) {
            subNode = curCh[1];
            isSumStyle = true;
          }
          if (tag === 'munderover' && curCh.length >= 3) {
            subNode = curCh[1];
            supNode = curCh[2];
            isSumStyle = true;
          }
        }
        const operandNodes = [];
        let j = i + 1;
        while (j < children.length) {
          const nxt = children[j];
          const nt = tagOf(nxt);
          if (nt === 'mo' && NARY_STOP_OPS.has(textOf(nxt).trim())) break;
          if (nt === 'mo' && NARY_OPS.has(textOf(nxt).trim())) break;
          if (
            (nt === 'msub' ||
              nt === 'msup' ||
              nt === 'msubsup' ||
              nt === 'munder' ||
              nt === 'munderover') &&
            isNaryBase(getElChildren(nxt)[0])
          )
            break;
          operandNodes.push(nxt);
          j++;
        }
        emitBigOp(w, opChr, subNode, supNode, operandNodes, isSumStyle, tokens);
        i = j;
        continue;
      }

      // Matched fences inside a flat sequence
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
          emitFenceTmpl(w, beg, end, () => {
            writeLineStart(w);
            emitSequence(w, children.slice(i + 1, matchIdx), tokens);
            w.u8(REC_END);
          });
          i = matchIdx + 1;
          continue;
        }
      }

      emitMathmlNode(w, cur, tokens);
      i++;
    }
  }

  // ==================== OFFLINE FALLBACK LATEX -> MTEF ====================

  function emitFallbackLatex(w, latex) {
    const s = String(latex || '').trim();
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

    const maybeEmitScripts = () => {
      let sub = null;
      let sup = null;
      while (i < s.length) {
        while (i < s.length && s[i] === ' ') i++;
        if (s[i] === '_' && sub === null) {
          i++;
          sub = readGroup();
        } else if (s[i] === '^' && sup === null) {
          i++;
          sup = readGroup();
        } else break;
      }
      if (sub !== null && sup !== null) {
        writeTmplStart(w, TM_SUBSUP, 0x00);
        writeLineStart(w);
        emitFallbackLatex(w, sub);
        w.u8(REC_END);
        writeLineStart(w);
        emitFallbackLatex(w, sup);
        w.u8(REC_END);
        w.u8(REC_END);
      } else if (sub !== null) {
        writeTmplStart(w, TM_SUB, 0x00);
        writeLineStart(w);
        emitFallbackLatex(w, sub);
        w.u8(REC_END);
        writeNullLine(w);
        w.u8(REC_END);
      } else if (sup !== null) {
        writeTmplStart(w, TM_SUP, 0x00);
        writeNullLine(w);
        writeLineStart(w);
        emitFallbackLatex(w, sup);
        w.u8(REC_END);
        w.u8(REC_END);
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
            writeTmplStart(w, TM_FRACT, 0x00);
            writeLineStart(w);
            emitFallbackLatex(w, num);
            w.u8(REC_END);
            writeLineStart(w);
            emitFallbackLatex(w, den);
            w.u8(REC_END);
            w.u8(REC_END);
            maybeEmitScripts();
            continue;
          }
          if (cmd === '\\sqrt') {
            while (i < s.length && s[i] === ' ') i++;
            let deg = '';
            if (s[i] === '[') {
              const eb = s.indexOf(']', i);
              if (eb !== -1) {
                deg = s.slice(i + 1, eb);
                i = eb + 1;
              }
            }
            const rad = readGroup();
            if (deg) {
              writeTmplStart(w, TM_ROOT, TV_ROOT_NTH);
              writeLineStart(w);
              emitFallbackLatex(w, rad);
              w.u8(REC_END);
              writeLineStart(w);
              emitFallbackLatex(w, deg);
              w.u8(REC_END);
              w.u8(REC_END);
            } else {
              writeTmplStart(w, TM_ROOT, TV_ROOT_SQ);
              writeLineStart(w);
              emitFallbackLatex(w, rad);
              w.u8(REC_END);
              writeNullLine(w);
              w.u8(REC_END);
            }
            maybeEmitScripts();
            continue;
          }
          if (
            cmd === '\\text' ||
            cmd === '\\textbf' ||
            cmd === '\\textit' ||
            cmd === '\\textrm' ||
            cmd === '\\mbox'
          ) {
            writeTextChars(w, readGroup(), FN_TEXT);
            continue;
          }
          if (cmd === '\\mathbb') {
            writeTextChars(w, readGroup(), FN_VECTOR);
            continue;
          }
          if (cmd === '\\vec' || cmd === '\\overrightarrow') {
            writeTmplStart(w, TM_VEC, TV_VE_RIGHT);
            writeLineStart(w);
            emitFallbackLatex(w, readGroup());
            w.u8(REC_END);
            w.u8(REC_END);
            continue;
          }
          if (cmd === '\\widehat' || cmd === '\\hat') {
            writeTmplStart(w, TM_HAT, 0x00);
            writeLineStart(w);
            emitFallbackLatex(w, readGroup());
            w.u8(REC_END);
            w.u8(REC_END);
            continue;
          }
          if (cmd === '\\overline' || cmd === '\\bar') {
            writeTmplStart(w, TM_OBAR, 0x00);
            writeLineStart(w);
            emitFallbackLatex(w, readGroup());
            w.u8(REC_END);
            w.u8(REC_END);
            continue;
          }
          if (Object.prototype.hasOwnProperty.call(FALLBACK_SYMBOLS, cmd)) {
            const sym = FALLBACK_SYMBOLS[cmd];
            if (sym) writeTextChars(w, sym, null);
            maybeEmitScripts();
            continue;
          }
          writeTextChars(w, cmd.slice(1), FN_FUNCTION);
          maybeEmitScripts();
          continue;
        }
      }
      if (ch === '{') {
        emitFallbackLatex(w, readGroup());
        maybeEmitScripts();
        continue;
      }
      if (ch === '_' || ch === '^') {
        maybeEmitScripts();
        continue;
      }
      i++;
      writeTextChars(w, ch, null);
      maybeEmitScripts();
    }
  }

  // ==================== PUBLIC API ====================

  function latexToMtefBytes(latex, displayMode, opts) {
    const raw = String(latex == null ? '' : latex).trim();
    const w = new ByteWriter();
    writeMtefPreamble(w, !!displayMode, opts);
    writeLineStart(w);

    const katexObj = (opts && opts.katex) || (typeof window !== 'undefined' ? window.katex : null);
    const DOMParserCtor =
      (opts && opts.DOMParser) ||
      (typeof window !== 'undefined' ? window.DOMParser : null) ||
      (typeof DOMParser !== 'undefined' ? DOMParser : null);
    let converted = false;

    if (raw && katexObj && typeof katexObj.renderToString === 'function' && DOMParserCtor) {
      try {
        const protectedData = protectNonAsciiMathText(raw);
        const mathmlHtml = katexObj.renderToString(protectedData.latex, {
          output: 'mathml',
          displayMode: !!displayMode,
          throwOnError: false,
          strict: false,
        });
        const doc = new DOMParserCtor().parseFromString(mathmlHtml, 'text/html');
        const mathEl = doc.querySelector('math');
        if (mathEl) {
          emitMathmlNode(w, mathEl, protectedData.tokens);
          converted = true;
        }
      } catch {
        converted = false;
      }
    }

    if (!converted && raw) {
      emitFallbackLatex(w, raw);
    }

    w.u8(REC_END); // end root LINE
    w.u8(REC_END); // end MTEF stream
    return w.toUint8Array();
  }

  function latexToOleBin(latex, displayMode, opts) {
    const mtefBytes = latexToMtefBytes(latex, displayMode, opts);
    return buildOleCfb({
      ole: buildOleStream(),
      compObj: buildCompObjStream(),
      equationNative: buildEquationNativeStream(mtefBytes),
    });
  }

  ns.mtef = {
    buildOleCfb,
    buildOleStream,
    buildCompObjStream,
    buildEquationNativeStream,
    latexToMtefBytes,
    latexToOleBin,
  };
})((window.ExamPDF = window.ExamPDF || {}));

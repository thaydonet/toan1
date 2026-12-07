/**
 * OMML (Office Math Markup Language) → LaTeX converter (browser).
 * Covers common high-school / THPT math: fractions, roots, scripts,
 * accents, n-ary, matrices, delimiters, functions, unicode operators.
 *
 * MathType classic OLE objects are NOT full equations in OOXML —
 * those need "Convert Equations" in Word first, or export via MathType.
 */
(function (global) {
  "use strict";

  const NS = {
    w: "http://schemas.openxmlformats.org/wordprocessingml/2006/main",
    m: "http://schemas.openxmlformats.org/officeDocument/2006/math",
    r: "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
  };

  const GREEK = {
    α: "\\alpha",
    β: "\\beta",
    γ: "\\gamma",
    δ: "\\delta",
    ε: "\\varepsilon",
    ϵ: "\\epsilon",
    ζ: "\\zeta",
    η: "\\eta",
    θ: "\\theta",
    ϑ: "\\vartheta",
    ι: "\\iota",
    κ: "\\kappa",
    λ: "\\lambda",
    μ: "\\mu",
    ν: "\\nu",
    ξ: "\\xi",
    π: "\\pi",
    ρ: "\\rho",
    σ: "\\sigma",
    ς: "\\varsigma",
    τ: "\\tau",
    υ: "\\upsilon",
    φ: "\\varphi",
    ϕ: "\\phi",
    χ: "\\chi",
    ψ: "\\psi",
    ω: "\\omega",
    Α: "A",
    Β: "B",
    Γ: "\\Gamma",
    Δ: "\\Delta",
    Ε: "E",
    Ζ: "Z",
    Η: "H",
    Θ: "\\Theta",
    Ι: "I",
    Κ: "K",
    Λ: "\\Lambda",
    Μ: "M",
    Ν: "N",
    Ξ: "\\Xi",
    Π: "\\Pi",
    Ρ: "P",
    Σ: "\\Sigma",
    Τ: "T",
    Υ: "\\Upsilon",
    Φ: "\\Phi",
    Χ: "X",
    Ψ: "\\Psi",
    Ω: "\\Omega",
  };

  const OPS = {
    "≤": "\\le ",
    "≥": "\\ge ",
    "≠": "\\ne ",
    "≈": "\\approx ",
    "≡": "\\equiv ",
    "∼": "\\sim ",
    "≃": "\\simeq ",
    "≅": "\\cong ",
    "∞": "\\infty ",
    "±": "\\pm ",
    "∓": "\\mp ",
    "×": "\\times ",
    "÷": "\\div ",
    "·": "\\cdot ",
    "•": "\\cdot ",
    "∗": "\\ast ",
    "∘": "\\circ ",
    "⋅": "\\cdot ",
    "→": "\\to ",
    "←": "\\leftarrow ",
    "↔": "\\leftrightarrow ",
    "⇒": "\\Rightarrow ",
    "⇔": "\\Leftrightarrow ",
    "∈": "\\in ",
    "∉": "\\notin ",
    "⊂": "\\subset ",
    "⊆": "\\subseteq ",
    "⊃": "\\supset ",
    "⊇": "\\supseteq ",
    "∖": "\\setminus ",
    "∪": "\\cup ",
    "∩": "\\cap ",
    "∅": "\\emptyset ",
    "∀": "\\forall ",
    "∃": "\\exists ",
    "∂": "\\partial ",
    "∇": "\\nabla ",
    "√": "\\sqrt{}",
    "∫": "\\int ",
    "∑": "\\sum ",
    "∏": "\\prod ",
    "∠": "\\angle ",
    "⊥": "\\perp ",
    "∥": "\\parallel ",
    "°": "^{\\circ}",
    "′": "'",
    "″": "''",
    "…": "\\ldots ",
    "⋯": "\\cdots ",
    "ℝ": "\\mathbb{R}",
    "ℕ": "\\mathbb{N}",
    "ℤ": "\\mathbb{Z}",
    "ℚ": "\\mathbb{Q}",
    "ℂ": "\\mathbb{C}",
    "ℓ": "\\ell ",
    "ℏ": "\\hbar ",
    "〈": "\\langle ",
    "〉": "\\rangle ",
    "⌊": "\\lfloor ",
    "⌋": "\\rfloor ",
    "⌈": "\\lceil ",
    "⌉": "\\rceil ",
    "∣": "\\mid ",
    "∥": "\\parallel ",
  };

  const ACCENT_CMD = {
    "\u0302": "\\hat", // hat
    "\u0303": "\\tilde",
    "\u0304": "\\bar",
    "\u0307": "\\dot",
    "\u0308": "\\ddot",
    "\u20D7": "\\vec",
    "\u0305": "\\overline",
    "ˆ": "\\hat",
    "˜": "\\tilde",
    "¯": "\\bar",
    "˙": "\\dot",
    "¨": "\\ddot",
    "→": "\\vec",
    "^": "\\hat",
    "~": "\\tilde",
    "‾": "\\bar",
  };

  const DELIM = {
    "(": "(",
    ")": ")",
    "[": "[",
    "]": "]",
    "{": "\\{",
    "}": "\\}",
    "|": "|",
    "‖": "\\|",
    "〈": "\\langle",
    "〉": "\\rangle",
    "〈": "\\langle",
    "〉": "\\rangle",
    "⌊": "\\lfloor",
    "⌋": "\\rfloor",
    "⌈": "\\lceil",
    "⌉": "\\rceil",
    "⟦": "\\llbracket",
    "⟧": "\\rrbracket",
  };

  // Sentinel markers used to flag underlined text (correct answer indicator)
  // in the extracted plain text. Control chars — never appear in real docx text.
  const UL_START = "\u0001";
  const UL_END = "\u0002";

  function local(name) {
    if (!name) return "";
    const i = name.indexOf(":");
    return i >= 0 ? name.slice(i + 1) : name;
  }

  function children(el, tag) {
    if (!el) return [];
    return Array.from(el.childNodes).filter(
      (n) => n.nodeType === 1 && local(n.nodeName) === tag
    );
  }

  function first(el, tag) {
    return children(el, tag)[0] || null;
  }

  function attr(el, name) {
    if (!el) return "";
    if (el.getAttribute) {
      return (
        el.getAttribute(name) ||
        el.getAttribute("m:" + name) ||
        el.getAttributeNS?.(NS.m, name) ||
        ""
      );
    }
    return "";
  }

  function textOf(el) {
    if (!el) return "";
    return (el.textContent || "").replace(/\u00a0/g, " ");
  }

  function escapeLatexText(s) {
    return String(s)
      .replace(/\\/g, "\\textbackslash{}")
      .replace(/([{}$&#%_])/g, "\\$1");
  }

  function mapChar(ch) {
    if (GREEK[ch]) return GREEK[ch] + " ";
    if (OPS[ch]) return OPS[ch];
    if (ch === "&") return "\\&";
    if (ch === "%") return "\\%";
    if (ch === "#") return "\\#";
    if (ch === "_") return "\\_";
    if (ch === "{") return "\\{";
    if (ch === "}") return "\\}";
    if (ch === "$") return "\\$";
    return ch;
  }

  function mapRunText(s, sty) {
    let out = "";
    for (const ch of s) {
      out += mapChar(ch);
    }
    out = out.replace(/\s+/g, " ");
    if (sty === "p" || sty === "bi") {
      // plain text style in math
      if (/^[A-Za-z0-9.,;:!?'\s\-]+$/.test(s) && s.trim()) {
        return `\\text{${s.replace(/[{}]/g, "")}}`;
      }
    }
    if (sty === "b") {
      // bold
      const t = out.trim();
      if (/^[A-Za-z]$/.test(t)) return `\\mathbf{${t}}`;
    }
    return out;
  }

  function brace(s) {
    s = (s || "").trim();
    if (!s) return "{}";
    // already braced group or simple token
    if (/^\\[a-zA-Z]+(\{.*\})?$/.test(s) && (s.match(/\{/g) || []).length === (s.match(/\}/g) || []).length) {
      // still brace multi-char for scripts
    }
    if (/^[A-Za-z0-9]$/.test(s)) return s;
    if (/^\\[a-zA-Z]+$/.test(s.trim())) return s.trim() + " ";
    return `{${s}}`;
  }

  function convertElement(el) {
    if (!el || el.nodeType !== 1) return "";
    const tag = local(el.nodeName);

    switch (tag) {
      case "oMath":
      case "oMathPara":
      case "e":
      case "den":
      case "num":
      case "sub":
      case "sup":
      case "fName":
      case "deg":
      case "lim":
      case "arg":
        return convertChildren(el);

      case "r": {
        const tEl = first(el, "t");
        const styEl = first(first(el, "rPr"), "sty");
        const sty = attr(styEl, "val") || "";
        return mapRunText(textOf(tEl || el), sty);
      }

      case "t":
        return mapRunText(textOf(el), "");

      case "f": {
        // fraction
        const typeEl = first(first(el, "fPr"), "type");
        const fType = (attr(typeEl, "val") || "bar").toLowerCase();
        const num = convertElement(first(el, "num")).trim();
        const den = convertElement(first(el, "den")).trim();
        if (fType === "skw" || fType === "lin") {
          return `{${num}}/{${den}}`;
        }
        if (fType === "noBar") {
          return `{{${num}} \\choose {${den}}}`;
        }
        return `\\frac{${num}}{${den}}`;
      }

      case "rad": {
        const degEl = first(el, "deg");
        const hide = first(first(el, "radPr"), "degHide");
        const degHide = attr(hide, "val");
        const base = convertElement(first(el, "e")).trim();
        const deg =
          degEl && degHide !== "1" && degHide !== "on"
            ? convertElement(degEl).trim()
            : "";
        if (deg) return `\\sqrt[${deg}]{${base}}`;
        return `\\sqrt{${base}}`;
      }

      case "sSup": {
        const base = convertElement(first(el, "e")).trim();
        const sup = convertElement(first(el, "sup")).trim();
        // primes: f' not f^{'}
        if (/^'+|′+$/.test(sup) || sup === "'" || sup === "′" || sup === "''" || sup === "'''") {
          const primes = (sup.match(/'|′/g) || []).length || 1;
          return `${brace(base)}${"'".repeat(primes)}`;
        }
        return `${brace(base)}^{${sup}}`;
      }

      case "sSub": {
        const base = convertElement(first(el, "e")).trim();
        const sub = convertElement(first(el, "sub")).trim();
        return `${brace(base)}_{${sub}}`;
      }

      case "sSubSup": {
        const base = convertElement(first(el, "e")).trim();
        const sub = convertElement(first(el, "sub")).trim();
        const sup = convertElement(first(el, "sup")).trim();
        if (/^'+|′+$/.test(sup) || sup === "'" || sup === "′") {
          const primes = (sup.match(/'|′/g) || []).length || 1;
          return `${brace(base)}_{${sub}}${"'".repeat(primes)}`;
        }
        return `${brace(base)}_{${sub}}^{${sup}}`;
      }

      case "sPre": {
        const base = convertElement(first(el, "e")).trim();
        const sub = convertElement(first(el, "sub")).trim();
        const sup = convertElement(first(el, "sup")).trim();
        let pre = "";
        if (sub) pre += `_{${sub}}`;
        if (sup) pre += `^{${sup}}`;
        return `{}${pre}${brace(base)}`;
      }

      case "nary": {
        const pr = first(el, "naryPr");
        const chr = attr(first(pr, "chr"), "val") || "∫";
        const subHide = attr(first(pr, "subHide"), "val");
        const supHide = attr(first(pr, "supHide"), "val");
        const sub =
          subHide === "1" || subHide === "on"
            ? ""
            : convertElement(first(el, "sub")).trim();
        const sup =
          supHide === "1" || supHide === "on"
            ? ""
            : convertElement(first(el, "sup")).trim();
        const body = convertElement(first(el, "e")).trim();
        const opMap = {
          "∫": "\\int",
          "∬": "\\iint",
          "∭": "\\iiint",
          "∮": "\\oint",
          "∑": "\\sum",
          "∏": "\\prod",
          "⋃": "\\bigcup",
          "⋂": "\\bigcap",
          "⋁": "\\bigvee",
          "⋀": "\\bigwedge",
          "⊕": "\\bigoplus",
          "⊗": "\\bigotimes",
        };
        let op = opMap[chr] || `\\operatorname*{${mapChar(chr).trim()}}`;
        if (sub) op += `_{${sub}}`;
        if (sup) op += `^{${sup}}`;
        return `${op} ${body}`;
      }

      case "d": {
        // delimiter
        const pr = first(el, "dPr");
        const beg = attr(first(pr, "begChr"), "val");
        const end = attr(first(pr, "endChr"), "val");
        const sep = attr(first(pr, "sepChr"), "val") || ",";
        const left = beg === "" ? "." : DELIM[beg] != null ? DELIM[beg] : beg || "(";
        const right = end === "" ? "." : DELIM[end] != null ? DELIM[end] : end || ")";
        const parts = children(el, "e").map((e) => convertElement(e).trim());
        const inner = parts.join(` ${sep === "&" ? "\\&" : sep} `);
        return `\\left${left === "." ? "." : left}${inner}\\right${
          right === "." ? "." : right
        }`;
      }

      case "acc": {
        const chr = attr(first(first(el, "accPr"), "chr"), "val") || "\u0302";
        const base = convertElement(first(el, "e")).trim();
        const cmd = ACCENT_CMD[chr] || "\\hat";
        return `${cmd}{${base}}`;
      }

      case "bar": {
        const pr = first(el, "barPr");
        const pos = attr(first(pr, "pos"), "val");
        const base = convertElement(first(el, "e")).trim();
        if (pos === "bot") return `\\underline{${base}}`;
        return `\\overline{${base}}`;
      }

      case "box":
      case "borderBox":
        return convertElement(first(el, "e"));

      case "groupChr": {
        const pr = first(el, "groupChrPr");
        const chr = attr(first(pr, "chr"), "val") || "⏟";
        const pos = attr(first(pr, "pos"), "val");
        const base = convertElement(first(el, "e")).trim();
        if (chr.includes("⏟") || pos === "bot") return `\\underbrace{${base}}`;
        return `\\overbrace{${base}}`;
      }

      case "func": {
        const name = convertElement(first(el, "fName")).trim();
        const arg = convertElement(first(el, "e")).trim();
        const fnMap = {
          sin: "\\sin",
          cos: "\\cos",
          tan: "\\tan",
          cot: "\\cot",
          sec: "\\sec",
          csc: "\\csc",
          log: "\\log",
          ln: "\\ln",
          lg: "\\lg",
          exp: "\\exp",
          lim: "\\lim",
          max: "\\max",
          min: "\\min",
          sup: "\\sup",
          inf: "\\inf",
          det: "\\det",
          gcd: "\\gcd",
          arcsin: "\\arcsin",
          arccos: "\\arccos",
          arctan: "\\arctan",
          sinh: "\\sinh",
          cosh: "\\cosh",
          tanh: "\\tanh",
        };
        const clean = name.replace(/\\/g, "").replace(/\s+/g, "");
        const cmd = fnMap[clean] || `\\operatorname{${clean}}`;
        return `${cmd}\\left(${arg}\\right)`;
      }

      case "limLow": {
        const base = convertElement(first(el, "e")).trim();
        const lim = convertElement(first(el, "lim")).trim();
        return `${brace(base)}_{${lim}}`;
      }

      case "limUpp": {
        const base = convertElement(first(el, "e")).trim();
        const lim = convertElement(first(el, "lim")).trim();
        return `${brace(base)}^{${lim}}`;
      }

      case "m": {
        // matrix
        const rows = children(el, "mr");
        const latexRows = rows.map((row) => {
          const cells = children(row, "e").map((c) => convertElement(c).trim());
          return cells.join(" & ");
        });
        return `\\begin{matrix}${latexRows.join(" \\\\ ")}\\end{matrix}`;
      }

      case "eqArr": {
        const rows = children(el, "e").map((e) => convertElement(e).trim());
        return `\\begin{aligned}${rows.join(" \\\\ ")}\\end{aligned}`;
      }

      case "phant":
        return convertElement(first(el, "e"));

      case "argSz":
      case "ctrlPr":
      case "rPr":
      case "fPr":
      case "radPr":
      case "naryPr":
      case "dPr":
      case "accPr":
      case "barPr":
      case "sSubPr":
      case "sSupPr":
      case "sSubSupPr":
      case "funcPr":
      case "mPr":
      case "mr":
        return "";

      default: {
        // unknown: try children
        if (el.childNodes && el.childNodes.length) {
          return convertChildren(el);
        }
        return "";
      }
    }
  }

  function convertChildren(el) {
    let out = "";
    Array.from(el.childNodes || []).forEach((n) => {
      if (n.nodeType === 3) {
        out += mapRunText(n.textContent || "", "");
      } else if (n.nodeType === 1) {
        out += convertElement(n);
      }
    });
    return out;
  }

  function ommlToLatex(ommlElement, display) {
    let latex = convertElement(ommlElement).trim();
    // tidy spaces
    latex = latex
      .replace(/\s+/g, " ")
      .replace(/\s*([{},_^])\s*/g, "$1")
      .replace(/\{\s+/g, "{")
      .replace(/\s+\}/g, "}")
      .replace(/\s*\\\\\s*/g, " \\\\ ")
      .replace(/\s*&\s*/g, " & ")
      // operators tight: "x = 3" ok, but "x^{2}- 3" -> "x^{2}-3"
      .replace(/\s*([=+\-±])\s*/g, "$1")
      .replace(/([=+\-])(?=[A-Za-z0-9\\])/g, "$1")
      // "3 x^{2}" -> "3x^{2}" when number next to letter/command
      .replace(/(\d)\s+(?=[A-Za-z\\])/g, "$1")
      .replace(/([A-Za-z])\s+(?=\d)/g, "$1")
      .replace(/\s+dx\b/g, "\\,dx")
      .replace(/′/g, "'")
      .replace(/'\s+\(/g, "'(")
      .replace(/([A-Za-z0-9}])\s+\(/g, "$1(")
      .trim();
    if (!latex) return "";
    if (display) return `$$${latex}$$`;
    return `$${latex}$`;
  }

  function relIdOf(node) {
    // find r:id attribute on this element (OLEObject uses r:id)
    if (!node.attributes) return null;
    for (let i = 0; i < node.attributes.length; i++) {
      const a = node.attributes[i];
      const ln = local(a.name);
      if (ln === "id" && /(^r:|relationships)/i.test(a.name + (a.namespaceURI || ""))) {
        return a.value;
      }
    }
    // fallback: any attr named r:id
    return (
      node.getAttribute?.("r:id") ||
      node.getAttributeNS?.(NS.r, "id") ||
      null
    );
  }

  /**
   * Extract plain text from a WordprocessingML element, converting math to LaTeX.
   * oleLatex: map of r:id -> LaTeX for MathType objects.
   * relMap: map of r:id -> target path (used to resolve image filenames).
   */
  function extractTextWithMath(node, stats, oleLatex, relMap) {
    oleLatex = oleLatex || {};
    relMap = relMap || {};
    if (!node) return "";
    if (node.nodeType === 3) {
      return (node.textContent || "").replace(/\u00a0/g, " ");
    }
    if (node.nodeType !== 1) return "";

    const tag = local(node.nodeName);

    // Word stores DrawingML and VML representations of the same image here.
    // Read one branch, otherwise every image (and textbox) appears twice.
    if (tag === "AlternateContent") {
      const branches = Array.from(node.childNodes).filter(c => c.nodeType === 1);
      const branch = branches.find(c => local(c.nodeName) === "Choice") ||
        branches.find(c => local(c.nodeName) === "Fallback");
      return extractTextWithMath(branch, stats, oleLatex, relMap);
    }

    if (tag === "oMath" || tag === "oMathPara") {
      if (stats) stats.omml += 1;
      const display = tag === "oMathPara";
      const latex = ommlToLatex(node, display);
      return latex ? ` ${latex} ` : "";
    }

    // MathType OLE object: <o:OLEObject r:id="..."> inside <w:object>
    if (tag === "OLEObject") {
      const rid = relIdOf(node);
      if (rid && oleLatex[rid]) {
        if (stats) stats.mathtype += 1;
        return ` $${oleLatex[rid]}$ `;
      }
      if (stats) stats.ole += 1;
      return " ⟦MathType⟧ ";
    }

    // <w:object> wrapper: render its OLEObject child (skip the VML image)
    if (tag === "object") {
      const ole = node.getElementsByTagName
        ? node.getElementsByTagName("*")
        : [];
      for (let i = 0; i < ole.length; i++) {
        if (local(ole[i].nodeName) === "OLEObject") {
          return extractTextWithMath(ole[i], stats, oleLatex, relMap);
        }
      }
      if (stats) stats.ole += 1;
      return " ⟦MathType⟧ ";
    }

    // VML pictures (older Word documents); OLE preview images are skipped by
    // the object branch above, so they never become content-image placeholders.
    if (tag === "imagedata") {
      const rid = relIdOf(node);
      const target = rid && relMap[rid];
      if (stats) stats.image += 1;
      return imagePlaceholder(target);
    }

    // Resolve content images by relationship ID, not by media filename order.
    if (tag === "drawing") {
      const descendants = Array.from(node.getElementsByTagName("*"));
      const blips = descendants.filter(el => local(el.nodeName) === "blip");
      if (blips.length) {
        return blips.map(el => {
          const rid = el.getAttributeNS?.(NS.r, "embed") || el.getAttribute?.("r:embed");
          if (stats) stats.image += 1;
          return imagePlaceholder(rid && relMap[rid]);
        }).join("");
      }
      const alt =
        node.getAttribute?.("descr") ||
        descendants.find(el => el.hasAttribute("descr"))?.getAttribute("descr") ||
        "";
      if (alt && /[=\\^_{}]/.test(alt)) {
        if (stats) stats.alt += 1;
        return ` $${alt}$ `;
      }
      if (stats) stats.image += 1;
      return imagePlaceholder(null);
    }

    if (tag === "br" || tag === "cr") return "\n";
    if (tag === "tab") return "\t";

    // Run: detect underline formatting and wrap content with sentinels
    // so downstream question-parsing can tell which answer option was
    // marked correct by the teacher (gạch dưới đáp án đúng).
    if (tag === "r") {
      let underlined = false;
      for (let i = 0; i < node.childNodes.length; i++) {
        const c = node.childNodes[i];
        if (c.nodeType === 1 && local(c.nodeName) === "rPr") {
          for (let j = 0; j < c.childNodes.length; j++) {
            const p = c.childNodes[j];
            if (p.nodeType === 1 && local(p.nodeName) === "u") {
              const val =
                p.getAttribute?.("w:val") ||
                p.getAttributeNS?.(NS.w, "val") ||
                p.getAttribute?.("val") ||
                "";
              underlined = val && val !== "none";
            }
          }
        }
      }
      let inner = "";
      Array.from(node.childNodes).forEach((c) => {
        inner += extractTextWithMath(c, stats, oleLatex, relMap);
      });
      if (underlined && inner.trim()) {
        return UL_START + inner + UL_END;
      }
      return inner;
    }

    // paragraph → newline after
    if (tag === "p") {
      let t = "";
      Array.from(node.childNodes).forEach((c) => {
        t += extractTextWithMath(c, stats, oleLatex, relMap);
      });
      return t.replace(/[ \t]+\n/g, "\n").trimEnd() + "\n";
    }

    if (tag === "tbl") {
      // Collect rows
      const rows = [];
      Array.from(node.childNodes).forEach((c) => {
        if (c.nodeType === 1 && local(c.nodeName) === "tr") {
          rows.push(c);
        }
      });
      if (rows.length === 0) return "";

      // Detect header row: first row with all cells bold or shaded
      const TABLE_STYLE = [
        "border-collapse:collapse",
        "border:2px solid #2563eb",
        "margin:8px 0",
        "font-size:0.95em",
        "width:auto"
      ].join(";");
      const TH_STYLE = [
        "border:1px solid #2563eb",
        "padding:6px 10px",
        "background:#1d4ed8",
        "color:#fff",
        "font-weight:700",
        "text-align:center"
      ].join(";");
      const TD_STYLE = [
        "border:1px solid #93c5fd",
        "padding:5px 10px",
        "background:#eff6ff",
        "color:#1e3a5f",
        "vertical-align:top"
      ].join(";");
      const TR_EVEN_STYLE = "background:#dbeafe;";

      function isBoldCell(tcNode) {
        const runs = Array.from(tcNode.getElementsByTagName("*")).filter(el => local(el.nodeName) === "b");
        const shd = Array.from(tcNode.getElementsByTagName("*")).filter(el => local(el.nodeName) === "shd");
        return runs.length > 0 || shd.some(el => {
          const fill = el.getAttribute?.("w:fill") || el.getAttributeNS?.(NS.w, "fill") || "";
          return fill && fill !== "auto" && fill !== "ffffff" && fill !== "FFFFFF";
        });
      }

      let html = `<table style="${TABLE_STYLE}">`;
      rows.forEach((trNode, rowIdx) => {
        const tcNodes = Array.from(trNode.childNodes).filter(
          c => c.nodeType === 1 && local(c.nodeName) === "tc"
        );
        if (tcNodes.length === 0) return;
        const isHeader = rowIdx === 0 && tcNodes.some(tc => isBoldCell(tc));
        const trStyle = (!isHeader && rowIdx % 2 === 0) ? ` style="${TR_EVEN_STYLE}"` : "";
        html += `<tr${trStyle}>`;
        tcNodes.forEach(tc => {
          // Get colspan from gridSpan
          let colspan = 1;
          const gridSpan = Array.from(tc.getElementsByTagName("*")).find(el => local(el.nodeName) === "gridSpan");
          if (gridSpan) {
            const v = gridSpan.getAttribute?.("w:val") || gridSpan.getAttributeNS?.(NS.w, "val") || "";
            const n = parseInt(v, 10);
            if (n > 1) colspan = n;
          }
          const colspanAttr = colspan > 1 ? ` colspan="${colspan}"` : "";
          const cellText = extractTextWithMath(tc, stats, oleLatex, relMap)
            .replace(/\n+/g, " ").trim();
          if (isHeader) {
            html += `<th${colspanAttr} style="${TH_STYLE}">${cellText}</th>`;
          } else {
            html += `<td${colspanAttr} style="${TD_STYLE}">${cellText}</td>`;
          }
        });
        html += "</tr>";
      });
      html += "</table>";
      // Return as single line to avoid being split by newline-based parsers
      return "\n" + html + "\n";
    }

    if (tag === "tr") {
      // Handled inside tbl branch above; fallback for lone tr (rare)
      const cells = [];
      Array.from(node.childNodes).forEach((c) => {
        if (c.nodeType === 1 && local(c.nodeName) === "tc") {
          cells.push(extractTextWithMath(c, stats, oleLatex, relMap).replace(/\n+/g, " ").trim());
        }
      });
      return cells.join(" | ") + "\n";
    }

    let out = "";
    Array.from(node.childNodes || []).forEach((c) => {
      out += extractTextWithMath(c, stats, oleLatex, relMap);
    });
    return out;
  }

  function imagePlaceholder(target) {
    if (!target) return " ⟦hình⟧ ";
    let name = target.replace(/\\/g, "/").split("/").pop();
    try { name = decodeURIComponent(name); } catch (_e) { /* retain original */ }
    return name ? ` ⟦hình:${name}⟧ ` : " ⟦hình⟧ ";
  }

  /**
   * Parse docx ArrayBuffer → { text, stats }
   * Requires JSZip global.
   */
  async function docxToTextWithLatex(arrayBuffer) {
    if (typeof JSZip === "undefined") {
      throw new Error("JSZip chưa tải được.");
    }
    const zip = await JSZip.loadAsync(arrayBuffer);
    const parser = new DOMParser();
    const docXml = await zip.file("word/document.xml")?.async("string");
    if (!docXml) throw new Error("Không tìm thấy word/document.xml");

    // Relationship map: r:id -> embeddings/*.bin
    const relMap = {};
    const relsXml = await zip.file("word/_rels/document.xml.rels")?.async("string");
    if (relsXml) {
      // XML attributes can appear in any order, use either quote style, and
      // contain entities. A regex requiring Id before Target loses images.
      const rels = parser.parseFromString(relsXml, "application/xml");
      for (const rel of Array.from(rels.getElementsByTagNameNS("*", "Relationship"))) {
        if (rel.getAttribute("TargetMode") === "External") continue;
        const id = rel.getAttribute("Id");
        const target = rel.getAttribute("Target");
        if (id && target) relMap[id] = target;
      }
    }

    // Pre-decode every MathType OLE object to LaTeX (by r:id)
    const oleLatex = {};
    if (typeof Mtef2Latex !== "undefined") {
      for (const [rid, tgt] of Object.entries(relMap)) {
        if (!/oleObject.*\.bin$/i.test(tgt)) continue;
        const path = tgt.startsWith("word/") ? tgt : "word/" + tgt.replace(/^\/?/, "");
        const f = zip.file(path) || zip.file("word/" + tgt);
        if (!f) continue;
        try {
          const u8 = await f.async("uint8array");
          const latex = Mtef2Latex.binToLatex(u8);
          if (latex) oleLatex[rid] = latex;
        } catch (e) {
          /* ignore individual failures */
        }
      }
    }

    const xml = parser.parseFromString(docXml, "application/xml");
    const err = xml.getElementsByTagName("parsererror")[0];
    if (err) throw new Error("Lỗi parse document.xml");

    const stats = { omml: 0, ole: 0, alt: 0, image: 0, mathtype: 0 };
    const body =
      xml.getElementsByTagNameNS(NS.w, "body")[0] ||
      xml.getElementsByTagName("w:body")[0] ||
      xml.documentElement;

    let text = extractTextWithMath(body, stats, oleLatex, relMap);
    text = fixDomainSetminus(text);
    text = text.replace(/\u00a0/g, " ");
    text = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
    text = text.replace(/[ \t]+\n/g, "\n");
    text = text.replace(/\n{3,}/g, "\n\n").trim();

    // Also scan headers/footers lightly? skip.

    // Count embedded MathType binaries
    const oleFiles = Object.keys(zip.files).filter((n) =>
      /embeddings\/oleObject.*\.bin$/i.test(n)
    );
    stats.embeddings = oleFiles.length;

    return { text, stats, zip };
  }

  /**
   * Chuẩn hóa tập xác định: $R\left\{-3\right\}$ hoặc $\mathbb{R}\left\{-3\right\}$ -> $R\setminus\{-3\}$
   */
  function fixDomainSetminus(str) {
    if (!str) return str;
    return str
      .replace(
        /((\\mathbb\{R\}|\\mathbf\{R\}|\\mathrm\{R\}|\\mathbb\s+R|ℝ|\bR))\s*(?:\\{1,2}(?:setminus|backslash|smallsetminus)|\\|∖)?\s*(\\{1,2})left\s*\\{1,2}\{\s*([\s\S]*?)\s*\\{1,2}right\s*\\{1,2}\}/g,
        function (_match, rSym, _g2, slash, inner) {
          var bs = slash.length === 2 ? "\\\\" : "\\";
          return rSym + bs + "setminus" + bs + "{" + inner.trim() + bs + "}";
        }
      )
      .replace(
        /((\\mathbb\{R\}|\\mathbf\{R\}|\\mathrm\{R\}|\\mathbb\s+R|ℝ|\bR))\s*(?:(\\{1,2})(?:setminus|backslash|smallsetminus)|\\|∖)?\s*(\\{1,2})\{\s*([^{}\n]+?)\s*\\{1,2}\}/g,
        function (_match, rSym, _g2, opSlash, braceSlash, inner) {
          var slash = braceSlash || opSlash || "\\";
          var bs = slash.length === 2 ? "\\\\" : "\\";
          return rSym + bs + "setminus" + bs + "{" + inner.trim() + bs + "}";
        }
      );
  }

  // Expose
  global.Omml2Latex = {
    ommlToLatex,
    docxToTextWithLatex,
    extractTextWithMath,
    convertElement,
    fixDomainSetminus,
    UL_START,
    UL_END,
  };
})(typeof window !== "undefined" ? window : globalThis);

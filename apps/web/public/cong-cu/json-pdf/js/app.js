(function (ns) {
  'use strict';

  const CONTROL_IDS = [
    'selWmType',
    'rngWmOpacity',
    'inWmText',
    'inRunHeader',
    'inRunFooter',
    'chkShowRunHF',
    'inDept',
    'inSchool',
    'inTitle',
    'inSubject',
    'inTime',
    'inCode',
    'selMode',
    'selCols',
    'selFontSize',
    'selFontFamily',
    'selMargin',
    'rngLineHeight',
    'inAccentColor',
    'selPageBorder',
    'selFillQuestion',
    'chkFillPart',
  ];

  const THEME_PRESETS = {
    texpage: { accent: '#111827', border: 'none', fillPart: false, fillQ: 'none' },
    classic: { accent: '#000000', border: 'none', fillPart: false, fillQ: 'none' },
    'modern-blue': { accent: '#1e3a8a', border: 'none', fillPart: true, fillQ: 'badge' },
    emerald: { accent: '#065f46', border: 'none', fillPart: true, fillQ: 'none' },
    'royal-border': { accent: '#7f1d1d', border: 'double', fillPart: true, fillQ: 'none' },
    minimal: { accent: '#334155', border: 'none', fillPart: false, fillQ: 'badge' },
  };

  function hexToRgba(hex, alpha) {
    const clean = String(hex || '#000000').replace('#', '');
    if (clean.length !== 6) return `rgba(0, 0, 0, ${alpha})`;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  const FONT_MAP = {
    times: '"Times New Roman", Times, serif',
    stix: '"STIX Two Text", "Times New Roman", Georgia, serif',
    garamond: '"EB Garamond", Georgia, "Times New Roman", serif',
    sans: '"Be Vietnam Pro", system-ui, -apple-system, sans-serif',
  };

  const WEB_FONT_URLS = {
    stix: 'https://fonts.googleapis.com/css2?family=STIX+Two+Text:ital,wght@0,400;0,700;1,400&display=swap',
    garamond:
      'https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,700;1,400&display=swap',
    sans: 'https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:ital,wght@0,400;0,600;0,700;1,400&display=swap',
  };

  function ensureWebFontLoaded(fontKey) {
    const url = WEB_FONT_URLS[fontKey];
    if (!url) return;
    const id = `webfont-${fontKey}`;
    if (document.getElementById(id)) return;
    const link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href = url;
    document.head.appendChild(link);
  }

  const MARGIN_MAP = {
    normal: '14mm 15mm 16mm 16mm',
    narrow: '10mm 11mm 12mm 12mm',
    wide: '18mm 20mm 20mm 20mm',
  };

  function $(id) {
    return document.getElementById(id);
  }

  const WORD_MATH_HINTS = {
    equation: 'Xuất công thức Equation gốc của Word (OMML), sửa trực tiếp không cần cài thêm.',
    mathtype:
      'Xuất công thức MathType OLE (MTEF v5) nhúng trực tiếp — mở Word hiển thị ngay, nhấp đúp sửa bằng MathType.',
  };

  function getWordMathMode() {
    const checked = document.querySelector('input[name="wordMathMode"]:checked');
    if (checked && checked.value === 'mathtype') return 'mathtype';
    return 'equation';
  }

  function setWordMathMode(mode, shouldSave = true) {
    const normalized = mode === 'mathtype' ? 'mathtype' : 'equation';
    document.querySelectorAll('input[name="wordMathMode"]').forEach((radio) => {
      radio.checked = radio.value === normalized;
    });
    document.querySelectorAll('.word-math-option').forEach((lbl) => {
      lbl.classList.toggle('active', lbl.dataset.mathMode === normalized);
    });
    const batchSel = $('selBatchWordMathMode');
    if (batchSel && batchSel.value !== normalized) {
      batchSel.value = normalized;
    }
    const hint = $('wordMathHint');
    if (hint) {
      hint.textContent = WORD_MATH_HINTS[normalized];
    }
    if (shouldSave) {
      ns.store.saveSettings(readConfig());
    }
  }

  function readConfig() {
    return {
      theme: ns.state.theme,
      wmType: $('selWmType').value,
      wmOpacity: $('rngWmOpacity').value,
      wmText: $('inWmText').value,
      runHeader: $('inRunHeader').value,
      runFooter: $('inRunFooter').value,
      showRunHF: $('chkShowRunHF').checked,
      dept: $('inDept').value,
      school: $('inSchool').value,
      title: $('inTitle').value,
      subject: $('inSubject').value,
      time: $('inTime').value,
      code: $('inCode').value,
      mode: $('selMode').value,
      colPref: $('selCols').value,
      fontSize: $('selFontSize').value,
      fontFamily: $('selFontFamily').value,
      fontStack: FONT_MAP[$('selFontFamily').value] || FONT_MAP.times,
      margin: $('selMargin').value,
      lineHeight: $('rngLineHeight').value,
      accentColor: $('inAccentColor').value,
      pageBorder: $('selPageBorder').value,
      fillQuestion: $('selFillQuestion').value,
      fillPart: $('chkFillPart').checked,
      wordMathMode: getWordMathMode(),
    };
  }

  function applyTypographyAndCssVars(cfg) {
    const root = document.documentElement.style;
    const sheet = $('examSheet');
    const blend = ns.renderer && ns.renderer.blendHexWithWhite;
    ensureWebFontLoaded(cfg.fontFamily);
    root.setProperty('--font-size-exam', cfg.fontSize);
    root.setProperty('--font-exam', FONT_MAP[cfg.fontFamily] || FONT_MAP.times);
    root.setProperty('--page-padding', MARGIN_MAP[cfg.margin] || MARGIN_MAP.normal);
    root.setProperty('--line-height-exam', cfg.lineHeight);
    root.setProperty('--wm-opacity', (Number(cfg.wmOpacity) / 100).toFixed(2));
    if (typeof blend === 'function') {
      root.setProperty(
        '--wm-text-color',
        blend(cfg.accentColor || '#111827', Number(cfg.wmOpacity) / 100),
      );
    }

    $('wmVal').textContent = cfg.wmOpacity + '%';
    $('lhVal').textContent = Number(cfg.lineHeight).toFixed(2);

    sheet.setAttribute('data-theme', cfg.theme);
    sheet.setAttribute('data-frame', cfg.pageBorder || 'none');
    sheet.setAttribute('data-fill-part', cfg.fillPart ? 'true' : 'false');
    sheet.setAttribute('data-fill-q', cfg.fillQuestion || 'none');

    // Apply custom accent color overrides on the exam sheet (use solid blended hex to avoid alpha bloat in PDF)
    if (cfg.accentColor) {
      const solidLight =
        typeof blend === 'function'
          ? blend(cfg.accentColor, 0.08)
          : hexToRgba(cfg.accentColor, 0.08);
      sheet.style.setProperty('--t-accent', cfg.accentColor);
      sheet.style.setProperty('--t-accent-light', solidLight);
      sheet.style.setProperty('--t-border-color', cfg.accentColor);
      sheet.style.setProperty('--t-part-border', cfg.accentColor);
      sheet.style.setProperty('--t-qnum-color', cfg.accentColor);
      if (cfg.theme === 'modern-blue') {
        sheet.style.setProperty(
          '--t-header-bg',
          `linear-gradient(135deg, ${cfg.accentColor} 0%, ${hexToRgba(cfg.accentColor, 0.82)} 100%)`,
        );
      } else if (cfg.theme === 'emerald') {
        const solidHeader =
          typeof blend === 'function'
            ? blend(cfg.accentColor, 0.09)
            : hexToRgba(cfg.accentColor, 0.09);
        sheet.style.setProperty('--t-header-bg', solidHeader);
        sheet.style.setProperty('--t-header-color', cfg.accentColor);
      } else {
        sheet.style.removeProperty('--t-header-bg');
        sheet.style.removeProperty('--t-header-color');
      }
    }
  }

  function updateDocStats(groups, total) {
    const el = $('docStats');
    if (!el) return;
    const parts = [];
    if (groups.mcq.length) parts.push(`${groups.mcq.length} TN`);
    if (groups.msq.length) parts.push(`${groups.msq.length} Đ/S`);
    if (groups.sa.length) parts.push(`${groups.sa.length} TLN`);
    if (groups.tl.length) parts.push(`${groups.tl.length} TL`);
    el.textContent = `${total} câu` + (parts.length ? ` (${parts.join(' · ')})` : '');
  }

  function render(reResolveDynamic = true) {
    if (!ns.state.currentData || !Array.isArray(ns.state.currentData.questions)) return;

    const cfg = readConfig();
    applyTypographyAndCssVars(cfg);
    ns.store.saveSettings(cfg);

    if (reResolveDynamic || !ns.state.resolvedQuestions.length) {
      ns.state.resolvedQuestions = ns.state.currentData.questions.map(
        ns.engine.resolveDynamicQuestion,
      );
    }

    const groups = ns.renderer.renderExam($('examSheet'), ns.state.resolvedQuestions, cfg);
    if (groups) {
      updateDocStats(groups, ns.state.resolvedQuestions.length);
    }
  }

  function showStatus(msg, level = 'ok') {
    const el = $('statusMsg');
    el.textContent = msg;
    const cls = level === true ? 'err' : level === false ? 'ok' : level;
    el.className = 'status-msg ' + cls;
  }

  function updateLineNumbers() {
    const ta = $('jsonInput');
    const gutter = $('jsonGutter');
    if (!ta || !gutter) return;
    const count = ta.value.split('\n').length;
    const lines = [];
    for (let i = 1; i <= count; i++) lines.push(i);
    gutter.textContent = lines.join('\n');
    gutter.scrollTop = ta.scrollTop;
  }

  function jumpToEditorLine(lineNum) {
    const ta = $('jsonInput');
    if (!ta || !lineNum) return;
    const lines = ta.value.split('\n');
    const targetIdx = Math.max(0, Math.min(lineNum - 1, lines.length - 1));
    let start = 0;
    for (let i = 0; i < targetIdx; i++) start += lines[i].length + 1;
    const end = start + lines[targetIdx].length;
    ta.focus();
    ta.setSelectionRange(start, end);

    const lineHeight = parseFloat(getComputedStyle(ta).lineHeight) || 17.25;
    ta.scrollTop = Math.max(0, targetIdx * lineHeight - ta.clientHeight / 3);
    $('jsonGutter').scrollTop = ta.scrollTop;
  }

  function setJsonDirty(isDirty) {
    const badge = $('jsonDirtyBadge');
    const saveBtn = $('btnSaveJson');
    if (badge) badge.hidden = !isDirty;
    if (saveBtn) saveBtn.classList.toggle('is-dirty', isDirty);
  }

  function renderValidationReport(result) {
    const listEl = $('validationList');
    const wrapEl = $('jsonEditorWrap');
    if (!listEl || !wrapEl) return;

    listEl.innerHTML = '';

    if (result.syntaxError) {
      wrapEl.classList.add('has-error');
      const { line, col, message } = result.syntaxError;
      showStatus(`Sai cú pháp JSON tại Dòng ${line}, Cột ${col}: ${message}`, 'err');
      const li = document.createElement('li');
      li.className = 'validation-item err';
      li.innerHTML = `<span class="validation-line">Dòng ${line}:${col}</span><span>${message}</span>`;
      li.addEventListener('click', () => jumpToEditorLine(line));
      listEl.appendChild(li);
      listEl.hidden = false;
      jumpToEditorLine(line);
      return;
    }

    const items = [
      ...result.errors.map((e) => ({ ...e, kind: 'err' })),
      ...result.warnings.map((w) => ({ ...w, kind: 'warn' })),
    ];

    if (items.length === 0) {
      wrapEl.classList.remove('has-error');
      listEl.hidden = true;
      const c = result.counts;
      showStatus(
        `JSON hợp lệ — ${c.total} câu (TN: ${c.mcq}, Đ/S: ${c.msq}, TLN: ${c.sa}, TL: ${c.tl}).`,
        'ok',
      );
      return;
    }

    wrapEl.classList.toggle('has-error', result.errors.length > 0);
    if (result.errors.length > 0) {
      showStatus(
        `Phát hiện ${result.errors.length} lỗi trường bắt buộc${result.warnings.length ? ` và ${result.warnings.length} cảnh báo` : ''}. Bấm vào lỗi để nhảy tới dòng.`,
        'err',
      );
    } else {
      showStatus(
        `JSON đúng cú pháp (${result.counts.total} câu) nhưng có ${result.warnings.length} cảnh báo.`,
        'warn',
      );
    }

    items.forEach((item) => {
      const li = document.createElement('li');
      li.className = `validation-item ${item.kind}`;
      const lineSpan = document.createElement('span');
      lineSpan.className = 'validation-line';
      lineSpan.textContent = `Dòng ${item.line}`;
      const msgSpan = document.createElement('span');
      msgSpan.textContent = item.text;
      li.appendChild(lineSpan);
      li.appendChild(msgSpan);
      li.addEventListener('click', () => jumpToEditorLine(item.line));
      listEl.appendChild(li);
    });
    listEl.hidden = false;
  }

  function parseAndLoad(txt, { autoFormat = false, markClean = false } = {}) {
    const res = ns.validator.validateExamJson(txt);

    if (!res.syntaxError && autoFormat && res.formatted !== null) {
      $('jsonInput').value = res.formatted;
      updateLineNumbers();
    }

    renderValidationReport(res);

    if (res.data && Array.isArray(res.data.questions)) {
      ns.state.currentData = res.data;
      ns.state.batchCache = null;
      render(true);
    }

    if (markClean) setJsonDirty(false);
    return res;
  }

  async function saveJsonToLaptop() {
    const raw = $('jsonInput').value;
    const res = ns.validator.validateExamJson(raw);
    renderValidationReport(res);

    if (res.syntaxError) {
      return;
    }

    const contentToSave = res.formatted || raw;
    $('jsonInput').value = contentToSave;
    updateLineNumbers();

    const code = ($('inCode').value || '101').trim().replace(/\s+/g, '-');
    const suggestedName = `de-thi-ma-${code}.json`;

    try {
      if (typeof window.showSaveFilePicker === 'function') {
        const handle = await window.showSaveFilePicker({
          suggestedName,
          types: [
            {
              description: 'JSON Exam File (*.json)',
              accept: { 'application/json': ['.json'] },
            },
          ],
        });
        const writable = await handle.createWritable();
        await writable.write(contentToSave);
        await writable.close();
        setJsonDirty(false);
        showStatus(`Đã lưu file "${handle.name}" về máy tính.`, 'ok');
        return;
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      // Fallback to Blob download below if picker fails on restricted context
    }

    const blob = new Blob([contentToSave], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = suggestedName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setJsonDirty(false);
    showStatus(`Đã tải xuống file "${suggestedName}".`, 'ok');
  }

  function setZoom(nextZoom) {
    const clamped = Math.min(1.5, Math.max(0.55, Math.round(nextZoom * 100) / 100));
    ns.state.zoom = clamped;
    document.documentElement.style.setProperty('--preview-zoom', String(clamped));
    $('zoomLabel').textContent = Math.round(clamped * 100) + '%';
  }

  function applySavedSettings() {
    const saved = ns.store.loadSettings();
    if (!saved) return;

    const map = {
      selWmType: saved.wmType,
      rngWmOpacity: saved.wmOpacity,
      inWmText: saved.wmText,
      inRunHeader: saved.runHeader,
      inRunFooter: saved.runFooter,
      inDept: saved.dept,
      inSchool: saved.school,
      inTitle: saved.title,
      inSubject: saved.subject,
      inTime: saved.time,
      inCode: saved.code,
      selMode: saved.mode,
      selCols: saved.colPref,
      selFontSize: saved.fontSize,
      selFontFamily: saved.fontFamily,
      selMargin: saved.margin,
      rngLineHeight: saved.lineHeight,
      inAccentColor: saved.accentColor,
      selPageBorder: saved.pageBorder,
      selFillQuestion: saved.fillQuestion,
    };

    Object.entries(map).forEach(([id, val]) => {
      if (val !== undefined && $(id)) $(id).value = val;
    });

    if (typeof saved.showRunHF === 'boolean') {
      $('chkShowRunHF').checked = saved.showRunHF;
    }
    if (typeof saved.fillPart === 'boolean') {
      $('chkFillPart').checked = saved.fillPart;
    }

    if (saved.theme) {
      ns.state.theme = saved.theme;
      document.querySelectorAll('.theme-card').forEach((c) => {
        c.classList.toggle('active', c.dataset.val === saved.theme);
      });
    }

    if (saved.wordMathMode) {
      setWordMathMode(saved.wordMathMode, false);
    } else {
      setWordMathMode('equation', false);
    }
  }

  function bindTabs() {
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.tab;
        document
          .querySelectorAll('.tab-btn')
          .forEach((b) => b.classList.toggle('active', b === btn));
        document
          .querySelectorAll('.tab-pane')
          .forEach((p) => p.classList.toggle('active', p.id === target));
      });
    });
  }

  function bindDropzone() {
    const dropzone = $('dropzone');
    const fileInput = $('fileInput');

    const loadFile = (file) => {
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        $('jsonInput').value = ev.target.result;
        updateLineNumbers();
        parseAndLoad(ev.target.result, { markClean: true });
      };
      reader.readAsText(file, 'UTF-8');
    };

    dropzone.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', (e) => loadFile(e.target.files[0]));

    dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.classList.add('dragover');
    });
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('dragover');
      loadFile(e.dataTransfer.files[0]);
    });
  }

  function showBatchStatus(msg, level = 'ok') {
    const el = $('batchStatusMsg');
    if (!el) return;
    if (!msg) {
      el.textContent = '';
      el.className = 'status-msg';
      return;
    }
    el.textContent = msg;
    el.className = 'status-msg ' + level;
  }

  function updateBatchModalPreview() {
    const countInput = $('inBatchCount');
    const startInput = $('inBatchStartCode');
    if (!countInput || !startInput) return;

    const count = Math.max(1, Math.min(50, parseInt(countInput.value, 10) || 4));
    const codes = ns.batch.generateExamCodes(startInput.value, count);

    document.querySelectorAll('.batch-count-lbl').forEach((el) => {
      el.textContent = String(count);
    });

    const previewEl = $('batchCodesPreview');
    if (previewEl) {
      const displayCodes =
        codes.length > 10
          ? `${codes.slice(0, 8).join(', ')}, ..., ${codes[codes.length - 1]}`
          : codes.join(', ');
      previewEl.innerHTML = `Các mã đề sẽ tạo (${codes.length} đề): <strong>${ns.renderer.escapeHtml(displayCodes)}</strong>`;
    }
  }

  function readBatchOptions() {
    const countEl = $('inBatchCount');
    const count = Math.max(1, Math.min(50, parseInt(countEl.value, 10) || 4));
    return {
      count,
      startCode: $('inBatchStartCode').value,
      shuffleQuestions: $('chkBatchShuffleQ').checked,
      shuffleMcqOptions: $('chkBatchShuffleMcq').checked,
      shuffleMsqOptions: $('chkBatchShuffleMsq').checked,
      rerollDynamic: $('chkBatchRerollDynamic').checked,
      pdfQuality: $('selBatchPdfQuality') ? $('selBatchPdfQuality').value : 'compact',
    };
  }

  function getBatchSignature(opts) {
    return [
      opts.count,
      String(opts.startCode || '').trim(),
      opts.shuffleQuestions ? 1 : 0,
      opts.shuffleMcqOptions ? 1 : 0,
      opts.shuffleMsqOptions ? 1 : 0,
      opts.rerollDynamic ? 1 : 0,
    ].join('|');
  }

  function updateBatchCacheUi() {
    const row = $('batchCacheRow');
    const txt = $('batchCacheText');
    if (!row || !txt) return;
    const cache = ns.state.batchCache;
    if (!cache || !Array.isArray(cache.variants) || !cache.variants.length) {
      row.hidden = true;
      return;
    }
    const codes = cache.variants.map((v) => v.code);
    const span = codes.length === 1 ? codes[0] : `${codes[0]}–${codes[codes.length - 1]}`;
    txt.textContent = `Đã sẵn sàng ${codes.length} mã đề (${span}) — Đề HS, Lời giải & Excel khớp nhau`;
    row.hidden = false;
  }

  function getOrCreateBatchVariants(forceNew = false) {
    const opts = readBatchOptions();
    $('inBatchCount').value = String(opts.count);
    const sig = getBatchSignature(opts);
    if (!forceNew && ns.state.batchCache && ns.state.batchCache.signature === sig) {
      updateBatchCacheUi();
      return ns.state.batchCache.variants;
    }
    const variants = ns.batch.createShuffledVariants(
      ns.state.currentData.questions,
      ns.state.resolvedQuestions,
      opts,
    );
    ns.state.batchCache = { signature: sig, variants };
    updateBatchCacheUi();
    return variants;
  }

  function invalidateBatchCache() {
    ns.state.batchCache = null;
    updateBatchCacheUi();
  }

  function openBatchModal() {
    if (
      !ns.state.currentData ||
      !Array.isArray(ns.state.currentData.questions) ||
      !ns.state.currentData.questions.length
    ) {
      showStatus('Chưa có dữ liệu câu hỏi để trộn đề.', 'err');
      return;
    }
    $('inBatchStartCode').value = $('inCode').value || '101';
    $('batchProgressWrap').hidden = true;
    showBatchStatus('');
    updateBatchModalPreview();
    if (
      ns.state.batchCache &&
      ns.state.batchCache.signature !== getBatchSignature(readBatchOptions())
    ) {
      ns.state.batchCache = null;
    }
    updateBatchCacheUi();
    $('batchShuffleModal').hidden = false;
  }

  function closeBatchModal() {
    if (ns.state.isBatchExporting) return;
    $('batchShuffleModal').hidden = true;
  }

  async function runBatchZipExport() {
    if (ns.state.isBatchExporting) return;
    if (
      !ns.state.currentData ||
      !Array.isArray(ns.state.currentData.questions) ||
      !ns.state.currentData.questions.length
    ) {
      showBatchStatus('Chưa có dữ liệu câu hỏi để trộn đề.', 'err');
      return;
    }

    const options = readBatchOptions();
    $('inBatchCount').value = String(options.count);
    updateBatchModalPreview();
    const cachedVariants = getOrCreateBatchVariants(false);

    const btnGen = $('btnGenerateBatchZip');
    const btnQuick = $('btnShuffleSingleQuick');
    const btnClose = $('btnCloseBatchModal');
    const progWrap = $('batchProgressWrap');
    const progText = $('batchProgressText');
    const progPct = $('batchProgressPct');
    const progFill = $('batchProgressFill');

    ns.state.isBatchExporting = true;
    btnGen.disabled = true;
    btnQuick.disabled = true;
    btnClose.disabled = true;
    progWrap.hidden = false;
    showBatchStatus('');

    try {
      const cfg = readConfig();
      const result = await ns.batch.exportBatchZip(
        ns.state.currentData.questions,
        ns.state.resolvedQuestions,
        cfg,
        options,
        (pct, text) => {
          progFill.style.width = `${pct}%`;
          progPct.textContent = `${pct}%`;
          progText.textContent = text;
        },
        cachedVariants,
      );
      showBatchStatus(
        `Đã tạo thành công ${result.codes.length} mã đề (${result.codes.join(', ')}) và tải xuống "${result.zipFileName}".`,
        'ok',
      );
    } catch (err) {
      showBatchStatus(
        `Lỗi khi xuất bộ đề: ${err && err.message ? err.message : String(err)}`,
        'err',
      );
    } finally {
      ns.state.isBatchExporting = false;
      btnGen.disabled = false;
      btnQuick.disabled = false;
      btnClose.disabled = false;
    }
  }

  async function runBatchVectorPrint(mode) {
    if (ns.state.isBatchExporting) return;
    if (
      !ns.state.currentData ||
      !Array.isArray(ns.state.currentData.questions) ||
      !ns.state.currentData.questions.length
    ) {
      showBatchStatus('Chưa có dữ liệu câu hỏi để trộn đề.', 'err');
      return;
    }
    try {
      const variants = getOrCreateBatchVariants(false);
      await ns.batch.prepareAndPrintBatchVector(variants, readConfig(), mode);
    } catch (err) {
      showBatchStatus(
        `Lỗi khi in PDF vector: ${err && err.message ? err.message : String(err)}`,
        'err',
      );
    }
  }

  function runBatchExcelDownload() {
    if (
      !ns.state.currentData ||
      !Array.isArray(ns.state.currentData.questions) ||
      !ns.state.currentData.questions.length
    ) {
      showBatchStatus('Chưa có dữ liệu câu hỏi để xuất Excel.', 'err');
      return;
    }
    try {
      const variants = getOrCreateBatchVariants(false);
      const excelBlob = ns.batch.buildAnswerExcelBlob(variants, readConfig());
      const firstCode = variants[0].code;
      const lastCode = variants[variants.length - 1].code;
      const codeSpan = variants.length === 1 ? firstCode : `${firstCode}-${lastCode}`;
      const filename = `Dap_an_${variants.length}_de_${codeSpan}.xlsx`;
      ns.batch.triggerBlobDownload(excelBlob, filename);
      showBatchStatus(
        `Đã tải xuống "${filename}" (khớp đúng bộ ${variants.length} mã đề đang sẵn sàng).`,
        'ok',
      );
    } catch (err) {
      showBatchStatus(
        `Lỗi khi xuất Excel: ${err && err.message ? err.message : String(err)}`,
        'err',
      );
    }
  }

  async function runSingleWordExport() {
    if (!ns.state.resolvedQuestions || !ns.state.resolvedQuestions.length) {
      showStatus('Chưa có dữ liệu câu hỏi để xuất Word.', 'err');
      return;
    }
    if (!ns.word || typeof ns.word.exportCurrentExamToWord !== 'function') {
      showStatus('Mô-đun xuất Word chưa sẵn sàng. Vui lòng tải lại trang.', 'err');
      return;
    }

    const btn = $('btnExportWord');
    const origText = btn ? btn.innerHTML : '';
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '⏳ Đang tạo Word...';
    }

    try {
      const cfg = readConfig();
      const result = await ns.word.exportCurrentExamToWord(ns.state.resolvedQuestions, cfg);
      const extraTip =
        result.wordMathMode === 'mathtype'
          ? ' — Công thức MathType OLE (MTEF v5) đã nhúng sẵn, nhấp đúp trong Word để sửa bằng MathType.'
          : ' — Công thức Equation (OMML) đã nhúng sẵn, sửa trực tiếp trong Word.';
      showStatus(`Đã xuất file "${result.filename}"${extraTip}`, 'ok');
    } catch (err) {
      showStatus(`Lỗi khi xuất Word: ${err && err.message ? err.message : String(err)}`, 'err');
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = origText;
      }
    }
  }

  async function runBatchWordExport(mode) {
    if (ns.state.isBatchExporting) return;
    if (
      !ns.state.currentData ||
      !Array.isArray(ns.state.currentData.questions) ||
      !ns.state.currentData.questions.length
    ) {
      showBatchStatus('Chưa có dữ liệu câu hỏi để xuất Word.', 'err');
      return;
    }
    if (!ns.word || typeof ns.word.exportBatchExamsToWord !== 'function') {
      showBatchStatus('Mô-đun xuất Word chưa sẵn sàng.', 'err');
      return;
    }

    const btnStu = $('btnBatchExportWordStudent');
    const btnSol = $('btnBatchExportWordSolution');
    const targetBtn = mode === 'solution' ? btnSol : btnStu;
    const origLabel = targetBtn ? targetBtn.innerHTML : '';

    if (btnStu) btnStu.disabled = true;
    if (btnSol) btnSol.disabled = true;
    if (targetBtn) targetBtn.innerHTML = '⏳ Đang tạo...';

    try {
      const variants = getOrCreateBatchVariants(false);
      const cfg = readConfig();
      const result = await ns.word.exportBatchExamsToWord(variants, cfg, mode);
      const extraTip =
        result.wordMathMode === 'mathtype'
          ? ' Công thức MathType OLE (MTEF v5) đã nhúng sẵn, nhấp đúp trong Word để sửa bằng MathType.'
          : ' Công thức Equation (OMML) chỉnh sửa trực tiếp trong Word.';
      showBatchStatus(`Đã tải "${result.filename}" (${result.count} mã đề).${extraTip}`, 'ok');
    } catch (err) {
      showBatchStatus(
        `Lỗi khi xuất Word bộ đề: ${err && err.message ? err.message : String(err)}`,
        'err',
      );
    } finally {
      if (btnStu) btnStu.disabled = false;
      if (btnSol) btnSol.disabled = false;
      if (targetBtn) targetBtn.innerHTML = origLabel;
    }
  }

  function bindBatchModal() {
    $('btnShuffle').addEventListener('click', openBatchModal);
    $('btnCloseBatchModal').addEventListener('click', closeBatchModal);
    $('batchShuffleModal').addEventListener('click', (e) => {
      if (e.target === $('batchShuffleModal')) closeBatchModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !$('batchShuffleModal').hidden) {
        closeBatchModal();
      }
    });

    $('inBatchCount').addEventListener('input', () => {
      updateBatchModalPreview();
      invalidateBatchCache();
    });
    $('inBatchStartCode').addEventListener('input', () => {
      updateBatchModalPreview();
      invalidateBatchCache();
    });
    [
      'chkBatchShuffleQ',
      'chkBatchShuffleMcq',
      'chkBatchShuffleMsq',
      'chkBatchRerollDynamic',
    ].forEach((id) => {
      const el = $(id);
      if (el) el.addEventListener('change', invalidateBatchCache);
    });

    $('btnBatchPrintStudent').addEventListener('click', () => runBatchVectorPrint('student'));
    $('btnBatchPrintSolution').addEventListener('click', () => runBatchVectorPrint('solution'));
    $('btnBatchDownloadExcel').addEventListener('click', runBatchExcelDownload);
    $('btnBatchExportWordStudent').addEventListener('click', () => runBatchWordExport('student'));
    $('btnBatchExportWordSolution').addEventListener('click', () => runBatchWordExport('solution'));
    $('selBatchWordMathMode').addEventListener('change', (e) => {
      setWordMathMode(e.target.value, true);
    });
    $('btnBatchReshuffle').addEventListener('click', () => {
      const variants = getOrCreateBatchVariants(true);
      const codes = variants.map((v) => v.code).join(', ');
      showBatchStatus(`Đã trộn bộ đề mới gồm ${variants.length} mã đề: ${codes}.`, 'ok');
    });

    $('btnShuffleSingleQuick').addEventListener('click', () => {
      if (ns.state.isBatchExporting) return;
      if (!ns.store.shuffleCurrentExam()) return;
      const codeEl = $('inCode');
      if (!isNaN(parseInt(codeEl.value, 10))) {
        codeEl.value = parseInt(codeEl.value, 10) + 1;
      }
      invalidateBatchCache();
      render(true);
      closeBatchModal();
    });

    $('btnGenerateBatchZip').addEventListener('click', runBatchZipExport);
  }

  function init() {
    applySavedSettings();
    bindTabs();
    bindDropzone();
    bindBatchModal();

    // Theme picker (loads theme preset into custom style controls)
    $('themeGrid').addEventListener('click', (e) => {
      const card = e.target.closest('.theme-card');
      if (!card) return;
      document.querySelectorAll('.theme-card').forEach((c) => c.classList.remove('active'));
      card.classList.add('active');
      const val = card.dataset.val;
      ns.state.theme = val;
      const preset = THEME_PRESETS[val];
      if (preset) {
        $('inAccentColor').value = preset.accent;
        $('selPageBorder').value = preset.border;
        $('chkFillPart').checked = preset.fillPart;
        $('selFillQuestion').value = preset.fillQ;
      }
      render(false);
    });

    // Quick color presets
    $('colorPresets').addEventListener('click', (e) => {
      const dot = e.target.closest('.color-dot');
      if (!dot) return;
      $('inAccentColor').value = dot.dataset.color;
      render(false);
    });

    // JSON editor line numbers, dirty tracking & Ctrl+S shortcut
    const jsonInput = $('jsonInput');
    jsonInput.addEventListener('input', () => {
      updateLineNumbers();
      setJsonDirty(true);
    });
    jsonInput.addEventListener('scroll', () => {
      $('jsonGutter').scrollTop = jsonInput.scrollTop;
    });
    jsonInput.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        saveJsonToLaptop();
      }
    });

    // JSON actions
    $('btnRender').addEventListener('click', () => parseAndLoad(jsonInput.value));
    $('btnSample').addEventListener('click', () => {
      const pretty = JSON.stringify(ns.SAMPLE_JSON, null, 2);
      jsonInput.value = pretty;
      updateLineNumbers();
      parseAndLoad(pretty, { markClean: true });
    });
    $('btnFormatJson').addEventListener('click', () => {
      parseAndLoad(jsonInput.value, { autoFormat: true });
    });
    $('btnSaveJson').addEventListener('click', saveJsonToLaptop);

    // Exam tools
    $('btnRedrawDynamic').addEventListener('click', () => {
      invalidateBatchCache();
      render(true);
    });

    // Export & Print
    $('btnPrintSidebar').addEventListener('click', () => window.print());
    $('btnExportWord').addEventListener('click', runSingleWordExport);
    document.querySelectorAll('input[name="wordMathMode"]').forEach((radio) => {
      radio.addEventListener('change', () => setWordMathMode(radio.value, true));
    });

    // Zoom & sidebar toggle
    $('btnZoomOut').addEventListener('click', () => setZoom(ns.state.zoom - 0.1));
    $('btnZoomIn').addEventListener('click', () => setZoom(ns.state.zoom + 0.1));
    $('btnZoomReset').addEventListener('click', () => setZoom(1));
    $('btnToggleSidebar').addEventListener('click', () => {
      $('workspace').classList.toggle('sidebar-collapsed');
    });

    // Live reactivity for settings (do not re-roll dynamic numbers on cosmetic edits)
    CONTROL_IDS.forEach((id) => {
      const el = $(id);
      if (el) el.addEventListener('input', () => render(false));
    });

    // Load sample on startup after KaTeX scripts are ready
    setTimeout(() => $('btnSample').click(), 180);
  }

  window.addEventListener('DOMContentLoaded', init);
})((window.ExamPDF = window.ExamPDF || {}));

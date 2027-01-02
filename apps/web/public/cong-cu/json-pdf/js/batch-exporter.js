(function (ns) {
  'use strict';

  const PDF_QUALITY_PRESETS = {
    compact: { scale: 1.45, jpegQuality: 0.72 },
    balanced: { scale: 1.7, jpegQuality: 0.8 },
    high: { scale: 2.0, jpegQuality: 0.88 },
  };

  function shuffleArray(a) {
    const arr = [...a];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function generateExamCodes(startCodeRaw, count) {
    const n = Math.max(1, Math.min(50, parseInt(count, 10) || 4));
    const raw = String(startCodeRaw || '').trim() || '101';
    const codes = [];

    // Case 1: Pure digits (e.g. "101", "001") -> preserve zero padding
    if (/^\d+$/.test(raw)) {
      const startNum = parseInt(raw, 10);
      const padLen = raw.length;
      for (let i = 0; i < n; i++) {
        codes.push(String(startNum + i).padStart(padLen, '0'));
      }
      return codes;
    }

    // Case 2: Prefix + trailing digits (e.g. "DE01", "M101")
    const match = raw.match(/^(.*?)(\d+)$/);
    if (match) {
      const prefix = match[1];
      const numStr = match[2];
      const startNum = parseInt(numStr, 10);
      const padLen = numStr.length;
      for (let i = 0; i < n; i++) {
        codes.push(prefix + String(startNum + i).padStart(padLen, '0'));
      }
      return codes;
    }

    // Case 3: Pure text (e.g. "TOAN") -> "TOAN-1", "TOAN-2", ...
    for (let i = 0; i < n; i++) {
      codes.push(`${raw}-${i + 1}`);
    }
    return codes;
  }

  function shuffleMcqOptions(q) {
    const keys = ['A', 'B', 'C', 'D'];
    const shuffled = shuffleArray([
      { k: 'A', v: q.option_a },
      { k: 'B', v: q.option_b },
      { k: 'C', v: q.option_c },
      { k: 'D', v: q.option_d },
    ]);
    const orig = String(q.correct_option || '')
      .trim()
      .toUpperCase();
    const idx = shuffled.findIndex((o) => o.k === orig);
    return {
      ...q,
      option_a: shuffled[0].v,
      option_b: shuffled[1].v,
      option_c: shuffled[2].v,
      option_d: shuffled[3].v,
      correct_option: idx >= 0 ? keys[idx] : q.correct_option,
    };
  }

  function shuffleMsqOptions(q) {
    const keys = ['A', 'B', 'C', 'D'];
    const shuffled = shuffleArray([
      { k: 'A', v: q.option_a },
      { k: 'B', v: q.option_b },
      { k: 'C', v: q.option_c },
      { k: 'D', v: q.option_d },
    ]);
    const origSet = new Set(
      String(q.correct_option || '')
        .toUpperCase()
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    );
    const newCorrect = [];
    shuffled.forEach((item, idx) => {
      if (origSet.has(item.k)) newCorrect.push(keys[idx]);
    });
    return {
      ...q,
      option_a: shuffled[0].v,
      option_b: shuffled[1].v,
      option_c: shuffled[2].v,
      option_d: shuffled[3].v,
      correct_option: newCorrect.join(','),
    };
  }

  function createShuffledVariants(rawQuestions, resolvedQuestions, options) {
    const codes = generateExamCodes(options.startCode, options.count);
    const variants = [];

    codes.forEach((code) => {
      const baseList = options.rerollDynamic
        ? rawQuestions.map((q) => ns.engine.resolveDynamicQuestion({ ...q }))
        : resolvedQuestions.map((q) => ({ ...q }));

      const origGroups = ns.engine.groupQuestions(baseList);

      // Attach original 1-based index within each part before shuffling
      const tagOrig = (arr) => arr.map((q, idx) => ({ ...q, _origPartIndex: idx + 1 }));

      let mcq = tagOrig(origGroups.mcq);
      let msq = tagOrig(origGroups.msq);
      let sa = tagOrig(origGroups.sa);
      let tl = tagOrig(origGroups.tl);

      if (options.shuffleQuestions) {
        mcq = shuffleArray(mcq);
        msq = shuffleArray(msq);
        sa = shuffleArray(sa);
        tl = shuffleArray(tl);
      }

      if (options.shuffleMcqOptions) {
        mcq = mcq.map(shuffleMcqOptions);
      }

      if (options.shuffleMsqOptions) {
        msq = msq.map(shuffleMsqOptions);
      }

      const questions = [...mcq, ...msq, ...sa, ...tl];
      variants.push({
        code,
        questions,
        groups: { mcq, msq, sa, tl },
      });
    });

    return variants;
  }

  function sanitizeSheetName(name) {
    return String(name || 'Sheet')
      .replace(/[:\\/?*[\]]/g, '_')
      .slice(0, 31);
  }

  function buildAnswerExcelBlob(variants, baseCfg) {
    if (typeof window.XLSX === 'undefined') {
      throw new Error('Thư viện SheetJS (XLSX) chưa được tải. Vui lòng kiểm tra kết nối mạng.');
    }

    const XLSX = window.XLSX;
    const wb = XLSX.utils.book_new();
    const { formatMsqAns } = ns.engine;

    const firstGroups = variants[0]?.groups || { mcq: [], msq: [], sa: [], tl: [] };
    const codeListStr = variants.map((v) => v.code).join(', ');

    // Sheet 1: Tong_Hop_Dap_An
    const summaryRows = [
      [`BẢNG ĐÁP ÁN TỔNG HỢP - ${baseCfg.title || 'ĐỀ THI'}`],
      [`${baseCfg.subject || ''} | Số lượng đề: ${variants.length} | Các mã đề: ${codeListStr}`],
      [],
      ['Phần', 'Câu', ...variants.map((v) => `Mã đề ${v.code}`)],
    ];

    for (let i = 0; i < firstGroups.mcq.length; i++) {
      summaryRows.push([
        'Phần I (TN)',
        `Câu ${i + 1}`,
        ...variants.map((v) =>
          String(v.groups.mcq[i]?.correct_option || '')
            .trim()
            .toUpperCase(),
        ),
      ]);
    }

    for (let i = 0; i < firstGroups.msq.length; i++) {
      summaryRows.push([
        'Phần II (Đ/S)',
        `Câu ${i + 1}`,
        ...variants.map((v) => formatMsqAns(v.groups.msq[i]?.correct_option)),
      ]);
    }

    for (let i = 0; i < firstGroups.sa.length; i++) {
      summaryRows.push([
        'Phần III (TLN)',
        `Câu ${i + 1}`,
        ...variants.map((v) => String(v.groups.sa[i]?.correct_option || '').trim()),
      ]);
    }

    for (let i = 0; i < firstGroups.tl.length; i++) {
      summaryRows.push(['Phần IV (TL)', `Câu ${i + 1}`, ...variants.map(() => 'Tự luận')]);
    }

    const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
    const colWidths = [{ wch: 16 }, { wch: 10 }];
    const hasMsq = firstGroups.msq.length > 0;
    variants.forEach(() => colWidths.push({ wch: hasMsq ? 24 : 14 }));
    wsSummary['!cols'] = colWidths;
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Tong_Hop_Dap_An');

    // Detail sheets: per code if <= 20 exams, otherwise one consolidated detail sheet
    if (variants.length <= 20) {
      const usedNames = new Set(['Tong_Hop_Dap_An']);
      variants.forEach((v, idx) => {
        const rows = [
          [`ĐÁP ÁN CHI TIẾT - MÃ ĐỀ ${v.code}`],
          [`${baseCfg.title || ''} | ${baseCfg.subject || ''}`],
          [],
          ['Phần', 'Câu', 'Đáp án', 'Câu gốc'],
        ];

        v.groups.mcq.forEach((q, i) => {
          rows.push([
            'Phần I (TN)',
            `Câu ${i + 1}`,
            String(q.correct_option || '')
              .trim()
              .toUpperCase(),
            `Câu ${q._origPartIndex}`,
          ]);
        });
        v.groups.msq.forEach((q, i) => {
          rows.push([
            'Phần II (Đ/S)',
            `Câu ${i + 1}`,
            formatMsqAns(q.correct_option),
            `Câu ${q._origPartIndex}`,
          ]);
        });
        v.groups.sa.forEach((q, i) => {
          rows.push([
            'Phần III (TLN)',
            `Câu ${i + 1}`,
            String(q.correct_option || '').trim(),
            `Câu ${q._origPartIndex}`,
          ]);
        });
        v.groups.tl.forEach((q, i) => {
          rows.push(['Phần IV (TL)', `Câu ${i + 1}`, 'Tự luận', `Câu ${q._origPartIndex}`]);
        });

        const ws = XLSX.utils.aoa_to_sheet(rows);
        ws['!cols'] = [{ wch: 16 }, { wch: 10 }, { wch: 26 }, { wch: 12 }];

        let sheetName = sanitizeSheetName(`Ma_${v.code}`);
        if (usedNames.has(sheetName)) {
          sheetName = sanitizeSheetName(`Ma_${v.code}_${idx + 1}`);
        }
        usedNames.add(sheetName);
        XLSX.utils.book_append_sheet(wb, ws, sheetName);
      });
    } else {
      const detailRows = [['Mã đề', 'Phần', 'Câu', 'Đáp án', 'Câu gốc']];
      variants.forEach((v) => {
        v.groups.mcq.forEach((q, i) => {
          detailRows.push([
            v.code,
            'Phần I (TN)',
            `Câu ${i + 1}`,
            String(q.correct_option || '')
              .trim()
              .toUpperCase(),
            `Câu ${q._origPartIndex}`,
          ]);
        });
        v.groups.msq.forEach((q, i) => {
          detailRows.push([
            v.code,
            'Phần II (Đ/S)',
            `Câu ${i + 1}`,
            formatMsqAns(q.correct_option),
            `Câu ${q._origPartIndex}`,
          ]);
        });
        v.groups.sa.forEach((q, i) => {
          detailRows.push([
            v.code,
            'Phần III (TLN)',
            `Câu ${i + 1}`,
            String(q.correct_option || '').trim(),
            `Câu ${q._origPartIndex}`,
          ]);
        });
        v.groups.tl.forEach((q, i) => {
          detailRows.push([
            v.code,
            'Phần IV (TL)',
            `Câu ${i + 1}`,
            'Tự luận',
            `Câu ${q._origPartIndex}`,
          ]);
        });
      });
      const wsDetail = XLSX.utils.aoa_to_sheet(detailRows);
      wsDetail['!cols'] = [{ wch: 12 }, { wch: 16 }, { wch: 10 }, { wch: 26 }, { wch: 12 }];
      XLSX.utils.book_append_sheet(wb, wsDetail, 'Chi_Tiet_Tung_Ma');
    }

    const wbOut = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    return new Blob([wbOut], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
  }

  function cloneSheetAppearance(targetEl) {
    const src = document.getElementById('examSheet');
    if (!src) return;
    ['data-theme', 'data-frame', 'data-fill-part', 'data-fill-q'].forEach((attr) => {
      const val = src.getAttribute(attr);
      if (val !== null) targetEl.setAttribute(attr, val);
    });
    const customVars = [
      '--t-accent',
      '--t-accent-light',
      '--t-border-color',
      '--t-part-border',
      '--t-qnum-color',
      '--t-header-bg',
      '--t-header-color',
    ];
    customVars.forEach((prop) => {
      const val = src.style.getPropertyValue(prop);
      if (val) targetEl.style.setProperty(prop, val);
    });
  }

  function getOuterHeight(el) {
    const rect = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    const mt = parseFloat(cs.marginTop) || 0;
    const mb = parseFloat(cs.marginBottom) || 0;
    return rect.height + mt + mb;
  }

  function nextFrame() {
    return new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }

  function waitForImages(rootEl, timeoutMs = 3000) {
    const imgs = Array.from(rootEl.querySelectorAll('img'));
    if (!imgs.length) return Promise.resolve();

    const perImg = imgs.map(
      (img) =>
        new Promise((resolve) => {
          const finish = () => {
            if (typeof img.decode === 'function') {
              img.decode().then(resolve, resolve);
            } else {
              resolve();
            }
          };
          if (img.complete) {
            finish();
          } else {
            img.addEventListener('load', finish, { once: true });
            img.addEventListener('error', resolve, { once: true });
          }
        }),
    );

    return Promise.race([
      Promise.all(perImg),
      new Promise((resolve) => setTimeout(resolve, timeoutMs)),
    ]);
  }

  function normalizeSvgsForCanvas(rootEl) {
    if (!rootEl) return;
    const svgs = rootEl.querySelectorAll('svg');
    svgs.forEach((svg) => {
      if (svg.closest('.katex')) return;

      if (!svg.getAttribute('xmlns')) {
        svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      }

      if (svg.classList.contains('wm-svg')) {
        const rect = svg.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const w = Math.ceil(rect.width);
          const h = Math.ceil(rect.height);
          svg.setAttribute('width', String(w));
          svg.setAttribute('height', String(h));
          svg.style.width = `${w}px`;
          svg.style.height = `${h}px`;
        }
        return;
      }

      // Ensure viewBox exists so scaling never crops content
      if (!svg.getAttribute('viewBox')) {
        const attrW = parseFloat(svg.getAttribute('width'));
        const attrH = parseFloat(svg.getAttribute('height'));
        if (attrW > 0 && attrH > 0) {
          svg.setAttribute('viewBox', `0 0 ${attrW} ${attrH}`);
        } else {
          try {
            const bb = svg.getBBox();
            if (bb && bb.width > 0 && bb.height > 0) {
              const pad = 2;
              svg.setAttribute(
                'viewBox',
                `${bb.x - pad} ${bb.y - pad} ${bb.width + pad * 2} ${bb.height + pad * 2}`,
              );
            }
          } catch {
            /* ignore hidden/empty svg */
          }
        }
      }

      if (!svg.getAttribute('preserveAspectRatio')) {
        svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      }

      // Lock explicit pixel width/height matching rendered CSS box so html2canvas never clips to 300x150
      const rect = svg.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const w = Math.ceil(rect.width);
        const h = Math.ceil(rect.height);
        svg.setAttribute('width', String(w));
        svg.setAttribute('height', String(h));
        svg.style.width = `${w}px`;
        svg.style.height = `${h}px`;
      }
    });
  }

  function renderMathInNode(el) {
    if (typeof window.renderMathInElement === 'function') {
      window.renderMathInElement(el, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '$', right: '$', display: false },
          { left: '\\(', right: '\\)', display: false },
          { left: '\\[', right: '\\]', display: true },
        ],
        preProcess: (math) =>
          String(math).replace(/\\(lim|limsup|liminf)(?![a-zA-Z])(?=\s*_)/g, '\\$1\\limits'),
        output: 'html',
        throwOnError: false,
      });
    }
  }

  async function buildMultiExamPdfBlob(
    variants,
    baseCfg,
    mode,
    onProgress,
    pdfQuality = 'compact',
  ) {
    if (typeof window.html2canvas === 'undefined' || !window.jspdf || !window.jspdf.jsPDF) {
      throw new Error(
        'Thư viện html2canvas hoặc jsPDF chưa được tải. Vui lòng kiểm tra kết nối mạng.',
      );
    }

    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
        /* ignore */
      }
    }

    const preset = PDF_QUALITY_PRESETS[pdfQuality] || PDF_QUALITY_PRESETS.compact;
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
      putOnlyUsedFonts: true,
    });
    let totalPdfPagesAdded = 0;

    const stage = document.createElement('div');
    stage.className = 'batch-export-stage';
    document.body.appendChild(stage);

    const { buildWatermarkHtml, buildExamBodyHtml, escapeHtml } = ns.renderer;

    try {
      for (let vIdx = 0; vIdx < variants.length; vIdx++) {
        const variant = variants[vIdx];
        const examCfg = { ...baseCfg, code: variant.code, mode };
        const wmHtml = buildWatermarkHtml(examCfg);
        const { bodyHtml } = buildExamBodyHtml(variant.questions, examCfg);

        // 1. Measure all top-level blocks in an offscreen A4-width sheet
        const measureSheet = document.createElement('article');
        measureSheet.className = 'exam-sheet export-measure-sheet';
        cloneSheetAppearance(measureSheet);
        measureSheet.innerHTML = `<div class="print-wrapper">${bodyHtml}</div>`;
        stage.appendChild(measureSheet);

        renderMathInNode(measureSheet);
        await waitForImages(measureSheet);
        if (ns.renderer && typeof ns.renderer.adjustMcqMediaLayout === 'function') {
          ns.renderer.adjustMcqMediaLayout(measureSheet);
        }
        await nextFrame();
        normalizeSvgsForCanvas(measureSheet);
        await nextFrame();

        const sheetRect = measureSheet.getBoundingClientRect();
        const pxPerMm = sheetRect.width / 210;
        const a4HeightPx = 297 * pxPerMm;
        const cs = getComputedStyle(measureSheet);
        const padTop = parseFloat(cs.paddingTop) || 0;
        const padBottom = parseFloat(cs.paddingBottom) || 0;

        // Measure actual running header & footer height to prevent bottom clipping
        let headerReservePx = 0;
        let footerReservePx = 0;
        if (examCfg.showRunHF) {
          const probeHeader = document.createElement('div');
          probeHeader.className = 'running-header export-run-header';
          probeHeader.innerHTML = `<span>${escapeHtml(examCfg.title)}</span><span>${escapeHtml(examCfg.runHeader)}</span>`;
          const probeFooter = document.createElement('div');
          probeFooter.className = 'running-footer export-run-footer';
          probeFooter.innerHTML = `<span>${escapeHtml(examCfg.runFooter)}</span><span><strong>Mã đề ${escapeHtml(variant.code)} - 99/99</strong></span>`;
          measureSheet.querySelector('.print-wrapper').append(probeHeader, probeFooter);
          headerReservePx = Math.max(9.5 * pxPerMm, getOuterHeight(probeHeader));
          footerReservePx = Math.max(9.5 * pxPerMm, getOuterHeight(probeFooter));
          probeHeader.remove();
          probeFooter.remove();
        }
        const safetyPx = 12;

        const maxFirstPageH = Math.max(
          200,
          a4HeightPx - padTop - padBottom - footerReservePx - safetyPx,
        );
        const maxNextPageH = Math.max(
          200,
          a4HeightPx - padTop - padBottom - headerReservePx - footerReservePx - safetyPx,
        );

        const wrapper = measureSheet.querySelector('.print-wrapper');
        const blocks = Array.from(wrapper.children);
        const heights = blocks.map(getOuterHeight);

        // 2. Pack blocks into A4 pages for THIS exam (each exam always starts on its own page 1)
        const pages = [[]];
        let curH = 0;
        let curMaxH = maxFirstPageH;

        for (let i = 0; i < blocks.length; i++) {
          const el = blocks[i];
          const h = heights[i];

          const isForceBreak = el.classList.contains('answer-key-section');
          // Avoid orphan part heading at the bottom of a page
          const isPartHeading = el.classList.contains('part-heading');
          const nextH = isPartHeading && i + 1 < blocks.length ? heights[i + 1] : 0;
          const neededH = isPartHeading ? h + nextH : h;

          if (pages[pages.length - 1].length > 0 && (isForceBreak || curH + neededH > curMaxH)) {
            pages.push([]);
            curH = 0;
            curMaxH = maxNextPageH;
          }

          pages[pages.length - 1].push(el);
          curH += h;
        }

        // 3. Render and capture each A4 page of this exam
        for (let pIdx = 0; pIdx < pages.length; pIdx++) {
          const pageEl = document.createElement('article');
          pageEl.className = 'exam-sheet export-a4-page';
          cloneSheetAppearance(pageEl);

          const runHeaderHtml =
            examCfg.showRunHF && pIdx > 0
              ? `<div class="running-header export-run-header"><span>${escapeHtml(examCfg.title)}</span><span>${escapeHtml(examCfg.runHeader)}</span></div>`
              : '';

          const runFooterHtml = examCfg.showRunHF
            ? `<div class="running-footer export-run-footer"><span>${escapeHtml(examCfg.runFooter)}</span><span><strong>Mã đề ${escapeHtml(variant.code)} - ${pIdx + 1}/${pages.length}</strong></span></div>`
            : '';

          pageEl.innerHTML = `
            <div class="page-frame"></div>
            ${wmHtml}
            <div class="print-wrapper export-page-wrapper">
              ${runHeaderHtml}
              <div class="export-page-content"></div>
              ${runFooterHtml}
            </div>
          `;

          const contentSlot = pageEl.querySelector('.export-page-content');
          pages[pIdx].forEach((node) => contentSlot.appendChild(node));

          stage.appendChild(pageEl);
          await nextFrame();
          normalizeSvgsForCanvas(pageEl);
          await nextFrame();

          const canvas = await window.html2canvas(pageEl, {
            scale: preset.scale,
            useCORS: true,
            allowTaint: true,
            backgroundColor: '#ffffff',
            logging: false,
            width: pageEl.offsetWidth,
            height: pageEl.offsetHeight,
          });

          const imgData = canvas.toDataURL('image/jpeg', preset.jpegQuality);

          if (totalPdfPagesAdded > 0) {
            pdf.addPage('a4', 'portrait');
          }
          pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
          canvas.width = 0;
          canvas.height = 0;
          totalPdfPagesAdded++;

          pageEl.remove();

          if (typeof onProgress === 'function') {
            const frac = (vIdx + (pIdx + 1) / pages.length) / variants.length;
            onProgress(frac, vIdx + 1, variants.length, variant.code);
          }

          await new Promise((r) => setTimeout(r, 0));
        }

        measureSheet.remove();
      }
    } finally {
      stage.remove();
    }

    return {
      blob: pdf.output('blob'),
      pageCount: totalPdfPagesAdded,
    };
  }

  async function buildSingleExamPdf(resolvedQuestions, cfg, onProgress) {
    const variant = {
      code: cfg.code || '101',
      questions: resolvedQuestions,
    };
    return buildMultiExamPdfBlob([variant], cfg, cfg.mode || 'student', (frac) => {
      if (typeof onProgress === 'function') {
        onProgress(Math.round(frac * 100));
      }
    });
  }

  function triggerBlobDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  async function prepareAndPrintBatchVector(variants, baseCfg, mode) {
    const stage = document.getElementById('batchPrintStage');
    if (!stage) {
      throw new Error('Không tìm thấy vùng in vector batchPrintStage.');
    }
    if (!Array.isArray(variants) || !variants.length) {
      throw new Error('Chưa có bộ đề đã trộn để in.');
    }

    const {
      buildWatermarkHtml,
      buildExamBodyHtml,
      updateBatchPrintPageStyle,
      updatePrintPageStyle,
      adjustMcqMediaLayout,
    } = ns.renderer;

    cloneSheetAppearance(stage);
    const wmHtml = buildWatermarkHtml(baseCfg);
    const sectionsHtml = variants
      .map((variant, idx) => {
        const examCfg = { ...baseCfg, code: variant.code, mode };
        const { bodyHtml } = buildExamBodyHtml(variant.questions, examCfg);
        return `<section class="batch-print-exam print-wrapper" data-batch-idx="${idx}">${bodyHtml}</section>`;
      })
      .join('');

    stage.innerHTML = `<div class="page-frame"></div>${wmHtml}${sectionsHtml}`;

    renderMathInNode(stage);
    await waitForImages(stage);
    if (typeof adjustMcqMediaLayout === 'function') {
      adjustMcqMediaLayout(stage);
    }
    if (typeof updateBatchPrintPageStyle === 'function') {
      updateBatchPrintPageStyle(variants, baseCfg);
    }

    const cleanup = () => {
      document.body.classList.remove('is-batch-printing');
      stage.innerHTML = '';
      if (typeof updatePrintPageStyle === 'function') {
        updatePrintPageStyle(baseCfg);
      }
    };

    window.addEventListener('afterprint', cleanup, { once: true });
    document.body.classList.add('is-batch-printing');
    await nextFrame();
    window.print();
  }

  async function exportBatchZip(
    rawQuestions,
    resolvedQuestions,
    baseCfg,
    options,
    onProgress,
    prebuiltVariants = null,
  ) {
    if (typeof window.JSZip === 'undefined') {
      throw new Error('Thư viện JSZip chưa được tải. Vui lòng kiểm tra kết nối mạng.');
    }

    const report = (pct, text) => {
      if (typeof onProgress === 'function') {
        onProgress(Math.min(100, Math.max(0, Math.round(pct))), text);
      }
    };

    const count = Math.max(1, Math.min(50, parseInt(options.count, 10) || 4));
    const pdfQuality = options.pdfQuality || 'compact';

    let variants;
    if (Array.isArray(prebuiltVariants) && prebuiltVariants.length) {
      variants = prebuiltVariants;
      report(2, `Đang sử dụng bộ ${variants.length} mã đề đã trộn...`);
    } else {
      report(2, `Đang trộn ${count} mã đề thi...`);
      variants = createShuffledVariants(rawQuestions, resolvedQuestions, { ...options, count });
    }

    // 1. PDF Đề thi phát học sinh (student mode)
    const studentPdfRes = await buildMultiExamPdfBlob(
      variants,
      baseCfg,
      'student',
      (frac, curIdx, total, code) => {
        report(
          5 + frac * 43,
          `Đang tạo PDF đề thi học sinh (${curIdx}/${total} — Mã đề ${code})...`,
        );
      },
      pdfQuality,
    );

    // 2. PDF Đề thi có lời giải chi tiết (solution mode)
    const solutionPdfRes = await buildMultiExamPdfBlob(
      variants,
      baseCfg,
      'solution',
      (frac, curIdx, total, code) => {
        report(
          48 + frac * 42,
          `Đang tạo PDF lời giải chi tiết (${curIdx}/${total} — Mã đề ${code})...`,
        );
      },
      pdfQuality,
    );

    // 3. Excel đáp án N đề trộn
    report(91, `Đang tạo file Excel đáp án ${variants.length} đề...`);
    const excelBlob = buildAnswerExcelBlob(variants, baseCfg);

    // 4. Nén chung vào file ZIP
    report(94, 'Đang nén các file vào gói ZIP...');
    const zip = new window.JSZip();
    zip.file(`De_thi_tron_${variants.length}_de.pdf`, studentPdfRes.blob);
    zip.file(`De_thi_loi_giai_${variants.length}_de.pdf`, solutionPdfRes.blob);
    zip.file(`Dap_an_${variants.length}_de.xlsx`, excelBlob);

    const zipBlob = await zip.generateAsync(
      { type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } },
      (meta) => {
        report(94 + (meta.percent / 100) * 6, `Đang nén ZIP (${Math.round(meta.percent)}%)...`);
      },
    );

    const firstCode = variants[0].code;
    const lastCode = variants[variants.length - 1].code;
    const codeSpan = variants.length === 1 ? firstCode : `${firstCode}-${lastCode}`;
    const zipFileName = `Bo_${variants.length}_De_Thi_Tron_${codeSpan}.zip`;

    triggerBlobDownload(zipBlob, zipFileName);
    report(100, `Hoàn tất! Đã tải xuống "${zipFileName}".`);

    return {
      zipFileName,
      codes: variants.map((v) => v.code),
    };
  }

  ns.batch = {
    PDF_QUALITY_PRESETS,
    generateExamCodes,
    createShuffledVariants,
    buildAnswerExcelBlob,
    buildMultiExamPdfBlob,
    buildSingleExamPdf,
    prepareAndPrintBatchVector,
    triggerBlobDownload,
    exportBatchZip,
  };
})((window.ExamPDF = window.ExamPDF || {}));

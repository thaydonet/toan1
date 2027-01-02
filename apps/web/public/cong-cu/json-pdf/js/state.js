(function (ns) {
  'use strict';

  const STORAGE_KEY = 'exampdf_studio_settings_v1';

  const state = {
    currentData: null,
    resolvedQuestions: [],
    zoom: 1,
    theme: 'texpage',
    batchCache: null,
  };

  function shuffleArray(a) {
    const arr = [...a];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function shuffleCurrentExam() {
    if (!state.currentData || !Array.isArray(state.currentData.questions)) return false;

    state.currentData.questions = shuffleArray(state.currentData.questions).map((q) => {
      if ((q.type || '').toLowerCase() !== 'mcq') return q;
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
    });
    return true;
  }

  function saveSettings(settingsObj) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settingsObj));
    } catch {
      // Ignore storage quota / private mode errors
    }
  }

  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  ns.state = state;
  ns.store = {
    shuffleCurrentExam,
    saveSettings,
    loadSettings,
  };
})((window.ExamPDF = window.ExamPDF || {}));

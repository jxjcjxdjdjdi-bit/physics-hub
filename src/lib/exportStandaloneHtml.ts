import {
  EXAM_TESTS,
  PHYSICS_TEMPLATES,
  PROGRAM_TOPICS,
  SECTIONS,
} from './database';
import { ALL_TRAINER_TASKS } from './tasksLoader';
import { PROCESS_NOTES } from '../data/processNotes';

/**
 * Генерує повністю автономний однофайловий index.html (CSS + JS + дані всередині, без бекенду),
 * який працює напряму з файлової системи користувача з усіма 6 функціями включно з Тренажером.
 */
export function buildStandaloneIndexHtml(): string {
  const payload = JSON.stringify({
    sections: SECTIONS,
    tests: EXAM_TESTS,
    topics: PROGRAM_TOPICS,
    templates: PHYSICS_TEMPLATES,
    tasks: ALL_TRAINER_TASKS,
    processNotes: PROCESS_NOTES,
  }).replace(/</g, '\\u003c');

  return `<!doctype html>
<html lang="uk">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>НМТ Фізика · Аналізатор шаблонів 2007–2026</title>
<style>
  :root {
    --bg: #f6f7f9;
    --card: #ffffff;
    --border: #e2e6ec;
    --ink: #0f172a;
    --ink-2: #475569;
    --ink-3: #64748b;
    --cobalt: #1d4ed8;
    --cobalt-soft: #eff6ff;
    --emerald: #047857;
    --emerald-soft: #ecfdf5;
    --amber: #b45309;
    --amber-soft: #fffbeb;
    --crimson: #b91c1c;
    --crimson-soft: #fef2f2;
    --mono: "JetBrains Mono", ui-monospace, SFMono-Regular, Consolas, monospace;
    --sans: "Manrope", "Plus Jakarta Sans", system-ui, -apple-system, sans-serif;
  }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: var(--sans); background: var(--bg); color: var(--ink); line-height: 1.5; }
  .mono { font-family: var(--mono); font-variant-numeric: tabular-nums; }
  header { position: sticky; top: 0; z-index: 20; background: #fff; border-bottom: 1px solid var(--border); }
  .header-in { max-width: 1280px; margin: 0 auto; padding: 0 24px; height: 64px; display: flex; align-items: center; justify-content: space-between; gap: 24px; }
  .brand { display: flex; align-items: baseline; gap: 10px; white-space: nowrap; }
  .brand strong { font-size: 16px; letter-spacing: -0.02em; }
  .brand span { font-size: 13px; color: var(--ink-3); }
  nav { display: flex; gap: 4px; height: 100%; align-items: center; }
  .tab { height: 100%; padding: 0 14px; border: 0; background: transparent; font: 600 14px var(--sans); color: var(--ink-2); cursor: pointer; border-bottom: 2px solid transparent; white-space: nowrap; }
  .tab.active { color: var(--cobalt); border-bottom-color: var(--cobalt); }
  .btn { padding: 8px 14px; border-radius: 8px; border: 1px solid var(--border); background: #fff; color: var(--ink); font: 600 13px var(--sans); cursor: pointer; white-space: nowrap; }
  .btn:hover { background: #f8fafc; }
  .btn-primary { background: var(--cobalt); color: #fff; border-color: var(--cobalt); }
  .btn-primary:hover { background: #1e40af; }
  .btn-emerald { background: var(--emerald); color: #fff; border-color: var(--emerald); }
  .wrap { max-width: 1280px; margin: 0 auto; padding: 28px 24px 64px; }
  .card { background: var(--card); border: 1px solid var(--border); border-radius: 12px; padding: 20px; }
  .kpi-strip { display: grid; grid-template-columns: repeat(5, minmax(0,1fr)); background: #fff; border: 1px solid var(--border); border-radius: 12px; overflow: hidden; margin-bottom: 24px; }
  .kpi { padding: 18px 20px; border-right: 1px solid var(--border); }
  .kpi:last-child { border-right: 0; }
  .kpi-label { font-size: 12px; font-weight: 600; color: var(--ink-3); text-transform: uppercase; letter-spacing: 0.04em; }
  .kpi-val { font-size: 26px; font-weight: 700; margin-top: 6px; }
  .kpi-sub { font-size: 12px; color: var(--ink-2); margin-top: 2px; }
  .grid-2 { display: grid; grid-template-columns: 1.75fr 1fr; gap: 20px; margin-bottom: 24px; }
  .h2 { margin: 0 0 4px; font-size: 18px; font-weight: 700; letter-spacing: -0.015em; }
  .muted { color: var(--ink-3); font-size: 13px; }
  .controls { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 16px; align-items: center; }
  input[type="search"], select { padding: 8px 12px; border: 1px solid var(--border); border-radius: 8px; background: #fff; font: 500 13px var(--sans); color: var(--ink); }
  input[type="search"] { min-width: 240px; flex: 1; }
  table { width: 100%; border-collapse: collapse; }
  th, td { text-align: left; padding: 10px 12px; border-bottom: 1px solid var(--border); font-size: 13px; vertical-align: top; }
  th { font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: var(--ink-3); font-weight: 700; background: #fafbfc; }
  tr:hover td { background: #fafbfc; }
  .badge { display: inline-flex; align-items: center; gap: 5px; font-size: 12px; font-weight: 600; padding: 2px 8px; border-radius: 6px; white-space: nowrap; }
  .b-em { background: var(--emerald-soft); color: var(--emerald); }
  .b-am { background: var(--amber-soft); color: var(--amber); }
  .b-cr { background: var(--crimson-soft); color: var(--crimson); }
  .b-cb { background: var(--cobalt-soft); color: var(--cobalt); }
  .bar-bg { height: 8px; background: #e2e8f0; border-radius: 99px; overflow: hidden; margin-top: 6px; }
  .bar-fg { height: 100%; background: var(--cobalt); border-radius: 99px; }
  .tpl-card { border: 1px solid var(--border); border-radius: 10px; background: #fff; padding: 16px; margin-bottom: 12px; }
  .tpl-head { display: flex; justify-content: space-between; gap: 12px; align-items: flex-start; cursor: pointer; }
  .tpl-body { margin-top: 14px; padding-top: 14px; border-top: 1px solid var(--border); }
  .trick-box { background: var(--amber-soft); border: 1px solid #fcd34d; border-radius: 8px; padding: 12px 14px; margin: 10px 0; }
  .ref-box { background: #f8fafc; border: 1px solid var(--border); border-radius: 8px; padding: 10px 14px; margin: 10px 0; font-size: 13px; }
  .dec-list { display: flex; flex-wrap: wrap; gap: 6px 12px; font-size: 12px; color: var(--ink-2); }
  .trends-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; margin-bottom: 20px; }
  .trend-card { display: flex; flex-direction: column; justify-content: space-between; }
  .trend-kicker { display: flex; align-items: center; justify-content: space-between; font-size: 11.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--ink-3); }
  .trend-val { font-size: 30px; font-weight: 700; line-height: 1.15; letter-spacing: -0.02em; color: var(--ink); }
  .trend-link { background: transparent; border: 0; padding: 0; text-align: left; font: 600 14px var(--sans); color: var(--ink); cursor: pointer; display: inline-flex; align-items: baseline; gap: 6px; margin-top: 10px; }
  .trend-link:hover { color: var(--cobalt); }
  .trend-list { margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--border); }
  .trend-list-hd { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--ink-3); margin-bottom: 6px; }
  .trend-item { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 5px 0; border-bottom: 1px solid #f1f5f9; font-size: 12.5px; }
  .trend-item:last-child { border-bottom: 0; }
  .trend-item-btn { background: transparent; border: 0; padding: 0; text-align: left; font: 500 12.5px var(--sans); color: var(--ink-2); cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 230px; }
  .trend-item-btn:hover { color: var(--cobalt); }
  .seg-group { display: inline-flex; border: 1px solid var(--border); border-radius: 8px; padding: 2px; background: #f8fafc; }
  .seg-btn { border: 0; background: transparent; border-radius: 6px; padding: 6px 12px; font: 600 12px var(--sans); color: var(--ink-2); cursor: pointer; }
  .seg-btn.active { background: #fff; color: var(--ink); box-shadow: 0 1px 2px rgba(15,23,42,0.06); }
  .seg-btn.active.hard { color: var(--amber); }
  .slot-btn { display: inline-flex; align-items: center; gap: 6px; padding: 4px 9px; border-radius: 6px; border: 1px solid var(--border); background: #fff; color: var(--ink-2); font: 500 12px var(--sans); cursor: pointer; }
  .slot-btn:hover { border-color: var(--cobalt); color: var(--cobalt); }
  .slot-title { max-width: 250px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .matrix-hard td { background: #fffdf5; }
  .sec-bar { height: 10px; border-radius: 99px; background: #f1f5f9; overflow: hidden; display: flex; }
  .sec-dot { width: 8px; height: 8px; border-radius: 99px; display: inline-block; flex-shrink: 0; }
  .opt-btn { width: 100%; min-height: 46px; padding: 11px 14px; border-radius: 10px; border: 1px solid var(--border); background: #fff; text-align: left; font: 500 14px var(--sans); color: var(--ink); cursor: pointer; display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 8px; }
  .opt-btn:hover:not(:disabled) { border-color: var(--cobalt); background: #f8fbff; }
  .opt-btn.ok { border-color: var(--emerald); background: var(--emerald-soft); color: #064e3b; }
  .opt-btn.bad { border-color: var(--crimson); background: var(--crimson-soft); color: #7f1d1d; }
  .opt-let { width: 26px; height: 26px; border-radius: 7px; background: #f1f5f9; border: 1px solid var(--border); display: inline-flex; align-items: center; justify-content: center; font-weight: 700; font-size: 12px; flex-shrink: 0; }
  .math-inline { font-family: "Times New Roman", Georgia, serif; font-size: 1em; line-height: inherit; vertical-align: baseline; white-space: nowrap; }
  .math-display { display: block; text-align: center; font-family: "Times New Roman", Georgia, serif; font-size: 1.08em; padding: 8px 10px; margin: 6px 0; background: #f8fafc; border-radius: 6px; overflow-x: auto; }
  .math-frac { display: inline-flex; flex-direction: column; align-items: center; vertical-align: middle; line-height: 1.05; margin: 0 2px; font-size: 0.86em; }
  .math-frac > span:first-child { border-bottom: 1px solid currentColor; padding: 0 3px 1px; }
  .math-frac > span:last-child { padding: 1px 3px 0; }
  .dec-jump { display: inline-flex; align-items: center; gap: 5px; padding: 5px 9px; border-radius: 7px; border: 1px solid var(--border); background: #fff; color: var(--ink-2); font: 500 12px var(--sans); cursor: pointer; text-align: left; }
  .dec-jump:hover { border-color: var(--cobalt); background: #f8fbff; color: var(--cobalt); }
  .slot-strip { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 12px; }
  .q-pill { min-width: 38px; min-height: 38px; padding: 4px 8px; border-radius: 8px; border: 1px solid var(--border); background: #fff; font: 600 12px var(--mono); color: var(--ink-2); cursor: pointer; }
  .q-pill.cur { outline: 2px solid var(--cobalt); outline-offset: 1px; font-weight: 700; }
  .q-pill.ok { background: var(--emerald-soft); border-color: #34d399; color: #065f46; }
  .q-pill.bad { background: var(--crimson-soft); border-color: #f87171; color: #991b1b; }
  .diagram-box { border: 1px solid var(--border); border-radius: 10px; background: #fff; padding: 10px; margin: 12px 0 16px; }
  .diagram-box img { width: 100%; max-width: 560px; height: auto; display: block; margin: 0 auto; }
  .modal-backdrop { position: fixed; inset: 0; z-index: 60; background: rgba(15,23,42,0.45); display: flex; align-items: center; justify-content: center; padding: 16px; }
  .modal-card { width: 100%; max-width: 680px; max-height: 86vh; overflow-y: auto; background: #fff; border: 1px solid var(--border); border-radius: 14px; padding: 20px; box-shadow: 0 20px 50px rgba(15,23,42,0.18); }
  .tbl-wrap { overflow-x: auto; width: 100%; }
  .hidden { display: none !important; }
  @media (max-width: 960px) {
    .kpi-strip { grid-template-columns: repeat(2, 1fr); }
    .grid-2, .trends-grid { grid-template-columns: 1fr; }
    .header-in { flex-wrap: wrap; height: auto; padding: 12px 16px; gap: 10px; }
    nav { overflow-x: auto; width: 100%; }
    .tab { min-height: 44px; }
  }
  @media (max-width: 640px) {
    .wrap { padding: 18px 14px 48px; }
    .card { padding: 15px; }
    .kpi { padding: 14px; }
    .kpi-val { font-size: 22px; }
    .btn { min-height: 42px; }
    nav { display: grid; grid-template-columns: repeat(3, 1fr); overflow-x: visible; }
    .tab { min-height: 40px; padding: 8px 6px; font-size: 12.5px; text-align: center; }
    input[type="search"] { min-width: 0; width: 100%; }
  }
</style>
</head>
<body>
<header>
  <div class="header-in">
    <div class="brand"><strong>НМТ Фізика</strong><span>· Шаблони 2007–2026</span></div>
    <nav>
      <button class="tab active" data-tab="overview">Огляд</button>
      <button class="tab" data-tab="trainer">Тренажер</button>
      <button class="tab" data-tab="tracker">Трекери</button>
      <button class="tab" data-tab="templates">Шаблони</button>
      <button class="tab" data-tab="program">Програма</button>
      <button class="tab" data-tab="trends">Тренди</button>
    </nav>
    <div style="display:flex;gap:8px;">
      <button class="btn" id="btn-export-json">Експорт JSON</button>
      <button class="btn" id="btn-import-json">Імпорт JSON</button>
      <input type="file" id="file-import" accept="application/json" class="hidden" />
    </div>
  </div>
</header>

<main class="wrap">
  <section id="view-overview"></section>
  <section id="view-trainer" class="hidden"></section>
  <section id="view-tracker" class="hidden"></section>
  <section id="view-templates" class="hidden"></section>
  <section id="view-program" class="hidden"></section>
  <section id="view-trends" class="hidden"></section>
</main>

<script id="nmt-data" type="application/json">${payload}</script>
<script>
(function() {
  const DATA = JSON.parse(document.getElementById('nmt-data').textContent);
  const KEY = 'nmt_physics_standalone_v1';
  const testMap = new Map(DATA.tests.map(t => [t.id, new Set()]));
  const testById = new Map(DATA.tests.map(t => [t.id, t]));
  const tplById = new Map(DATA.templates.map(t => [t.id, t]));
  const secById = new Map(DATA.sections.map(s => [s.id, s]));
  DATA.templates.forEach(tpl => tpl.decorations.forEach(d => {
    if (testMap.has(d.testId)) testMap.get(d.testId).add(tpl.id);
  }));

  let state = { completed: new Set(), learned: new Set() };
  let trainerState = { score: 0, streak: 0, bestStreak: 0, totalAnswered: 0, totalCorrect: 0, solvedTaskIds: [], templateStats: {}, variantAnswers: {} };
  const TR_KEY = 'nmt_physics_standalone_trainer_v1';
  const tgCloud = (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.CloudStorage) || null;
  if (window.Telegram && window.Telegram.WebApp) {
    try { window.Telegram.WebApp.ready(); window.Telegram.WebApp.expand(); } catch (e) {}
  }
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw);
      state.completed = new Set((p.completedTestIds || []).filter(id => testById.has(id)));
      state.learned = new Set((p.learnedTemplateIds || []).filter(id => tplById.has(id)));
    }
    const rawTr = localStorage.getItem(TR_KEY);
    if (rawTr) trainerState = Object.assign(trainerState, JSON.parse(rawTr));
    if (!trainerState.variantAnswers) trainerState.variantAnswers = {};
  } catch (e) {}

  let activeTab = 'overview';
  let trackerMode = 'greedy';
  let tplFilter = { q: '', sec: 'all', status: 'all', alg: 'all' };
  let expandedTpl = new Set();
  let progFilter = { sec: 'all', status: 'all' };
  let trendState = { year: null, mode: 'all', sec: 'all', showExtra: false };
  let trainerUi = { mode: 'smart_gaps', sec: 'all', testId: (DATA.tests[0] && DATA.tests[0].id) || '2026_1', slotKey: null, activeTaskId: null, selectedOpt: null, lastPts: 0, showAnn: true, hintTplId: null };
  const SEC_ORDER = ['mechanics', 'molecular', 'electro', 'waves_optics', 'quantum_relativity'];
  const SEC_COLORS = { mechanics: '#1D4ED8', molecular: '#D97706', electro: '#047857', waves_optics: '#7C3AED', quantum_relativity: '#DC2626' };

  function save() {
    const payloadStr = JSON.stringify({
      version: 1,
      completedTestIds: [...state.completed],
      learnedTemplateIds: [...state.learned],
      updatedAt: new Date().toISOString()
    });
    localStorage.setItem(KEY, payloadStr);
    if (tgCloud && payloadStr.length <= 4096) {
      try { tgCloud.setItem('nmt_phy_progress_v1', payloadStr); } catch (e) {}
    }
  }

  function saveTrainer() {
    const trStr = JSON.stringify(trainerState);
    localStorage.setItem(TR_KEY, trStr);
    if (tgCloud && trStr.length <= 4096) {
      try { tgCloud.setItem('nmt_phy_trainer_v1', trStr); } catch (e) {}
    }
  }

  function esc(s) {
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  function texToHtml(tex) {
    let s = String(tex || '');
    s = s.replace(/\\\\text\\{([^{}]*)\\}/g, '$1');
    s = s.replace(/\\\\mathrm\\{([^{}]*)\\}/g, '$1');
    s = s.replace(/\\\\operatorname\\{([^{}]*)\\}/g, '$1');
    s = s.replace(/\\\\overline\\{([^{}]+)\\}/g, '<span style="text-decoration:overline;">$1</span>');
    const symbols = [
      [/\\\\Delta/g, 'Δ'], [/\\\\Sigma/g, 'Σ'], [/\\\\sum/g, '∑'], [/\\\\Gamma/g, 'Γ'],
      [/\\\\alpha/g, 'α'], [/\\\\beta/g, 'β'], [/\\\\gamma/g, 'γ'],
      [/\\\\delta/g, 'δ'], [/\\\\varepsilon/g, 'ε'], [/\\\\eta/g, 'η'], [/\\\\theta/g, 'θ'],
      [/\\\\lambda/g, 'λ'], [/\\\\mu/g, 'μ'], [/\\\\nu/g, 'ν'], [/\\\\pi/g, 'π'],
      [/\\\\rho/g, 'ρ'], [/\\\\sigma/g, 'σ'], [/\\\\tau/g, 'τ'], [/\\\\varphi/g, 'φ'],
      [/\\\\phi/g, 'φ'], [/\\\\omega/g, 'ω'], [/\\\\Omega/g, 'Ω'], [/\\\\Phi/g, 'Φ'],
      [/\\\\cdot/g, '·'], [/\\\\times/g, '×'], [/\\\\pm/g, '±'], [/\\\\approx/g, '≈'],
      [/\\\\le/g, '≤'], [/\\\\ge/g, '≥'], [/\\\\ne/g, '≠'], [/\\\\implies/g, '⇒'],
      [/\\\\Rightarrow/g, '⇒'], [/\\\\leftrightarrow/g, '↔'], [/\\\\to/g, '→'],
      [/\\\\uparrow/g, '↑'], [/\\\\downarrow/g, '↓'], [/\\\\circ/g, '°'], [/\\\\degree/g, '°'],
      [/\\\\sim/g, '∼'], [/\\%/g, '%'], [/\\\\min/g, 'min'],
      [/\\\\vec\\{([^{}]+)\\}/g, '$1\u20D7'], [/\\\\left\\(/g, '('], [/\\\\right\\)/g, ')']
    ];
    for (let i = 0; i < symbols.length; i++) {
      s = s.replace(symbols[i][0], symbols[i][1]);
    }
    s = s.replace(/\\{\\\\sin\\}/g, 'sin').replace(/\\\\sin/g, 'sin').replace(/\\\\cos/g, 'cos').replace(/\\\\tan/g, 'tg').replace(/\\\\ln/g, 'ln').replace(/\\\\lg/g, 'lg').replace(/\\\\log/g, 'log').replace(/\\\\const/g, 'const');
    s = s.replace(/\\{,\\}/g, ',');
    for (let pass = 0; pass < 3; pass++) {
      s = s.replace(/\\\\frac\\{([^{}]+)\\}\\{([^{}]+)\\}/g, '<span class="math-frac"><span>$1</span><span>$2</span></span>');
      s = s.replace(/\\\\sqrt\\{([^{}]+)\\}/g, '√($1)');
    }
    s = s.replace(/\\^\\{([^{}]+)\\}/g, '<sup>$1</sup>').replace(/\\^([0-9a-zA-Z°+-])/g, '<sup>$1</sup>');
    s = s.replace(/_\\{([^{}]+)\\}/g, '<sub>$1</sub>').replace(/_([0-9a-zA-Z])/g, '<sub>$1</sub>');
    s = s.replace(/[{}]/g, '');
    return s;
  }

  function fmtMath(str) {
    const raw = String(str || '');
    let out = '';
    let i = 0;
    let txtStart = 0;
    while (i < raw.length) {
      if (raw[i] === '$' && raw[i + 1] === '$') {
        const end = raw.indexOf('$$', i + 2);
        if (end !== -1 && end > i + 2) {
          if (i > txtStart) out += esc(raw.slice(txtStart, i));
          out += '<span class="math-display">' + texToHtml(esc(raw.slice(i + 2, end))) + '</span>';
          i = end + 2; txtStart = i; continue;
        }
      }
      if (raw[i] === '$') {
        let end = -1;
        for (let j = i + 1; j < raw.length; j++) {
          if (raw[j] === '\\\\' && j + 1 < raw.length) { j++; continue; }
          if (raw[j] === '$') { end = j; break; }
        }
        if (end !== -1 && end > i + 1) {
          const inner = raw.slice(i + 1, end);
          if (inner[0] !== ' ' && inner[inner.length - 1] !== ' ') {
            if (i > txtStart) out += esc(raw.slice(txtStart, i));
            out += '<span class="math-inline">' + texToHtml(esc(inner)) + '</span>';
            i = end + 1; txtStart = i; continue;
          }
        }
      }
      i++;
    }
    if (txtStart < raw.length) out += esc(raw.slice(txtStart));
    return out;
  }

  function getCovered() {
    const set = new Set();
    state.completed.forEach(id => (testMap.get(id) || []).forEach(tid => set.add(tid)));
    return set;
  }

  function greedyCmp(a, b) {
    if (b.newCount !== a.newCount) return b.newCount - a.newCount;
    if (b.trickCount !== a.trickCount) return b.trickCount - a.trickCount;
    if (b.test.year !== a.test.year) return b.test.year - a.test.year;
    return a.test.totalQuestions - b.test.totalQuestions;
  }

  function forecast() {
    const covered = getCovered();
    const baseline = covered.size;
    const rem = new Set(DATA.tests.filter(t => !state.completed.has(t.id)).map(t => t.id));
    const steps = [];
    let sat = 0;
    while (rem.size) {
      let best = null;
      rem.forEach(id => {
        const test = testById.get(id);
        const ids = [...(testMap.get(id) || [])].filter(tid => !covered.has(tid));
        const trickCount = ids.filter(tid => tplById.get(tid).mathTrick).length;
        const c = { test, ids, newCount: ids.length, trickCount };
        if (!best || greedyCmp(c, best) < 0) best = c;
      });
      if (!best) break;
      rem.delete(best.test.id);
      best.ids.forEach(tid => covered.add(tid));
      const step = steps.length + 1;
      steps.push({ step, test: best.test, ids: best.ids, newCount: best.newCount, cum: covered.size, pct: Math.round(covered.size / DATA.templates.length * 1000) / 10 });
      if (best.newCount > 0) sat = step;
    }
    return { baseline, total: DATA.templates.length, sat, steps };
  }

  function auditProgram() {
    return DATA.topics.map(topic => {
      const m = DATA.templates.filter(t => t.topicIds.includes(topic.id));
      const apps = m.reduce((s, t) => s + t.decorations.length, 0);
      const status = (m.length === 0 || topic.blindSpot || Boolean(topic.blindSpotReason)) ? 'blind_spot' : (apps <= 2 ? 'partial' : 'covered');
      return { topic, m, apps, status };
    });
  }

  function emptySecCounts() {
    return { mechanics: 0, molecular: 0, electro: 0, waves_optics: 0, quantum_relativity: 0 };
  }

  function resolveYear(testId) {
    const t = testById.get(testId);
    if (t) return t.year;
    return parseInt(String(testId).split('_')[0] || '0', 10) || 0;
  }

  function computeTrends() {
    const tplYears = new Map();
    const hibernations = [];
    DATA.templates.forEach(tpl => {
      const byY = new Map();
      tpl.decorations.forEach(d => {
        const y = resolveYear(d.testId);
        if (!y) return;
        if (!byY.has(y)) byY.set(y, []);
        byY.get(y).push({ qNum: d.qNum, dec: d.decoration.trim() });
      });
      const years = [...byY.keys()].sort((a, b) => a - b);
      tplYears.set(tpl.id, years);
      if (years.length >= 2) {
        let bestGap = 0, fromY = years[0], toY = years[1];
        for (let i = 1; i < years.length; i++) {
          const g = years[i] - years[i - 1];
          if (g > bestGap || (g === bestGap && years[i] > toY)) {
            bestGap = g; fromY = years[i - 1]; toY = years[i];
          }
        }
        if (bestGap > 0) {
          hibernations.push({
            id: tpl.id, title: tpl.title, sec: tpl.section, gap: bestGap,
            fromYear: fromY, toYear: toY,
            fromDec: (byY.get(fromY)[0] || {}).dec || '—',
            toDec: (byY.get(toY)[0] || {}).dec || '—',
            apps: tpl.decorations.length
          });
        }
      }
    });
    hibernations.sort((a, b) => b.gap - a.gap || b.toYear - a.toYear || a.id.localeCompare(b.id));

    const masking = DATA.templates.map(tpl => {
      const u = new Map();
      tpl.decorations.forEach(d => {
        const tr = d.decoration.trim(), k = tr.toLowerCase();
        if (k && !u.has(k)) u.set(k, tr);
      });
      return { id: tpl.id, title: tpl.title, sec: tpl.section, uniq: u.size, apps: tpl.decorations.length, samples: [...u.values()].slice(0, 6) };
    }).sort((a, b) => b.uniq - a.uniq || b.apps - a.apps || a.id.localeCompare(b.id));

    const nmtTests = DATA.tests.filter(t => t.year >= 2023).sort((a, b) => b.year - a.year || a.testNumber - b.testNumber);
    const nmtIds = new Set(nmtTests.map(t => t.id));
    const ghostsByTest = new Map(nmtTests.map(t => [t.id, 0]));
    const ghostInst = [];
    DATA.templates.forEach(tpl => {
      const years = tplYears.get(tpl.id) || [];
      tpl.decorations.forEach(d => {
        if (!nmtIds.has(d.testId)) return;
        const test = testById.get(d.testId);
        if (!test) return;
        let prevY = -1;
        for (let i = 0; i < years.length; i++) {
          if (years[i] < test.year) prevY = years[i]; else break;
        }
        if (prevY === -1) return;
        const gap = test.year - prevY;
        if (gap > 5) {
          ghostsByTest.set(test.id, (ghostsByTest.get(test.id) || 0) + 1);
          ghostInst.push({ id: tpl.id, title: tpl.title, sec: tpl.section, testId: test.id, year: test.year, qNum: d.qNum, prevYear: prevY, gap: gap, dec: d.decoration.trim() });
        }
      });
    });
    ghostInst.sort((a, b) => b.gap - a.gap || b.year - a.year || a.qNum - b.qNum || a.id.localeCompare(b.id));
    const testsWithGhosts = [...ghostsByTest.values()].filter(c => c > 0).length;
    const avgGhosts = nmtTests.length ? Math.round((ghostInst.length / nmtTests.length) * 100) / 100 : 0;

    const byYearTests = new Map();
    DATA.tests.forEach(t => {
      if (!byYearTests.has(t.year)) byYearTests.set(t.year, []);
      byYearTests.get(t.year).push(t);
    });
    const secByTest = new Map();
    DATA.templates.forEach(tpl => tpl.decorations.forEach(d => {
      if (!secByTest.has(d.testId)) secByTest.set(d.testId, []);
      secByTest.get(d.testId).push(tpl.section);
    }));
    const yearEvo = [...byYearTests.keys()].sort((a, b) => a - b).map(year => {
      const list = byYearTests.get(year) || [];
      const counts = emptySecCounts();
      list.forEach(t => (secByTest.get(t.id) || []).forEach(s => { counts[s] += 1; }));
      const total = SEC_ORDER.reduce((sum, s) => sum + counts[s], 0);
      const shares = emptySecCounts();
      if (total > 0) SEC_ORDER.forEach(s => { shares[s] = Math.round((counts[s] / total) * 1000) / 10; });
      return { year, examType: list.some(t => t.examType === 'NMT') ? 'NMT' : 'ZNO', testsCount: list.length, total, counts, shares };
    });

    const slotMap = new Map();
    DATA.templates.forEach(tpl => tpl.decorations.forEach(d => {
      if (!nmtIds.has(d.testId)) return;
      if (!slotMap.has(d.qNum)) slotMap.set(d.qNum, []);
      slotMap.get(d.qNum).push({ tpl, dec: d.decoration.trim() });
    }));
    function buildRow(qNum) {
      const entries = slotMap.get(qNum) || [];
      const sc = emptySecCounts();
      const agg = new Map();
      entries.forEach(e => {
        sc[e.tpl.section] += 1;
        if (!agg.has(e.tpl.id)) agg.set(e.tpl.id, { id: e.tpl.id, title: e.tpl.title, sec: e.tpl.section, count: 0, ex: new Set() });
        const item = agg.get(e.tpl.id);
        item.count += 1;
        if (e.dec) item.ex.add(e.dec);
      });
      let dom = null, best = 0;
      SEC_ORDER.forEach(s => { if (sc[s] > best) { best = sc[s]; dom = s; } });
      const tpls = [...agg.values()].map(x => ({ id: x.id, title: x.title, sec: x.sec, count: x.count, ex: [...x.ex].slice(0, 4) }))
        .sort((a, b) => b.count - a.count || a.title.localeCompare(b.title));
      return { qNum, isHard: qNum >= 15 && qNum <= 20, total: entries.length, dom, sc, tpls };
    }
    const matrix = Array.from({ length: 20 }, (_, i) => buildRow(i + 1));
    const extra = [...slotMap.keys()].filter(q => q >= 21).sort((a, b) => a - b).map(buildRow);

    return {
      topHib: hibernations.slice(0, 5),
      topMask: masking.slice(0, 5),
      ghosts: { nmtCount: nmtTests.length, total: ghostInst.length, avg: avgGhosts, withGhosts: testsWithGhosts, inst: ghostInst },
      yearEvo, matrix, extra
    };
  }

  function buildEvolutionSvg(evo, activeYear) {
    const W = 1040, H = 292, pL = 44, pR = 16, pT = 30, pB = 42;
    const plotW = W - pL - pR, plotH = H - pT - pB;
    const n = Math.max(1, evo.length);
    const slotW = plotW / n, barW = Math.min(34, slotW * 0.66);
    const grid = [0, 25, 50, 75, 100].map(pct => {
      const y = pT + plotH * (1 - pct / 100);
      return '<line x1="' + pL + '" y1="' + y.toFixed(1) + '" x2="' + (W - pR) + '" y2="' + y.toFixed(1) + '" stroke="#E2E6EC"' + (pct ? ' stroke-dasharray="3 3"' : '') + '/>' +
        '<text x="' + (pL - 8) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end" font-size="11" fill="#64748B" font-family="monospace">' + pct + '%</text>';
    }).join('');
    const nmtIdx = evo.findIndex(y => y.examType === 'NMT');
    let divider = '';
    if (nmtIdx > 0) {
      const tx = pL + nmtIdx * slotW;
      divider = '<line x1="' + tx.toFixed(1) + '" y1="' + (pT - 12) + '" x2="' + tx.toFixed(1) + '" y2="' + (pT + plotH) + '" stroke="#0F172A" stroke-width="1.25" stroke-dasharray="4 4"/>' +
        '<text x="' + (tx - 8).toFixed(1) + '" y="' + (pT - 16) + '" text-anchor="end" font-size="11" font-weight="600" fill="#475569">ЗНО (2007–2021)</text>' +
        '<text x="' + (tx + 8).toFixed(1) + '" y="' + (pT - 16) + '" text-anchor="start" font-size="11" font-weight="700" fill="#1D4ED8">НМТ (2023–2026)</text>';
    }
    const bars = evo.map((yr, idx) => {
      const cx = pL + idx * slotW + slotW / 2, bx = cx - barW / 2;
      const sel = activeYear === yr.year;
      let yCur = pT + plotH;
      const segs = SEC_ORDER.map(s => {
        const c = yr.counts[s];
        if (!c || yr.total === 0) return '';
        const h = (c / yr.total) * plotH;
        yCur -= h;
        return '<rect x="' + bx.toFixed(1) + '" y="' + yCur.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + Math.max(1, h).toFixed(1) + '" fill="' + SEC_COLORS[s] + '" opacity="' + (sel ? '1' : '0.88') + '"><title>' + yr.year + ' (' + yr.examType + ') · ' + esc(secById.get(s).shortLabel) + ': ' + c + ' із ' + yr.total + ' (' + yr.shares[s] + '%)</title></rect>';
      }).join('');
      const frame = sel ? '<rect x="' + (bx - 2).toFixed(1) + '" y="' + (pT - 2) + '" width="' + (barW + 4).toFixed(1) + '" height="' + (plotH + 4) + '" fill="none" stroke="#0F172A" stroke-width="1.75" rx="3"/>' : '';
      const lblColor = sel ? '#0F172A' : (yr.examType === 'NMT' ? '#1D4ED8' : '#64748B');
      return '<g style="cursor:pointer;" data-year="' + yr.year + '"><rect x="' + (pL + idx * slotW).toFixed(1) + '" y="' + pT + '" width="' + slotW.toFixed(1) + '" height="' + (plotH + 28) + '" fill="transparent"/>' + segs + frame +
        '<text x="' + cx.toFixed(1) + '" y="' + (pT + plotH + 18) + '" text-anchor="middle" font-size="11" font-weight="' + (sel ? '700' : '500') + '" fill="' + lblColor + '" font-family="monospace">' + yr.year + '</text></g>';
    }).join('');
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;min-width:780px;height:auto;display:block;user-select:none;">' + grid + divider + bars + '</svg>';
  }

  function buildSvg(fc) {
    const W = 720, H = 260, pL = 44, pR = 20, pT = 20, pB = 42;
    const pts = [{ step: 0, cum: fc.baseline, newCount: 0, label: 'Старт' }, ...fc.steps.map(s => ({ step: s.step, cum: s.cum, newCount: s.newCount, label: s.test.shortTitle }))];
    const maxS = Math.max(1, pts.length - 1);
    const x = i => pL + (i / maxS) * (W - pL - pR);
    const y = v => H - pB - (v / fc.total) * (H - pT - pB);
    const maxNew = Math.max(1, ...fc.steps.map(s => s.newCount));
    const bw = Math.max(8, ((W - pL - pR) / maxS) * 0.56);
    const line = pts.map((p, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ',' + y(p.cum).toFixed(1)).join(' ');
    const bars = fc.steps.map(s => {
      const bh = (s.newCount / maxNew) * (H - pT - pB) * 0.45;
      return '<rect x="' + (x(s.step) - bw/2).toFixed(1) + '" y="' + (H - pB - bh).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + bh.toFixed(1) + '" rx="3" fill="' + (s.newCount > 0 ? '#bfdbfe' : '#e2e8f0') + '"><title>' + esc(s.test.title) + ': +' + s.newCount + ' нових</title></rect>';
    }).join('');
    const dots = pts.map(p => '<circle cx="' + x(p.step).toFixed(1) + '" cy="' + y(p.cum).toFixed(1) + '" r="3.5" fill="' + (p.step === fc.sat && fc.sat > 0 ? '#047857' : '#1d4ed8') + '"><title>' + esc(p.label) + ': ' + p.cum + '/' + fc.total + ' (' + (p.newCount ? '+' + p.newCount : '0') + ')</title></circle>').join('');
    const grid = [0, 25, 50, 75, 100].map(pct => {
      const val = Math.round(fc.total * pct / 100);
      return '<line x1="' + pL + '" y1="' + y(val).toFixed(1) + '" x2="' + (W - pR) + '" y2="' + y(val).toFixed(1) + '" stroke="#e2e8f0" stroke-dasharray="3 3"/><text x="' + (pL - 8) + '" y="' + (y(val) + 4).toFixed(1) + '" text-anchor="end" font-size="11" fill="#64748b" font-family="monospace">' + val + '</text>';
    }).join('');
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:auto;display:block;">' + grid + bars + '<path d="' + line + '" fill="none" stroke="#1d4ed8" stroke-width="2.5" />' + dots + '<text x="' + pL + '" y="' + (H - 12) + '" font-size="11" fill="#64748b">Крок 0</text><text x="' + (W - pR) + '" y="' + (H - 12) + '" text-anchor="end" font-size="11" fill="#64748b">Крок ' + maxS + '</text></svg>';
  }

  function startVariant(testId, targetQNum, targetTplId) {
    trainerUi.mode = 'variant';
    trainerUi.testId = testId;
    trainerUi.slotKey = null;
    if (typeof targetQNum === 'number') {
      const slots = getVariantSlots(testId);
      const exact = targetTplId && slots.find(s => s.qNum === targetQNum && s.tpl.id === targetTplId);
      const byNum = slots.find(s => s.qNum === targetQNum);
      if (exact) trainerUi.slotKey = exact.slotKey;
      else if (byNum) trainerUi.slotKey = byNum.slotKey;
    }
    trainerUi.lastPts = 0;
    activeTab = 'trainer';
    renderAll();
  }

  function renderOverview() {
    const cov = getCovered();
    const fc = forecast();
    const audit = auditProgram();
    const tricks = DATA.templates.filter(t => t.mathTrick).length;
    const gaps = audit.filter(a => a.status === 'blind_spot').length;
    const rec = fc.steps[0];
    const secRows = DATA.sections.map(s => {
      const list = DATA.templates.filter(t => t.section === s.id);
      const c = list.filter(t => cov.has(t.id)).length;
      const pct = Math.round(c / list.length * 100);
      return '<div style="margin-bottom:12px;"><div style="display:flex;justify-content:space-between;font-size:13px;"><strong>' + esc(s.label) + '</strong><span class="mono">' + c + '/' + list.length + ' (' + pct + '%)</span></div><div class="bar-bg"><div class="bar-fg" style="width:' + pct + '%"></div></div></div>';
    }).join('');
    document.getElementById('view-overview').innerHTML =
      '<div class="kpi-strip">' +
        '<div class="kpi"><div class="kpi-label">Покрито шаблонів</div><div class="kpi-val mono">' + cov.size + '/' + DATA.templates.length + '</div><div class="kpi-sub">' + Math.round(cov.size / DATA.templates.length * 100) + '% від бази</div></div>' +
        '<div class="kpi"><div class="kpi-label">До насичення</div><div class="kpi-val mono">' + (fc.sat === 0 ? '0' : fc.sat) + '</div><div class="kpi-sub">тестів за greedy-планом</div></div>' +
        '<div class="kpi"><div class="kpi-label">Пройдено тестів</div><div class="kpi-val mono">' + state.completed.size + '/' + DATA.tests.length + '</div><div class="kpi-sub">Вивчено вручну: ' + state.learned.size + '</div></div>' +
        '<div class="kpi"><div class="kpi-label">Алгебраїчних містків</div><div class="kpi-val mono">' + tricks + '</div><div class="kpi-sub">поза готовим довідником</div></div>' +
        '<div class="kpi"><div class="kpi-label">Білі плями програми</div><div class="kpi-val mono">' + gaps + '</div><div class="kpi-sub">з ' + DATA.topics.length + ' підтем МОН</div></div>' +
      '</div>' +
      '<div class="grid-2">' +
        '<div class="card"><h2 class="h2">Крива насичення шаблонами</h2><div class="muted" style="margin-bottom:12px;">Синя лінія — сумарна кількість унікальних шаблонів; стовпчики — приріст нових шаблонів на кожному кроці.</div>' + buildSvg(fc) + '</div>' +
        '<div class="card"><h2 class="h2">Наступний рекомендований тест</h2>' +
          (rec ? '<div style="margin-top:12px;"><div style="font-size:16px;font-weight:700;">' + esc(rec.test.title) + '</div><div class="muted" style="margin:6px 0 12px;">Дасть <strong style="color:var(--cobalt);">+' + rec.newCount + '</strong> нових шаблонів · Прогноз покриття: <span class="mono">' + rec.pct + '%</span></div><div style="max-height:160px;overflow:auto;font-size:12px;color:var(--ink-2);margin-bottom:14px;">' + rec.ids.slice(0, 8).map(id => '• ' + esc(tplById.get(id).title)).join('<br>') + (rec.ids.length > 8 ? '<br>… ще ' + (rec.ids.length - 8) : '') + '</div><div style="display:flex;gap:8px;flex-wrap:wrap;"><button class="btn btn-primary" data-start-var="' + esc(rec.test.id) + '">Проходити тест</button><button class="btn" data-complete="' + esc(rec.test.id) + '">Позначити ✓</button></div></div>' : '<div class="muted" style="margin-top:12px;">Усі тести пройдено.</div>') +
        '</div>' +
      '</div>' +
      '<div class="card"><h2 class="h2" style="margin-bottom:14px;">Покриття за розділами фізики</h2>' + secRows + '</div>';
    document.querySelectorAll('[data-complete]').forEach(btn => btn.onclick = () => {
      state.completed.add(btn.getAttribute('data-complete'));
      save(); renderAll();
    });
    document.querySelectorAll('[data-start-var]').forEach(btn => btn.onclick = () => {
      startVariant(btn.getAttribute('data-start-var'));
    });
  }

  function renderTracker() {
    const fc = forecast();
    const rows = trackerMode === 'greedy'
      ? fc.steps.map(s => ({ test: s.test, step: s.step, newCount: s.newCount, cum: s.cum, pct: s.pct, done: false }))
      : DATA.tests.map(t => ({ test: t, step: '-', newCount: [...(testMap.get(t.id)||[])].filter(id => !getCovered().has(id)).length, cum: '-', pct: '-', done: state.completed.has(t.id) }));
    document.getElementById('view-tracker').innerHTML =
      '<div class="controls"><button class="btn ' + (trackerMode === 'greedy' ? 'btn-primary' : '') + '" id="mode-greedy">Жадібна черга</button><button class="btn ' + (trackerMode === 'all' ? 'btn-primary' : '') + '" id="mode-all">Усі ' + DATA.tests.length + ' тестів</button><button class="btn" id="btn-reset">Скинути прогрес</button></div>' +
      '<div class="card" style="padding:0;overflow:hidden;"><div class="tbl-wrap"><table><thead><tr><th>Крок</th><th>Тест</th><th>Рік / Тип</th><th>Шаблонів</th><th>Нових</th><th>Статус</th><th>Тренажер</th></tr></thead><tbody>' +
      rows.map(r => {
        const va = (trainerState.variantAnswers || {})[r.test.id];
        const vaCnt = va ? Object.keys(va).length : 0;
        return '<tr><td class="mono">' + r.step + '</td><td><strong>' + esc(r.test.title) + '</strong><div class="muted">' + r.test.totalQuestions + ' завдань · ' + r.test.pages + ' стор.</div></td><td class="mono">' + r.test.year + ' · ' + r.test.examType + '</td><td class="mono">' + (testMap.get(r.test.id)||new Set()).size + '</td><td class="mono">' + (r.done ? '—' : '+' + r.newCount) + '</td><td><label style="cursor:pointer;display:flex;align-items:center;gap:6px;"><input type="checkbox" data-check="' + esc(r.test.id) + '" ' + (state.completed.has(r.test.id) ? 'checked' : '') + ' /> ' + (state.completed.has(r.test.id) ? 'Пройдено' : 'Не пройдено') + '</label></td><td><button class="btn btn-primary" style="padding:6px 10px;font-size:12px;" data-launch-var="' + esc(r.test.id) + '">' + (vaCnt ? 'Далі (' + vaCnt + ')' : 'Проходити') + '</button></td></tr>';
      }).join('') +
      '</tbody></table></div></div>';
    document.getElementById('mode-greedy').onclick = () => { trackerMode = 'greedy'; renderTracker(); };
    document.getElementById('mode-all').onclick = () => { trackerMode = 'all'; renderTracker(); };
    document.getElementById('btn-reset').onclick = () => { if (confirm('Скинути весь збережений прогрес?')) { state.completed.clear(); state.learned.clear(); save(); renderAll(); } };
    document.querySelectorAll('[data-check]').forEach(cb => cb.onchange = () => {
      const id = cb.getAttribute('data-check');
      if (cb.checked) state.completed.add(id); else state.completed.delete(id);
      save(); renderAll();
    });
    document.querySelectorAll('[data-launch-var]').forEach(btn => btn.onclick = () => {
      startVariant(btn.getAttribute('data-launch-var'));
    });
  }

  function renderTemplates() {
    const cov = getCovered();
    const q = tplFilter.q.trim().toLowerCase();
    const list = DATA.templates.filter(t => {
      if (tplFilter.sec !== 'all' && t.section !== tplFilter.sec) return false;
      if (tplFilter.status === 'learned' && !state.learned.has(t.id)) return false;
      if (tplFilter.status === 'unlearned' && state.learned.has(t.id)) return false;
      if (tplFilter.status === 'covered' && !cov.has(t.id)) return false;
      if (tplFilter.alg === 'trick' && !t.mathTrick) return false;
      if (tplFilter.alg === 'direct' && t.mathTrick) return false;
      if (!q) return true;
      return [t.id, t.title, ...(t.refFormulas), ...(t.decorations.map(d => d.decoration)), t.mathTrick ? t.mathTrick.summary : ''].join(' ').toLowerCase().includes(q);
    });
    const el = document.getElementById('view-templates');
    el.innerHTML =
      '<div class="controls">' +
        '<input type="search" id="tpl-q" placeholder="Пошук шаблону, формули або декорації..." value="' + esc(tplFilter.q) + '" />' +
        '<select id="tpl-sec"><option value="all">Усі розділи</option>' + DATA.sections.map(s => '<option value="' + s.id + '"' + (tplFilter.sec === s.id ? ' selected' : '') + '>' + esc(s.shortLabel) + '</option>').join('') + '</select>' +
        '<select id="tpl-status"><option value="all">Усі статуси</option><option value="learned"' + (tplFilter.status==='learned'?' selected':'') + '>Вивчено</option><option value="unlearned"' + (tplFilter.status==='unlearned'?' selected':'') + '>Не вивчено</option><option value="covered"' + (tplFilter.status==='covered'?' selected':'') + '>Покрито тестами</option></select>' +
        '<select id="tpl-alg"><option value="all">Уся алгебра</option><option value="trick"' + (tplFilter.alg==='trick'?' selected':'') + '>Є алгебр. місток</option><option value="direct"' + (tplFilter.alg==='direct'?' selected':'') + '>Пряма формула</option></select>' +
        '<span class="muted mono">' + list.length + ' / ' + DATA.templates.length + '</span>' +
      '</div>' +
      list.map(t => {
        const open = expandedTpl.has(t.id);
        const isL = state.learned.has(t.id);
        return '<div class="tpl-card" id="tpl-' + esc(t.id) + '">' +
          '<div class="tpl-head" data-toggle="' + esc(t.id) + '">' +
            '<div><div class="muted mono">' + esc(t.id) + ' · ' + esc(secById.get(t.section).shortLabel) + ' · ' + t.decorations.length + ' появ</div><div style="font-size:15px;font-weight:700;margin-top:2px;">' + esc(t.title) + '</div></div>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;">' +
              (t.mathTrick ? '<span class="badge b-am">Алгебраїчний місток</span>' : '<span class="badge b-cb">Пряма формула</span>') +
              (isL ? '<span class="badge b-em">Вивчено</span>' : '') +
            '</div>' +
          '</div>' +
          (open ? '<div class="tpl-body">' +
            '<div class="ref-box"><strong>Формули з довідника НМТ:</strong> ' + t.refFormulas.map(f => '<span style="display:inline-block;margin:2px 6px 2px 0;padding:2px 7px;background:#fff;border:1px solid var(--border);border-radius:6px;">' + fmtMath(f) + '</span>').join('') + '</div>' +
            (t.mathTrick ? '<div class="trick-box"><strong>Алгебраїчний місток:</strong> ' + fmtMath(t.mathTrick.summary) + '<div style="margin-top:4px;font-size:13px;">' + fmtMath(t.mathTrick.derivation) + '</div></div>' : '') +
            ((DATA.processNotes && DATA.processNotes[t.id]) ? '<div class="ref-box" style="background:#eff6ff;border-color:#bfdbfe;"><strong style="color:var(--cobalt);">Суть фізичного процесу:</strong> ' + fmtMath(DATA.processNotes[t.id]) + '</div>' : '') +
            '<div style="margin:10px 0;"><strong>Алгоритм:</strong><ol style="margin:6px 0 0;padding-left:18px;font-size:13px;">' + t.steps.map(st => '<li>' + fmtMath(st) + '</li>').join('') + '</ol></div>' +
            '<div style="margin:10px 0;"><strong>Декорації у тестах:</strong><div class="dec-list" style="margin-top:6px;">' + t.decorations.map(d => '<button type="button" class="dec-jump" data-jump-test="' + esc(d.testId) + '" data-jump-q="' + d.qNum + '" data-jump-tpl="' + esc(t.id) + '" title="Відкрити запитання у тренажері"><span><b>' + esc(d.decoration) + '</b> (' + esc(testById.get(d.testId).shortTitle) + ', №' + d.qNum + ') ↗</span></button>').join('') + '</div></div>' +
            '<button class="btn ' + (isL ? 'btn-emerald' : '') + '" data-learn="' + esc(t.id) + '">' + (isL ? 'Позначено як вивчений' : 'Позначити як вивчений') + '</button>' +
          '</div>' : '') +
        '</div>';
      }).join('');
    document.getElementById('tpl-q').oninput = e => { tplFilter.q = e.target.value; renderTemplates(); document.getElementById('tpl-q').focus(); };
    document.getElementById('tpl-sec').onchange = e => { tplFilter.sec = e.target.value; renderTemplates(); };
    document.getElementById('tpl-status').onchange = e => { tplFilter.status = e.target.value; renderTemplates(); };
    document.getElementById('tpl-alg').onchange = e => { tplFilter.alg = e.target.value; renderTemplates(); };
    document.querySelectorAll('[data-toggle]').forEach(h => h.onclick = () => {
      const id = h.getAttribute('data-toggle');
      if (expandedTpl.has(id)) expandedTpl.delete(id); else expandedTpl.add(id);
      renderTemplates();
    });
    document.querySelectorAll('[data-jump-test]').forEach(b => b.onclick = e => {
      e.stopPropagation();
      startVariant(b.getAttribute('data-jump-test'), parseInt(b.getAttribute('data-jump-q'), 10), b.getAttribute('data-jump-tpl'));
    });
    document.querySelectorAll('[data-learn]').forEach(b => b.onclick = e => {
      e.stopPropagation();
      const id = b.getAttribute('data-learn');
      if (state.learned.has(id)) state.learned.delete(id); else state.learned.add(id);
      save(); renderAll();
    });
  }

  function renderProgram() {
    const items = auditProgram().filter(i => {
      if (progFilter.sec !== 'all' && i.topic.section !== progFilter.sec) return false;
      if (progFilter.status !== 'all' && i.status !== progFilter.status) return false;
      return true;
    });
    document.getElementById('view-program').innerHTML =
      '<div class="controls">' +
        '<select id="p-sec"><option value="all">Усі розділи</option>' + DATA.sections.map(s => '<option value="' + s.id + '"' + (progFilter.sec===s.id?' selected':'') + '>' + esc(s.shortLabel) + '</option>').join('') + '</select>' +
        '<select id="p-st"><option value="all">Усі теми</option><option value="covered"' + (progFilter.status==='covered'?' selected':'') + '>Закриті</option><option value="partial"' + (progFilter.status==='partial'?' selected':'') + '>Рідкі</option><option value="blind_spot"' + (progFilter.status==='blind_spot'?' selected':'') + '>Білі плями</option></select>' +
      '</div>' +
      '<div class="card" style="padding:0;overflow:hidden;"><table><thead><tr><th>Розділ / Підтема</th><th>Статус</th><th>Появ</th><th>Коментар / Вимоги</th></tr></thead><tbody>' +
      items.map(i => '<tr><td><strong>' + esc(i.topic.title) + '</strong><div class="muted">' + esc(secById.get(i.topic.section).shortLabel) + ' · ' + esc(i.topic.subblock) + '</div></td><td>' + (i.status === 'covered' ? '<span class="badge b-em">Закрито</span>' : i.status === 'partial' ? '<span class="badge b-am">Слабке покриття</span>' : '<span class="badge b-cr">Біла пляма</span>') + '</td><td class="mono">' + i.apps + '</td><td style="font-size:12px;color:var(--ink-2);">' + esc(i.topic.blindSpotReason || i.topic.requirements) + '</td></tr>').join('') +
      '</tbody></table></div>';
    document.getElementById('p-sec').onchange = e => { progFilter.sec = e.target.value; renderProgram(); };
    document.getElementById('p-st').onchange = e => { progFilter.status = e.target.value; renderProgram(); };
  }

  function renderTrends() {
    const tr = computeTrends();
    const longH = tr.topHib[0] || null;
    const maskK = tr.topMask[0] || null;
    if (!trendState.year && tr.yearEvo.length) trendState.year = tr.yearEvo[tr.yearEvo.length - 1].year;
    const activeYr = tr.yearEvo.find(y => y.year === trendState.year) || tr.yearEvo[tr.yearEvo.length - 1] || null;

    const card1 = '<article class="card trend-card"><div><div class="trend-kicker"><span>Найдовша «сплячка»</span><span class="mono" style="color:var(--cobalt);">КАМБЕК</span></div>' +
      (longH ? '<div style="margin-top:10px;display:flex;align-items:baseline;gap:10px;"><span class="trend-val mono">+' + longH.gap + ' р.</span><span class="muted mono">' + longH.fromYear + ' → ' + longH.toYear + '</span></div>' +
        '<button type="button" class="trend-link" data-open-tpl="' + esc(longH.id) + '"><span class="mono" style="font-size:12px;color:var(--ink-3);">' + esc(longH.id) + '</span><span>' + esc(longH.title) + ' →</span></button>' +
        '<div class="muted" style="margin-top:6px;">' + longH.fromYear + ' («' + esc(longH.fromDec) + '») → ' + longH.toYear + ' («' + esc(longH.toDec) + '»)</div>' : '<div class="muted" style="margin-top:10px;">Недостатньо даних.</div>') +
      '</div>' + (tr.topHib.length > 1 ? '<div class="trend-list"><div class="trend-list-hd">Топ архівних камбеків</div>' +
        tr.topHib.slice(1, 4).map(h => '<div class="trend-item"><button type="button" class="trend-item-btn" data-open-tpl="' + esc(h.id) + '" title="' + esc(h.title) + '"><span class="mono" style="color:var(--ink-3);margin-right:4px;">' + esc(h.id) + '</span>' + esc(h.title) + '</button><span class="mono" style="font-weight:600;white-space:nowrap;">+' + h.gap + ' р. (' + h.fromYear + '→' + h.toYear + ')</span></div>').join('') +
      '</div>' : '') + '</article>';

    const card2 = '<article class="card trend-card"><div><div class="trend-kicker"><span>Король маскування</span><span class="mono" style="color:var(--amber);">СЮЖЕТИ</span></div>' +
      (maskK ? '<div style="margin-top:10px;display:flex;align-items:baseline;gap:10px;"><span class="trend-val mono">' + maskK.uniq + '</span><span class="muted">унікальних декорацій · ' + maskK.apps + ' появ</span></div>' +
        '<button type="button" class="trend-link" data-open-tpl="' + esc(maskK.id) + '"><span class="mono" style="font-size:12px;color:var(--ink-3);">' + esc(maskK.id) + '</span><span>' + esc(maskK.title) + ' →</span></button>' +
        '<div class="muted" style="margin-top:6px;">Сюжети: ' + esc(maskK.samples.join(' · ')) + '</div>' : '<div class="muted" style="margin-top:10px;">Недостатньо даних.</div>') +
      '</div>' + (tr.topMask.length > 1 ? '<div class="trend-list"><div class="trend-list-hd">Наступні лідери за сюжетами</div>' +
        tr.topMask.slice(1, 4).map(m => '<div class="trend-item"><button type="button" class="trend-item-btn" data-open-tpl="' + esc(m.id) + '" title="' + esc(m.title) + '"><span class="mono" style="color:var(--ink-3);margin-right:4px;">' + esc(m.id) + '</span>' + esc(m.title) + '</button><span class="mono" style="font-weight:600;white-space:nowrap;">' + m.uniq + ' / ' + m.apps + ' появ</span></div>').join('') +
      '</div>' : '') + '</article>';

    const card3 = '<article class="card trend-card"><div><div class="trend-kicker"><span>«Архівні примари» (2023–2026)</span><span class="mono" style="color:#7C3AED;">&gt;5 РОКІВ</span></div>' +
      '<div style="margin-top:10px;display:flex;align-items:baseline;gap:10px;"><span class="trend-val mono">' + tr.ghosts.avg.toFixed(1) + '</span><span class="muted">задач на тест НМТ у середньому</span></div>' +
      '<div style="margin-top:8px;font-size:12.5px;color:var(--ink-2);">Зафіксовано <strong class="mono">' + tr.ghosts.total + '</strong> камбеків після паузи &gt;5 років у <strong class="mono">' + tr.ghosts.withGhosts + '</strong> із <strong class="mono">' + tr.ghosts.nmtCount + '</strong> тестів НМТ.</div></div>' +
      '<div class="trend-list"><div class="trend-list-hd">Найсвіжіші камбеки &gt;5 років</div>' +
      (tr.ghosts.inst.length ? tr.ghosts.inst.slice(0, 4).map(g => '<div class="trend-item"><button type="button" class="trend-item-btn" data-open-tpl="' + esc(g.id) + '" title="' + esc(g.title + ' · ' + g.dec) + '"><span class="mono" style="color:var(--ink-3);margin-right:4px;">' + g.year + ' №' + g.qNum + '</span>' + esc(g.title) + '</button><span class="mono" style="font-weight:600;white-space:nowrap;">+' + g.gap + ' р. (' + g.prevYear + ')</span></div>').join('') : '<div class="muted">Камбеків з паузою понад 5 років у 2023–2026 не виявлено.</div>') +
      '</div></article>';

    const legend = SEC_ORDER.map(s => '<span style="display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--ink-2);"><span class="sec-dot" style="border-radius:3px;width:10px;height:10px;background:' + SEC_COLORS[s] + ';"></span>' + esc(secById.get(s).shortLabel) + '</span>').join('');
    const yearStrip = activeYr ? '<div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--border);display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px;align-items:center;font-size:13px;">' +
      '<div><strong class="mono" style="margin-right:8px;">' + activeYr.year + ' рік</strong><span class="muted">' + (activeYr.examType === 'NMT' ? 'Формат НМТ' : 'Формат ЗНО') + ' · ' + activeYr.testsCount + ' тест(ів) · <strong style="color:var(--ink);">' + activeYr.total + '</strong> розібраних задач</span></div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:14px;font-size:12.5px;">' + SEC_ORDER.map(s => '<span style="display:inline-flex;align-items:center;gap:5px;"><span class="sec-dot" style="background:' + SEC_COLORS[s] + ';"></span><span style="color:var(--ink-2);">' + esc(secById.get(s).shortLabel) + ':</span><strong class="mono">' + activeYr.shares[s] + '%</strong><span class="mono" style="color:var(--ink-3);">(' + activeYr.counts[s] + ')</span></span>').join('') + '</div></div>' : '';

    const baseRows = trendState.mode === 'hard'
      ? tr.matrix.filter(r => r.isHard)
      : (trendState.showExtra ? tr.matrix.concat(tr.extra) : tr.matrix);
    const visRows = trendState.sec === 'all' ? baseRows : baseRows.filter(r => r.sc[trendState.sec] > 0);

    const matrixHtml = '<div class="card" style="padding:0;overflow:hidden;margin-top:20px;">' +
      '<div style="padding:18px 20px;border-bottom:1px solid var(--border);display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;">' +
        '<div><h2 class="h2">Матриця структури НМТ (Позиції №1–20)</h2><div class="muted">Розподіл шаблонів за номерами завдань у сучасних тестах НМТ (2023–2026, ' + tr.ghosts.nmtCount + ' тестів) · клік по шаблону відкриває його розбір</div></div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">' +
          '<div class="seg-group"><button type="button" class="seg-btn' + (trendState.mode === 'all' ? ' active' : '') + '" id="tr-mode-all">Усі №1–20</button><button type="button" class="seg-btn hard' + (trendState.mode === 'hard' ? ' active' : '') + '" id="tr-mode-hard">Складні №15–20</button></div>' +
          (tr.extra.length && trendState.mode === 'all' ? '<button type="button" class="btn' + (trendState.showExtra ? ' btn-primary' : '') + '" id="tr-extra">' + (trendState.showExtra ? 'Сховати №21–22' : '+ №21–22 (НМТ-2026)') + '</button>' : '') +
          '<select id="tr-sec"><option value="all">Усі розділи</option>' + DATA.sections.map(s => '<option value="' + s.id + '"' + (trendState.sec === s.id ? ' selected' : '') + '>' + esc(s.shortLabel) + '</option>').join('') + '</select>' +
        '</div></div>' +
      '<div style="overflow-x:auto;"><table><thead><tr><th style="width:128px;">Позиція</th><th style="width:84px;text-align:right;">Появ</th><th style="width:220px;">Профіль розділів</th><th>Найчастіші шаблони на позиції</th></tr></thead><tbody>' +
      visRows.map(row => {
        const tpls = trendState.sec === 'all' ? row.tpls : row.tpls.filter(x => x.sec === trendState.sec);
        const bar = row.total > 0 ? SEC_ORDER.map(s => row.sc[s] ? '<div style="width:' + (row.sc[s] / row.total * 100).toFixed(2) + '%;background:' + SEC_COLORS[s] + ';" title="' + esc(secById.get(s).shortLabel + ': ' + row.sc[s]) + '"></div>' : '').join('') : '';
        const domHtml = row.dom ? '<div class="muted" style="font-size:11.5px;margin-top:5px;">Домінує: ' + esc(secById.get(row.dom).shortLabel) + ' (' + Math.round(row.sc[row.dom] / Math.max(1, row.total) * 100) + '%)</div>' : '';
        const chips = tpls.map(tpl => '<button type="button" class="slot-btn" data-open-tpl="' + esc(tpl.id) + '" title="' + esc(tpl.ex.length ? 'Приклади: ' + tpl.ex.join(', ') : tpl.title) + '"><span class="sec-dot" style="width:6px;height:6px;background:' + SEC_COLORS[tpl.sec] + ';"></span><span class="mono" style="font-size:11px;color:var(--ink-3);">' + esc(tpl.id) + '</span><span class="slot-title">' + esc(tpl.title) + '</span><strong class="mono">×' + tpl.count + '</strong></button>').join('');
        return '<tr class="' + (row.isHard ? 'matrix-hard' : '') + '"><td><strong class="mono">№' + row.qNum + '</strong>' + (row.isHard ? ' <span class="badge b-am" style="font-size:10.5px;">складна</span>' : '') + '</td><td class="mono" style="text-align:right;">' + row.total + '</td><td><div class="sec-bar">' + bar + '</div>' + domHtml + '</td><td><div style="display:flex;flex-wrap:wrap;gap:6px;">' + chips + '</div></td></tr>';
      }).join('') + '</tbody></table></div></div>';

    const el = document.getElementById('view-trends');
    el.innerHTML =
      '<div class="trends-grid">' + card1 + card2 + card3 + '</div>' +
      '<div class="card"><div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:14px;">' +
        '<div><h2 class="h2">Еволюція розділів фізики по роках (2007–2026)</h2><div class="muted">Частка кожного розділу у відсотках від загальної кількості задач за рік · натисніть на рік для деталізації</div></div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:14px;">' + legend + '</div></div>' +
        '<div style="overflow-x:auto;">' + buildEvolutionSvg(tr.yearEvo, activeYr ? activeYr.year : null) + '</div>' + yearStrip + '</div>' +
      matrixHtml;

    el.querySelectorAll('[data-year]').forEach(g => g.onclick = () => {
      trendState.year = parseInt(g.getAttribute('data-year'), 10);
      renderTrends();
    });
    el.querySelectorAll('[data-open-tpl]').forEach(btn => btn.onclick = () => {
      const tid = btn.getAttribute('data-open-tpl');
      activeTab = 'templates';
      tplFilter = { q: '', sec: 'all', status: 'all', alg: 'all' };
      expandedTpl.add(tid);
      renderAll();
      const target = document.getElementById('tpl-' + tid);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    document.getElementById('tr-mode-all').onclick = () => { trendState.mode = 'all'; renderTrends(); };
    document.getElementById('tr-mode-hard').onclick = () => { trendState.mode = 'hard'; renderTrends(); };
    const extraBtn = document.getElementById('tr-extra');
    if (extraBtn) extraBtn.onclick = () => { trendState.showExtra = !trendState.showExtra; renderTrends(); };
    document.getElementById('tr-sec').onchange = e => { trendState.sec = e.target.value; renderTrends(); };
  }

  function getTrainerQueue() {
    const covered = getCovered();
    const solvedSet = new Set(trainerState.solvedTaskIds || []);
    const list = (DATA.tasks || []).map(task => {
      const tpl = tplById.get(task.tplId);
      if (!tpl) return null;
      if (trainerUi.sec !== 'all' && tpl.section !== trainerUi.sec) return null;
      if (trainerUi.mode === 'diagrams' && !task.img) return null;
      const st = (trainerState.templateStats || {})[tpl.id];
      const att = st ? st.attempts : 0;
      const acc = att > 0 ? Math.round(st.correct / att * 100) : null;
      if (trainerUi.mode === 'low_accuracy') {
        const weak = (acc !== null && acc < 75) || (!state.learned.has(tpl.id) && att === 0);
        if (!weak) return null;
      }
      let prio = 0;
      if (!state.learned.has(tpl.id)) prio += 100;
      if (!covered.has(tpl.id)) prio += 40;
      if (acc !== null && acc < 70) prio += 95 + (70 - acc);
      else if (att === 0) prio += 65;
      if (tpl.mathTrick) prio += 15;
      if (state.learned.has(tpl.id) && acc !== null && acc >= 80) prio -= 80;
      prio += (solvedSet.has(task.id) ? -55 : 25) - att * 6;
      return { task, tpl, prio, acc, att };
    }).filter(Boolean);
    list.sort((a, b) => b.prio - a.prio || a.att - b.att || a.task.id.localeCompare(b.task.id));
    return list;
  }

  function getVariantSlots(testId) {
    const raw = [];
    DATA.templates.forEach(tpl => tpl.decorations.forEach(d => {
      if (d.testId === testId) raw.push({ qNum: d.qNum, dec: d.decoration, tpl });
    }));
    raw.sort((a, b) => a.qNum - b.qNum || a.tpl.id.localeCompare(b.tpl.id));
    const byTpl = new Map();
    (DATA.tasks || []).forEach(t => {
      if (!byTpl.has(t.tplId)) byTpl.set(t.tplId, []);
      byTpl.get(t.tplId).push(t);
    });
    const used = new Set(), qCounts = new Map();
    return raw.map(s => {
      const cands = byTpl.get(s.tpl.id) || [];
      if (!cands.length) return null;
      let picked = cands.find(t => t.testId === testId && t.qNum === s.qNum)
        || cands.find(t => t.testId === testId && !used.has(t.id))
        || cands.find(t => !used.has(t.id))
        || cands[0];
      used.add(picked.id);
      const cnt = qCounts.get(s.qNum) || 0;
      qCounts.set(s.qNum, cnt + 1);
      const slotKey = cnt === 0 ? String(s.qNum) : (s.qNum + '_' + s.tpl.id);
      return { slotKey, qNum: s.qNum, dec: s.dec, tpl: s.tpl, task: picked };
    }).filter(Boolean);
  }

  function renderTrainer() {
    const isVariant = trainerUi.mode === 'variant';
    const slots = isVariant ? getVariantSlots(trainerUi.testId) : [];
    const vaMap = (trainerState.variantAnswers && trainerState.variantAnswers[trainerUi.testId]) || {};
    if (isVariant && slots.length && (!trainerUi.slotKey || !slots.some(s => s.slotKey === trainerUi.slotKey))) {
      const firstOpen = slots.find(s => typeof vaMap[s.slotKey] !== 'number') || slots[0];
      trainerUi.slotKey = firstOpen.slotKey;
    }
    const curSlot = isVariant ? (slots.find(s => s.slotKey === trainerUi.slotKey) || slots[0] || null) : null;
    const queue = isVariant ? [] : getTrainerQueue();
    let item = isVariant ? null : (queue.find(x => x.task.id === trainerUi.activeTaskId) || queue[0] || null);
    if (!isVariant && item && !trainerUi.activeTaskId) trainerUi.activeTaskId = item.task.id;

    const activeTask = isVariant ? (curSlot && curSlot.task) : (item && item.task);
    const activeTpl = isVariant ? (curSlot && curSlot.tpl) : (item && item.tpl);
    const chosenOpt = isVariant
      ? (curSlot && typeof vaMap[curSlot.slotKey] === 'number' ? vaMap[curSlot.slotKey] : null)
      : trainerUi.selectedOpt;

    const accPct = trainerState.totalAnswered > 0 ? Math.round(trainerState.totalCorrect / trainerState.totalAnswered * 100) : 0;
    const lets = ['А', 'Б', 'В', 'Г'];

    const kpis = '<div class="kpi-strip" style="grid-template-columns:repeat(4,minmax(0,1fr));">' +
      '<div class="kpi"><div class="kpi-label">Бали</div><div class="kpi-val mono">' + trainerState.score + '</div><div class="kpi-sub">Серія: ' + trainerState.streak + ' (рекорд ' + trainerState.bestStreak + ')</div></div>' +
      '<div class="kpi"><div class="kpi-label">Точність</div><div class="kpi-val mono" style="color:var(--cobalt);">' + (trainerState.totalAnswered ? accPct + '%' : '—') + '</div><div class="kpi-sub">' + trainerState.totalCorrect + '/' + trainerState.totalAnswered + ' вірно</div></div>' +
      '<div class="kpi"><div class="kpi-label">Задач у базі</div><div class="kpi-val mono">' + (DATA.tasks || []).length + '</div><div class="kpi-sub">Усі ' + DATA.templates.length + ' шаблонів</div></div>' +
      '<div class="kpi"><div class="kpi-label">Сховище</div><div class="kpi-val" style="font-size:16px;">' + (tgCloud ? 'Telegram Cloud' : 'localStorage') + '</div><div class="kpi-sub"><button class="btn" id="tr-reset" style="padding:4px 8px;font-size:11px;margin-top:4px;">Скинути тренажер</button></div></div>' +
    '</div>';

    const testOpts = DATA.tests.map(t => {
      const cnt = (trainerState.variantAnswers && trainerState.variantAnswers[t.id]) ? Object.keys(trainerState.variantAnswers[t.id]).length : 0;
      return '<option value="' + esc(t.id) + '"' + (trainerUi.testId === t.id ? ' selected' : '') + '>' + esc(t.shortTitle) + (cnt ? ' (' + cnt + ')' : '') + (state.completed.has(t.id) ? ' ✓' : '') + '</option>';
    }).join('');

    const dgCount = (DATA.tasks || []).filter(t => Boolean(t.img)).length;
    const ctrls = '<div class="card" style="padding:14px 16px;margin-bottom:16px;"><div class="controls" style="margin-bottom:0;">' +
      '<button class="btn' + (trainerUi.mode === 'smart_gaps' ? ' btn-primary' : '') + '" id="trm-smart">Розумний підбір</button>' +
      '<button class="btn' + (trainerUi.mode === 'variant' ? ' btn-primary' : '') + '" id="trm-var">Варіант НМТ</button>' +
      '<button class="btn' + (trainerUi.mode === 'low_accuracy' ? ' btn-primary' : '') + '" id="trm-weak">Прогалини</button>' +
      (dgCount ? '<button class="btn' + (trainerUi.mode === 'diagrams' ? ' btn-primary' : '') + '" id="trm-diag">З графіками (' + dgCount + ')</button>' : '') +
      '<button class="btn' + (trainerUi.mode === 'all' ? ' btn-primary' : '') + '" id="trm-all">Усі задачі</button>' +
      (isVariant
        ? '<select id="trm-test" style="min-width:220px;">' + testOpts + '</select>'
        : '<select id="trm-sec"><option value="all">Усі розділи</option>' + DATA.sections.map(s => '<option value="' + s.id + '"' + (trainerUi.sec === s.id ? ' selected' : '') + '>' + esc(s.shortLabel) + '</option>').join('') + '</select>') +
    '</div></div>';

    let varPanel = '';
    if (isVariant) {
      const curTest = testById.get(trainerUi.testId);
      const ansCount = slots.filter(s => typeof vaMap[s.slotKey] === 'number').length;
      const rightCount = slots.filter(s => vaMap[s.slotKey] === s.task.ans).length;
      const pills = slots.map(s => {
        const ch = vaMap[s.slotKey];
        const has = typeof ch === 'number';
        let c = 'q-pill';
        if (has) c += (ch === s.task.ans ? ' ok' : ' bad');
        if (curSlot && curSlot.slotKey === s.slotKey) c += ' cur';
        return '<button type="button" class="' + c + '" data-slot="' + esc(s.slotKey) + '">' + s.qNum + '</button>';
      }).join('');
      const varDone = slots.length > 0 && ansCount === slots.length;
      varPanel = '<div class="card" style="margin-bottom:16px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">' +
          '<div><strong>' + esc(curTest ? curTest.title : trainerUi.testId) + '</strong><div class="muted">Виконано: ' + ansCount + '/' + slots.length + ' · Вірно: ' + rightCount + '</div></div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            (!state.completed.has(trainerUi.testId) ? '<button class="btn btn-emerald" id="tr-mark-done">Позначити у Трекері ✓</button>' : '<span class="badge b-em">У Трекері ✓</span>') +
            (ansCount ? '<button class="btn" id="tr-reset-var">Скинути варіант</button>' : '') +
          '</div>' +
        '</div>' +
        '<div class="slot-strip">' + pills + '</div>' +
        (varDone ? '<div style="margin-top:12px;padding:10px 12px;border-radius:8px;background:var(--emerald-soft);color:#065f46;font-size:13px;font-weight:600;">Варіант завершено: ' + rightCount + ' з ' + slots.length + ' (' + Math.round(rightCount / slots.length * 100) + '%)</div>' : '') +
      '</div>';
    }

    let body = '';
    if (!activeTask || !activeTpl) {
      body = '<div class="card">Задач за обраним фільтром не знайдено.</div>';
    } else {
      const answered = chosenOpt !== null;
      const parts = String(activeTask.exp).split('->').map(s => s.trim());
      const optsHtml = activeTask.opts.map((opt, idx) => {
        let cls = 'opt-btn';
        if (answered) {
          if (idx === activeTask.ans) cls += ' ok';
          else if (idx === chosenOpt) cls += ' bad';
        }
        return '<button type="button" class="' + cls + '" data-opt="' + idx + '"' + (answered ? ' disabled' : '') + '>' +
          '<span style="display:flex;align-items:center;gap:10px;"><span class="opt-let">' + lets[idx] + '</span><span>' + fmtMath(opt) + '</span></span>' +
          (answered && idx === activeTask.ans ? '<strong>Вірно</strong>' : (answered && idx === chosenOpt ? '<strong>Помилка</strong>' : '')) +
        '</button>';
      }).join('');

      const pNote = (DATA.processNotes && DATA.processNotes[activeTpl.id]) || '';
      const rawImgHtml = activeTask.img ? '<div class="diagram-box"><img src="' + esc(activeTask.img) + '" alt="Рисунок до задачі" /><div class="muted" style="text-align:center;font-size:11.5px;margin-top:6px;">Чистий рисунок умови (без підказок)</div></div>' : '';
      const expImgHtml = (activeTask.img && activeTask.imgExp) ? '<div class="diagram-box" style="margin-top:0;"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;"><strong style="font-size:12px;">' + (trainerUi.showAnn ? 'З домальовками та розбором' : 'Чистий рисунок') + '</strong><div class="seg-group"><button type="button" class="seg-btn' + (!trainerUi.showAnn ? ' active' : '') + '" id="tr-img-raw">Чистий</button><button type="button" class="seg-btn' + (trainerUi.showAnn ? ' active' : '') + '" id="tr-img-ann">З домальовками</button></div></div><img src="' + esc(trainerUi.showAnn ? activeTask.imgExp : activeTask.img) + '" alt="Рисунок розбору" /></div>' : '';
      const expHtml = answered ? (
        '<div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--border);">' +
          expImgHtml +
          (pNote ? '<div class="ref-box" style="margin-top:0;background:#eff6ff;border-color:#bfdbfe;"><strong style="color:var(--cobalt);">Як це працює (суть процесу):</strong> ' + fmtMath(pNote) + '</div>' : '') +
          '<div class="ref-box" style="margin-top:0;">' +
            (parts.length >= 3
              ? '<div><strong>1. Дано / Суть:</strong> ' + fmtMath(parts[0]) + '</div><div style="margin-top:6px;"><strong>2. Алгебраїчний місток:</strong> ' + fmtMath(parts[1]) + '</div><div style="margin-top:6px;"><strong>3. Розрахунок:</strong> ' + fmtMath(parts[2]) + '</div>'
              : fmtMath(activeTask.exp)) +
          '</div>' +
          '<div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:12px;">' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
              (isVariant ? '<button class="btn" id="tr-prev">← Попереднє</button>' : '') +
              '<button class="btn" id="tr-hint">Картка ' + esc(activeTpl.id) + '</button>' +
              '<button class="btn" id="tr-toggle-learn">' + (state.learned.has(activeTpl.id) ? 'Вивчено ✓' : 'Позначити вивченим') + '</button>' +
            '</div>' +
            '<button class="btn btn-primary" id="tr-next">' + (isVariant ? 'Наступне завдання →' : 'Наступна задача →') + '</button>' +
          '</div>' +
        '</div>'
      ) : ('<div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;"><button type="button" class="btn" id="tr-hint">Підказка: теорія шаблону ' + esc(activeTpl.id) + '</button><button type="button" class="btn" id="tr-next">Пропустити →</button></div>');

      body = '<div class="card">' +
        '<div class="muted" style="margin-bottom:8px;"><strong class="mono" style="color:var(--cobalt);">' + esc(activeTpl.id) + '</strong> · ' + esc(secById.get(activeTpl.section).shortLabel) + ' · ' + esc(activeTpl.title) + (curSlot ? ' · Сюжет: «' + esc(curSlot.dec) + '» (№' + curSlot.qNum + ')' : '') + '</div>' +
        '<h2 class="h2" style="margin-bottom:12px;">' + fmtMath(activeTask.q) + '</h2>' +
        rawImgHtml + optsHtml + expHtml +
      '</div>';
    }

    const hintTpl = trainerUi.hintTplId ? tplById.get(trainerUi.hintTplId) : null;
    const modalHtml = hintTpl ? (
      '<div class="modal-backdrop" id="tr-modal-bg"><div class="modal-card" role="dialog" aria-modal="true">' +
        '<div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start;"><div><div class="muted mono" style="color:var(--cobalt);font-weight:700;">' + esc(hintTpl.id) + ' · ' + esc(secById.get(hintTpl.section).shortLabel) + '</div><h3 style="margin:4px 0 0;font-size:18px;">' + esc(hintTpl.title) + '</h3></div><button type="button" class="btn" id="tr-modal-close">Закрити ×</button></div>' +
        ((DATA.processNotes && DATA.processNotes[hintTpl.id]) ? '<div class="ref-box" style="background:#eff6ff;border-color:#bfdbfe;"><strong style="color:var(--cobalt);">Суть процесу:</strong> ' + fmtMath(DATA.processNotes[hintTpl.id]) + '</div>' : '') +
        '<div class="ref-box"><strong>Формули з довідника:</strong> ' + hintTpl.refFormulas.map(f => '<span style="display:inline-block;margin:2px 6px 2px 0;padding:2px 7px;background:#fff;border:1px solid var(--border);border-radius:6px;">' + fmtMath(f) + '</span>').join('') + '</div>' +
        (hintTpl.mathTrick ? '<div class="trick-box"><strong>Алгебраїчний місток:</strong> ' + fmtMath(hintTpl.mathTrick.summary) + '<div style="margin-top:4px;font-size:13px;">' + fmtMath(hintTpl.mathTrick.derivation) + '</div></div>' : '') +
        '<div style="margin-top:10px;"><strong>Алгоритм:</strong><ol style="margin:6px 0 0;padding-left:18px;font-size:13.5px;">' + hintTpl.steps.map(st => '<li>' + fmtMath(st) + '</li>').join('') + '</ol></div>' +
        '<div style="margin-top:16px;padding-top:12px;border-top:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;gap:10px;"><button type="button" class="btn" id="tr-modal-open-tab">Відкрити в базі шаблонів →</button><button type="button" class="btn btn-primary" id="tr-modal-close-2">Зрозуміло</button></div>' +
      '</div></div>'
    ) : '';

    const el = document.getElementById('view-trainer');
    el.innerHTML = kpis + ctrls + varPanel + body + modalHtml;
    document.getElementById('tr-reset').onclick = () => {
      trainerState = { score: 0, streak: 0, bestStreak: 0, totalAnswered: 0, totalCorrect: 0, solvedTaskIds: [], templateStats: {}, variantAnswers: {} };
      trainerUi.selectedOpt = null; trainerUi.activeTaskId = null; trainerUi.slotKey = null;
      saveTrainer(); renderTrainer();
    };
    document.getElementById('trm-smart').onclick = () => { trainerUi.mode = 'smart_gaps'; trainerUi.selectedOpt = null; trainerUi.activeTaskId = null; trainerUi.showAnn = true; renderTrainer(); };
    document.getElementById('trm-var').onclick = () => { trainerUi.mode = 'variant'; trainerUi.selectedOpt = null; trainerUi.slotKey = null; trainerUi.showAnn = true; renderTrainer(); };
    document.getElementById('trm-weak').onclick = () => { trainerUi.mode = 'low_accuracy'; trainerUi.selectedOpt = null; trainerUi.activeTaskId = null; trainerUi.showAnn = true; renderTrainer(); };
    const diagBtn = document.getElementById('trm-diag');
    if (diagBtn) diagBtn.onclick = () => { trainerUi.mode = 'diagrams'; trainerUi.selectedOpt = null; trainerUi.activeTaskId = null; trainerUi.showAnn = true; renderTrainer(); };
    document.getElementById('trm-all').onclick = () => { trainerUi.mode = 'all'; trainerUi.selectedOpt = null; trainerUi.activeTaskId = null; trainerUi.showAnn = true; renderTrainer(); };
    const imgRawBtn = document.getElementById('tr-img-raw');
    if (imgRawBtn) imgRawBtn.onclick = () => { trainerUi.showAnn = false; renderTrainer(); };
    const imgAnnBtn = document.getElementById('tr-img-ann');
    if (imgAnnBtn) imgAnnBtn.onclick = () => { trainerUi.showAnn = true; renderTrainer(); };
    const hintBtn = document.getElementById('tr-hint');
    if (hintBtn && activeTpl) hintBtn.onclick = () => { trainerUi.hintTplId = activeTpl.id; renderTrainer(); };
    const mBg = document.getElementById('tr-modal-bg');
    if (mBg) mBg.onclick = e => { if (e.target === mBg) { trainerUi.hintTplId = null; renderTrainer(); } };
    const mClose = document.getElementById('tr-modal-close');
    if (mClose) mClose.onclick = () => { trainerUi.hintTplId = null; renderTrainer(); };
    const mClose2 = document.getElementById('tr-modal-close-2');
    if (mClose2) mClose2.onclick = () => { trainerUi.hintTplId = null; renderTrainer(); };
    const mOpenTab = document.getElementById('tr-modal-open-tab');
    if (mOpenTab && hintTpl) mOpenTab.onclick = () => {
      trainerUi.hintTplId = null;
      activeTab = 'templates';
      tplFilter = { q: '', sec: 'all', status: 'all', alg: 'all' };
      expandedTpl.add(hintTpl.id);
      renderAll();
      const target = document.getElementById('tpl-' + hintTpl.id);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };
    const secSel = document.getElementById('trm-sec');
    if (secSel) secSel.onchange = e => { trainerUi.sec = e.target.value; trainerUi.selectedOpt = null; trainerUi.activeTaskId = null; renderTrainer(); };
    const testSel = document.getElementById('trm-test');
    if (testSel) testSel.onchange = e => { trainerUi.testId = e.target.value; trainerUi.slotKey = null; renderTrainer(); };

    el.querySelectorAll('[data-slot]').forEach(btn => btn.onclick = () => {
      trainerUi.slotKey = btn.getAttribute('data-slot');
      renderTrainer();
    });
    const markBtn = document.getElementById('tr-mark-done');
    if (markBtn) markBtn.onclick = () => {
      state.completed.add(trainerUi.testId);
      save(); renderAll();
    };
    const rstVarBtn = document.getElementById('tr-reset-var');
    if (rstVarBtn) rstVarBtn.onclick = () => {
      if (trainerState.variantAnswers) delete trainerState.variantAnswers[trainerUi.testId];
      trainerUi.slotKey = slots[0] ? slots[0].slotKey : null;
      saveTrainer(); renderTrainer();
    };

    el.querySelectorAll('[data-opt]').forEach(btn => btn.onclick = () => {
      if (!activeTask || !activeTpl || chosenOpt !== null) return;
      const idx = parseInt(btn.getAttribute('data-opt'), 10);
      if (isVariant && curSlot) {
        if (!trainerState.variantAnswers) trainerState.variantAnswers = {};
        if (!trainerState.variantAnswers[trainerUi.testId]) trainerState.variantAnswers[trainerUi.testId] = {};
        trainerState.variantAnswers[trainerUi.testId][curSlot.slotKey] = idx;
      } else {
        trainerUi.selectedOpt = idx;
      }
      const ok = idx === activeTask.ans;
      trainerState.totalAnswered += 1;
      if (ok) {
        trainerState.streak += 1;
        trainerState.bestStreak = Math.max(trainerState.bestStreak, trainerState.streak);
        trainerState.totalCorrect += 1;
        const pts = 10 + Math.min(5, Math.max(0, trainerState.streak - 1));
        trainerState.score += pts;
        if (!trainerState.solvedTaskIds.includes(activeTask.id)) trainerState.solvedTaskIds.push(activeTask.id);
      } else {
        trainerState.streak = 0;
      }
      const st = trainerState.templateStats[activeTpl.id] || { attempts: 0, correct: 0 };
      st.attempts += 1; if (ok) st.correct += 1;
      trainerState.templateStats[activeTpl.id] = st;
      saveTrainer();
      renderTrainer();
    });
    const prevBtn = document.getElementById('tr-prev');
    if (prevBtn && isVariant && slots.length) prevBtn.onclick = () => {
      const i = Math.max(0, slots.findIndex(s => s.slotKey === (curSlot && curSlot.slotKey)));
      trainerUi.slotKey = slots[(i - 1 + slots.length) % slots.length].slotKey;
      renderTrainer();
    };
    const nextBtn = document.getElementById('tr-next');
    if (nextBtn) nextBtn.onclick = () => {
      if (isVariant && slots.length) {
        const i = Math.max(0, slots.findIndex(s => s.slotKey === (curSlot && curSlot.slotKey)));
        trainerUi.slotKey = slots[(i + 1) % slots.length].slotKey;
      } else {
        const nxt = queue.find(x => x.task.id !== (item && item.task.id)) || queue[0];
        trainerUi.selectedOpt = null;
        trainerUi.activeTaskId = nxt ? nxt.task.id : null;
      }
      renderTrainer();
    };
    const lrnBtn = document.getElementById('tr-toggle-learn');
    if (lrnBtn && activeTpl) lrnBtn.onclick = () => {
      if (state.learned.has(activeTpl.id)) state.learned.delete(activeTpl.id);
      else state.learned.add(activeTpl.id);
      save(); renderAll();
    };
  }

  function renderAll() {
    renderOverview(); renderTrainer(); renderTracker(); renderTemplates(); renderProgram(); renderTrends();
    ['overview','trainer','tracker','templates','program','trends'].forEach(id => {
      document.getElementById('view-' + id).classList.toggle('hidden', id !== activeTab);
    });
    document.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b.getAttribute('data-tab') === activeTab));
  }

  document.querySelectorAll('.tab').forEach(b => b.onclick = () => { activeTab = b.getAttribute('data-tab'); renderAll(); });
  document.getElementById('btn-export-json').onclick = () => {
    const blob = new Blob([JSON.stringify({ version: 1, completedTestIds: [...state.completed], learnedTemplateIds: [...state.learned], trainer: trainerState, updatedAt: new Date().toISOString() }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'nmt-physics-progress.json'; a.click();
  };
  document.getElementById('btn-import-json').onclick = () => document.getElementById('file-import').click();
  document.getElementById('file-import').onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    f.text().then(txt => {
      try {
        const p = JSON.parse(txt);
        state.completed = new Set((p.completedTestIds || []).filter(id => testById.has(id)));
        state.learned = new Set((p.learnedTemplateIds || []).filter(id => tplById.has(id)));
        if (p.trainer && typeof p.trainer === 'object') {
          trainerState = Object.assign(trainerState, p.trainer);
          saveTrainer();
        }
        save(); renderAll();
      } catch (err) { alert('Помилка читання JSON.'); }
    });
  };
  renderAll();
})();
</script>
</body>
</html>`;
}

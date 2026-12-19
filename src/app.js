import {
  BEIGE_SAMPLES,
  CASE_PRESETS,
  COLLIDE_ENERGIES,
  ENDINGS,
  HEAT_LEVELS,
  LAST_COSTS,
  PRESSURE_SUBJECTS,
  UNBEIGE_OPS,
  collide,
  constraintById,
  dealHand,
  deckPressure,
  defaultCollision,
  endingById,
  lastLine,
  makeRng,
  pressureDeck,
  pressureReadout,
  randomPair,
  thirdDegree,
  unbeige,
} from './generators.js';

const app = document.getElementById('app');
const toastEl = document.getElementById('toast');

const MODES = [
  {
    id: 'collide',
    name: 'Collide',
    line: 'Slam two unrelated worlds into one plot.',
    sample: '“A night-shift lost-and-found desk × a heist before sunrise.”',
    glyph: '×',
    homeBg: '#16183A',
    homeInk: '#F4F1FF',
    homeFont: "'Archivo Black', 'Arial Black', sans-serif",
  },
  {
    id: 'third',
    name: 'Third degree',
    line: 'Turn three pointed questions into a scene with something to hide.',
    sample: '“She insists she never finished the jump.”',
    glyph: '?',
    homeBg: '#EF4B33',
    homeInk: '#FFF5E9',
    homeFont: "'Barlow Condensed', 'Arial Narrow', sans-serif",
  },
  {
    id: 'pressure',
    name: 'Pressure deck',
    line: 'Deal yourself hard rules and make them carry the story.',
    sample: '“Nobody speaks. One room only. A wrong number at the worst moment.”',
    glyph: '▦',
    homeBg: '#FFD84A',
    homeInk: '#141838',
    homeFont: "'Bricolage Grotesque', 'Arial Black', sans-serif",
  },
  {
    id: 'unbeige',
    name: 'Un-beige',
    line: 'Take a safe prompt and remove everything predictable.',
    sample: '“A story about a lonely robot” becomes anything but that.',
    glyph: '∅',
    homeBg: '#FF3D9A',
    homeInk: '#121012',
    homeFont: "'Syne', 'Arial Black', sans-serif",
  },
  {
    id: 'lastline',
    name: 'Last line first',
    line: 'Pick the ending. Work backwards until it is earned.',
    sample: '“The apology arrives, but it is for the wrong thing.”',
    glyph: '←',
    homeBg: '#0E1D19',
    homeInk: '#F0F4EF',
    homeFont: "'Instrument Serif', Georgia, serif",
  },
];

const MODE_IDS = MODES.map((mode) => mode.id);
const DEFAULT_UNBEIGE_OPS = ['no-easy-words', 'wrong-first-image', 'inconvenient-fact'];
const DEFAULT_LAST_WHO = 'a night-shift security guard who has been using a borrowed name';
const RESULT_EXTRA = {
  collide: '',
  third: '',
  pressure: 'pd-brief',
  unbeige: 'ub-sheet ub-after',
  lastline: 'll-script',
};

const state = {
  route: 'home',
  modes: {},
  ai: { mode: null, status: 'idle', text: '', error: '' },
};

function newSeed() {
  if (globalThis.crypto?.getRandomValues) {
    const values = new Uint32Array(1);
    globalThis.crypto.getRandomValues(values);
    return values[0] || 1;
  }
  return Math.floor(Math.random() * 0xffffffff) || 1;
}

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ESCAPES[char]);
}

function inlineFormat(text) {
  return esc(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');
}

function formatPrompt(text) {
  const blocks = String(text || '')
    .replace(/\r\n/g, '\n')
    .trim()
    .split(/\n{2,}/);

  return blocks
    .map((block) => {
      const lines = block
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
      if (!lines.length) return '';

      const html = [];
      let paragraph = [];
      let list = null;

      const flushParagraph = () => {
        if (!paragraph.length) return;
        html.push(`<p>${paragraph.map(inlineFormat).join('<br>')}</p>`);
        paragraph = [];
      };
      const flushList = () => {
        if (!list) return;
        html.push(
          `<${list.type}>${list.items.map((item) => `<li>${inlineFormat(item)}</li>`).join('')}</${list.type}>`,
        );
        list = null;
      };

      for (const line of lines) {
        const bullet = line.match(/^[-*]\s+(.*)$/);
        const numbered = line.match(/^\d+[.)]\s+(.*)$/);
        if (bullet) {
          flushParagraph();
          if (!list || list.type !== 'ul') {
            flushList();
            list = { type: 'ul', items: [] };
          }
          list.items.push(bullet[1]);
        } else if (numbered) {
          flushParagraph();
          if (!list || list.type !== 'ol') {
            flushList();
            list = { type: 'ol', items: [] };
          }
          list.items.push(numbered[1]);
        } else {
          flushList();
          paragraph.push(line);
        }
      }
      flushParagraph();
      flushList();
      return html.join('');
    })
    .join('');
}

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('is-visible');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toastEl.classList.remove('is-visible'), 2200);
}

function prefersReducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

function isNarrow() {
  return window.matchMedia?.('(max-width: 960px)').matches;
}

// ── State setup ──────────────────────────────────────────────────────────────

function ensureMode(mode) {
  if (!mode || state.modes[mode]) return;
  if (mode === 'collide') {
    const start = defaultCollision(7);
    const ui = { ...start, seed: 7, result: null };
    ui.result = collide({
      worldA: ui.a,
      worldB: ui.b,
      energy: ui.energy,
      seed: ui.seed,
    });
    state.modes[mode] = ui;
  } else if (mode === 'third') {
    const preset = CASE_PRESETS[0];
    const ui = { ...preset, heat: 'warm', seed: 13, result: null };
    ui.result = thirdDegree(ui);
    state.modes[mode] = ui;
  } else if (mode === 'pressure') {
    const ui = {
      subject: PRESSURE_SUBJECTS[0],
      hand: dealHand(['one-room', 'wrong-number', 'no-adjectives'], 47, 6),
      selected: ['one-room', 'wrong-number', 'no-adjectives'],
      seed: 51,
      result: null,
    };
    ui.result = pressureDeck({
      subject: ui.subject,
      selectedIds: ui.selected,
      seed: ui.seed,
    });
    state.modes[mode] = ui;
  } else if (mode === 'unbeige') {
    const ui = {
      raw: BEIGE_SAMPLES[0].text,
      ops: [...DEFAULT_UNBEIGE_OPS],
      sampleIndex: 0,
      seed: 31,
      result: null,
    };
    ui.result = unbeige(ui);
    state.modes[mode] = ui;
  } else if (mode === 'lastline') {
    const ui = {
      who: DEFAULT_LAST_WHO,
      endingId: ENDINGS[0].id,
      costId: 'a-promise',
      seed: 41,
      result: null,
    };
    ui.result = lastLine(ui);
    state.modes[mode] = ui;
  }
}

function clearAiFor(mode) {
  if (state.ai.mode === mode) {
    state.ai = { mode: null, status: 'idle', text: '', error: '' };
  }
}

// ── Shared result pieces ─────────────────────────────────────────────────────

function aiMarkup(mode) {
  const ai = state.ai;
  if (ai.mode !== mode || ai.status === 'idle') return '';
  if (ai.status === 'loading') {
    return `<div class="ai-box ai-box--loading" role="status"><span class="ai-dot" aria-hidden="true"></span>Polishing the prompt with OpenAI. This usually takes a few seconds.</div>`;
  }
  if (ai.status === 'error') {
    return `<div class="ai-box ai-box--error" role="alert"><p>${esc(ai.error)}</p></div>`;
  }
  return `<div class="ai-box ai-box--done">
    <div class="ai-head">
      <span class="ai-label">AI polish</span>
      <button type="button" class="ai-copy" data-action="copy" data-source="ai">Copy AI polish</button>
    </div>
    <div class="ai-body">${formatPrompt(ai.text)}</div>
  </div>`;
}

function refineLabel(mode) {
  const ai = state.ai;
  if (ai.mode !== mode) return 'AI polish';
  if (ai.status === 'loading') return 'Polishing…';
  if (ai.status === 'error') return 'Try AI polish again';
  if (ai.status === 'done') return 'Polish again';
  return 'AI polish';
}

function toolRow(mode) {
  const loading = state.ai.mode === mode && state.ai.status === 'loading';
  return `<div class="tool-row">
    <button class="tool-btn tool-btn--primary" type="button" data-action="copy" data-source="prompt">Copy prompt</button>
    <button class="tool-btn" type="button" data-action="refine" data-mode="${mode}" ${loading ? 'disabled' : ''}>${refineLabel(mode)}</button>
  </div>`;
}

function resultShell(mode) {
  const result = state.modes[mode]?.result;
  const extra = RESULT_EXTRA[mode] || '';
  return `<section id="result-panel" class="result-panel result-panel--${mode} ${extra}" aria-label="Generated prompt">${
    result ? resultContent(mode, result) : emptyResult(mode)
  }</section>`;
}

function refreshResult(mode) {
  if (state.route !== mode) return;
  const current = document.getElementById('result-panel');
  if (current) current.outerHTML = resultShell(mode);
}

function emptyResult(mode) {
  if (mode === 'pressure') {
    return `<div class="empty-result"><span class="empty-mark" aria-hidden="true">＋</span><p>Pick at least one rule. A blank deck makes a polite, forgettable brief.</p></div>`;
  }
  if (mode === 'unbeige') {
    return `<div class="empty-result"><span class="empty-mark" aria-hidden="true">∅</span><p>Switch on at least one cut. A prompt with nothing removed is just the beige version in a nicer font.</p></div>`;
  }
  return `<div class="empty-result"><p>No prompt yet.</p></div>`;
}

function resultContent(mode, result) {
  if (mode === 'collide') {
    return `<div class="collide-out-head">
        <span class="result-label">Your collision</span>
        <span class="collide-energy-tag">${esc(result.energyLabel)}</span>
      </div>
      <h2 class="collide-out-title">${esc(result.a)} <span aria-hidden="true">×</span> ${esc(result.b)}</h2>
      <div class="prompt-body collide-prompt">${formatPrompt(result.prompt)}</div>
      ${aiMarkup(mode)}
      ${toolRow(mode)}`;
  }
  if (mode === 'third') {
    return `<div class="case-top">
        <span class="case-rec" aria-hidden="true"></span>
        <span>Statement</span>
        <span class="case-heat">${esc(result.heatLabel)}</span>
      </div>
      <div class="case-stamp" aria-hidden="true">${esc(result.stamp)}</div>
      <h2 class="case-title">“${esc(result.claim)}”</h2>
      <p class="case-sub">— ${esc(result.subject)}</p>
      <div class="prompt-body case-prompt">${formatPrompt(result.prompt)}</div>
      ${aiMarkup(mode)}
      ${toolRow(mode)}`;
  }
  if (mode === 'pressure') {
    return `<div class="brief-head">
        <div>
          <span class="result-label">The brief</span>
          <h2 class="brief-title">${esc(result.subject)}</h2>
        </div>
        <div class="brief-pressure" aria-label="Pressure ${result.pressure} out of 10"><strong>${result.pressure}</strong><span>pressure</span></div>
      </div>
      <p class="brief-readout"><strong>${esc(result.readout.label)}.</strong> ${esc(result.readout.note)}</p>
      <div class="prompt-body brief-prompt">${formatPrompt(result.prompt)}</div>
      ${aiMarkup(mode)}
      ${toolRow(mode)}`;
  }
  if (mode === 'unbeige') {
    return `<div class="ub-after-head"><h2>After</h2><span>the un-beige prompt</span></div>
      <span class="ub-sticker" aria-hidden="true">less beige</span>
      <div class="prompt-body ub-prompt">${formatPrompt(result.prompt)}</div>
      ${aiMarkup(mode)}
      ${toolRow(mode)}`;
  }
  if (mode === 'lastline') {
    return `<div class="ll-frames" aria-label="Reverse storyboard">
        <div class="ll-frame ll-frame--final"><span>Final frame</span><p>“${esc(result.ending.line)}”</p></div>
        <div class="ll-frame-arrow" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M20 12H5m0 0 6-6m-6 6 6 6"/></svg></div>
        <div class="ll-frame"><span>The choice</span><p>${esc(result.frames.turn.short)}</p></div>
        <div class="ll-frame-arrow" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M20 12H5m0 0 6-6m-6 6 6 6"/></svg></div>
        <div class="ll-frame"><span>The plant</span><p>${esc(result.frames.plant.short)}</p></div>
      </div>
      <p class="ll-frames-hint">Built backwards. Write forwards.</p>
      <div class="ll-script-head"><span class="result-label">Shooting script</span><span>Work backwards</span></div>
      <div class="prompt-body ll-prompt">${formatPrompt(result.prompt)}</div>
      ${aiMarkup(mode)}
      ${toolRow(mode)}`;
  }
  return '';
}

// ── Home ─────────────────────────────────────────────────────────────────────

function homeView() {
  const doors = MODES.map(
    (mode, index) => `<button class="door door--${mode.id}" type="button" data-nav="${mode.id}" style="--door-bg:${mode.homeBg};--door-ink:${mode.homeInk};--door-font:${mode.homeFont};--i:${index}">
      <span class="door-glyph" aria-hidden="true">${mode.glyph}</span>
      <span class="door-copy">
        <span class="door-name">${mode.name}</span>
        <span class="door-line">${mode.line}</span>
      </span>
      <span class="door-sample">${mode.sample}</span>
      <span class="door-enter"><span>Open</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15m0 0-6-6m6 6-6 6"/></svg></span>
    </button>`,
  ).join('');

  return `<div class="home">
    <header class="home-nav">
      <a class="home-logo" href="/" data-nav="home" aria-label="Sideways home">
        <span class="home-logo-mark" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 5 4 10l5 5M4 10h10a6 6 0 0 1 6 6v2"/></svg></span>
        <span>Sideways</span>
      </a>
      <span class="home-badge">Five prompt makers</span>
    </header>

    <main>
      <section class="home-hero" aria-labelledby="home-title">
        <div class="home-title-wrap">
          <h1 id="home-title" class="home-title">
            <span class="home-line"><span>Good prompts</span></span>
            <span class="home-line"><span>from the</span></span>
            <span class="home-line"><span>wrong side.</span></span>
          </h1>
          <svg class="home-arrow" viewBox="0 0 300 240" fill="none" aria-hidden="true">
            <path d="M262 26C190 4 112 34 94 98c-14 52 18 98 74 108" stroke="currentColor" stroke-width="17" stroke-linecap="round"/>
            <path d="M150 188 168 206 146 220" stroke="currentColor" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>
        <div class="home-aside">
          <p>Most prompt tools ask what you want and hand you a tidy paragraph. These five start somewhere else: a collision, an interrogation, a deck of rules, a bad first draft, or the last line.</p>
          <div class="home-actions">
            <button class="home-random" type="button" data-action="random-route">
              Surprise me
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15m0 0-6-6m6 6-6 6"/></svg>
            </button>
            <span class="home-hint">Picks one of the five for you.</span>
          </div>
        </div>
      </section>

      <section class="home-doors" aria-labelledby="doors-title">
        <div class="doors-head">
          <h2 id="doors-title">Pick a wrong turn</h2>
          <p>Five prototypes, not five skins. Each one makes a prompt a different way.</p>
        </div>
        <div class="doors">${doors}</div>
      </section>
    </main>

    <footer class="home-foot">
      <span>Prototype set, December 2026</span>
      <span>No account. Your prompts stay in this tab.</span>
    </footer>
  </div>`;
}

// ── Mode shell ───────────────────────────────────────────────────────────────

function modeBar(mode) {
  return `<header class="mode-bar">
    <button class="mode-brand" type="button" data-nav="home" aria-label="Sideways. Back to all five prototypes.">
      <svg class="brand-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5 4 10l5 5M4 10h10a6 6 0 0 1 6 6v2"/></svg>
      <span>Sideways</span>
      <span class="brand-sub">all five</span>
    </button>
    <nav class="mode-tabs" aria-label="Prototypes">
      ${MODES.map(
        (item) =>
          `<button type="button" data-nav="${item.id}" ${item.id === mode ? 'aria-current="page"' : ''}>${item.name}</button>`,
      ).join('')}
    </nav>
  </header>`;
}

function shell(mode, body) {
  return `<div class="mode mode--${mode}">
    ${modeBar(mode)}
    ${body}
  </div>`;
}

// ── 1. Collide view ──────────────────────────────────────────────────────────

function collideView() {
  const ui = state.modes.collide;
  const energies = Object.entries(COLLIDE_ENERGIES)
    .map(
      ([id, info]) =>
        `<button type="button" data-action="collide-energy" data-energy="${id}" aria-pressed="${ui.energy === id}">${esc(info.label)}</button>`,
    )
    .join('');

  return `<main class="mode-main collide-main">
    <section class="collide-builder" aria-labelledby="collide-heading">
      <p class="mode-note">For two ideas that have no business sharing a plot.</p>
      <h1 id="collide-heading" class="collide-title">Slam two worlds together.</h1>
      <p class="collide-desc">Give a story two incompatible ingredients. The prompt makes both of them carry weight.</p>

      <div class="collide-fields">
        <label class="collide-field" for="collide-a">
          <span>World A</span>
          <input id="collide-a" type="text" maxlength="90" autocomplete="off" spellcheck="false" value="${esc(ui.a)}" placeholder="a night-shift lost-and-found desk">
        </label>
        <div class="collide-times" aria-hidden="true">×</div>
        <label class="collide-field" for="collide-b">
          <span>World B</span>
          <input id="collide-b" type="text" maxlength="90" autocomplete="off" spellcheck="false" value="${esc(ui.b)}" placeholder="a heist before sunrise">
        </label>
      </div>

      <div class="collide-row">
        <div class="seg-control" role="group" aria-label="Energy">
          <span class="seg-label">Energy</span>
          ${energies}
        </div>
        <div class="collide-secondary">
          <button class="text-btn" type="button" data-action="collide-surprise">Surprise me</button>
          <button class="text-btn" type="button" data-action="collide-swap">Swap worlds</button>
        </div>
      </div>

      <button class="collide-run" type="button" data-action="collide-run">
        <span>Collide</span>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15m0 0-6-6m6 6-6 6"/></svg>
      </button>
      <p class="collide-tip">Each press keeps your worlds and finds a new set of rules.</p>
    </section>
    ${resultShell('collide')}
  </main>`;
}

// ── 2. Third degree view ─────────────────────────────────────────────────────

function thirdView() {
  const ui = state.modes.third;
  const heats = Object.entries(HEAT_LEVELS)
    .map(
      ([id, level]) =>
        `<button type="button" data-action="third-heat" data-heat="${id}" aria-pressed="${ui.heat === id}">${esc(level.label)}</button>`,
    )
    .join('');

  return `<main class="mode-main third-main">
    <section class="third-builder" aria-labelledby="third-heading">
      <p class="mode-note">For stories with something to hide.</p>
      <h1 id="third-heading" class="third-title">Put the story under a hot light.</h1>
      <p class="third-desc">Answer three pointed questions. The prompt turns them into a scene where somebody is about to be found out.</p>

      <div class="third-form">
        <label class="third-field" for="td-subject">
          <span>Who is in the room?</span>
          <input id="td-subject" type="text" maxlength="110" autocomplete="off" value="${esc(ui.subject)}">
        </label>
        <label class="third-field" for="td-claim">
          <span>What do they insist is true?</span>
          <input id="td-claim" type="text" maxlength="120" autocomplete="off" value="${esc(ui.claim)}">
        </label>
        <label class="third-field" for="td-pressure">
          <span>What makes that impossible?</span>
          <input id="td-pressure" type="text" maxlength="140" autocomplete="off" value="${esc(ui.pressure)}">
        </label>
      </div>

      <div class="third-heat">
        <span class="third-heat-label">How hard should it press?</span>
        <div class="seg-control" role="group" aria-label="Heat">${heats}</div>
      </div>

      <div class="third-actions">
        <button class="third-run" type="button" data-action="third-run">Press for answers</button>
        <button class="text-btn" type="button" data-action="third-new">Try a new case</button>
      </div>
    </section>
    ${resultShell('third')}
  </main>`;
}

// ── 3. Pressure deck view ────────────────────────────────────────────────────

function constraintCard(card) {
  const pips = Array.from({ length: 3 }, (_, index) => `<i class="${index < card.pressure ? 'is-on' : ''}"></i>`).join('');
  return `<button class="pd-card" type="button" data-action="pd-card" data-id="${card.id}" data-kind="${card.kind}" aria-label="Add rule: ${esc(card.label)}. ${esc(card.hint)} Pressure ${card.pressure} of 3.">
    <span class="pd-card-top">
      <span class="pd-kind">${card.kind}</span>
      <span class="pd-pips" aria-hidden="true">${pips}</span>
    </span>
    <span class="pd-card-label">${esc(card.label)}</span>
    <span class="pd-card-hint">${esc(card.hint)}</span>
    <span class="pd-add" aria-hidden="true">+</span>
  </button>`;
}

function pressureView() {
  const ui = state.modes.pressure;
  const pressure = deckPressure(ui.selected);
  const readout = pressureReadout(pressure);
  const meterValue = Math.min(pressure, 10);
  const tableIds = ui.hand.filter((id) => !ui.selected.includes(id));
  const picked = ui.selected
    .map((id) => constraintById(id))
    .filter(Boolean)
    .map(
      (card) => `<button class="pd-picked" type="button" data-action="pd-remove" data-id="${card.id}" data-kind="${card.kind}" aria-label="Remove rule: ${esc(card.label)}">
        <span class="pd-picked-kind">${card.kind}</span>
        <span class="pd-picked-label">${esc(card.label)}</span>
        <span class="pd-picked-x" aria-hidden="true">×</span>
      </button>`,
    )
    .join('');
  const cards = tableIds
    .map((id) => constraintById(id))
    .filter(Boolean)
    .map(constraintCard)
    .join('');

  return `<main class="mode-main pd-main">
    <header class="pd-head">
      <div class="pd-intro">
        <p class="mode-note">For writers who work best inside walls.</p>
        <h1 class="pd-title">The pressure deck</h1>
        <p class="pd-desc">Pick your subject, then keep the rules that make the piece sweat. Every rule stays in the prompt as a load-bearing wall.</p>
      </div>
      <div class="pd-subject">
        <label for="pd-subject">Your subject</label>
        <input id="pd-subject" type="text" maxlength="160" autocomplete="off" value="${esc(ui.subject)}">
        <button class="pd-shuffle-subject" type="button" data-action="pd-subject-shuffle">Shuffle subject</button>
      </div>
    </header>

    <div class="pd-grid">
      <section class="pd-deck" aria-label="Constraint cards">
        <div class="pd-hand-head">
          <div>
            <h2 class="pd-section-title">In the brief</h2>
            <p class="pd-section-sub">${ui.selected.length ? `${ui.selected.length} ${ui.selected.length === 1 ? 'rule' : 'rules'} selected. Click one to take it out.` : 'No rules yet. Pick a card from the table.'}</p>
          </div>
          <div class="pd-meter-block">
            <div class="pd-meter-top"><span>${readout.label}</span><strong>${pressure}<span>/10</span></strong></div>
            <div class="pd-meter-track" role="meter" aria-label="Pressure" aria-valuemin="0" aria-valuemax="10" aria-valuenow="${meterValue}" aria-valuetext="${readout.label}. ${readout.note}">
              <span class="pd-meter-fill" style="width:${meterValue * 10}%"></span>
            </div>
            <p class="pd-meter-note">${readout.note}</p>
          </div>
        </div>

        <div class="pd-hand">${picked || `<p class="pd-hand-empty">An empty hand makes a polite, forgettable brief. Pick a rule below.</p>`}</div>

        <div class="pd-table-head">
          <h2 class="pd-section-title">On the table</h2>
          <p class="pd-section-sub">Rules that fight the story’s easy habits.</p>
        </div>
        <div class="pd-cards">${cards || `<p class="pd-empty-table">Every dealt card is in the brief. Deal again for fresh options.</p>`}</div>

        <div class="pd-controls">
          <button class="pd-redeal" type="button" data-action="pd-redeal">Deal six new cards</button>
          <button class="pd-clear" type="button" data-action="pd-clear" ${ui.selected.length ? '' : 'disabled'}>Clear the brief</button>
        </div>
      </section>
      ${resultShell('pressure')}
    </div>
  </main>`;
}

// ── 4. Un-beige view ─────────────────────────────────────────────────────────

function unbeigeView() {
  const ui = state.modes.unbeige;
  const sample = BEIGE_SAMPLES[ui.sampleIndex % BEIGE_SAMPLES.length];
  const ops = UNBEIGE_OPS.map((op) => {
    const on = ui.ops.includes(op.id);
    return `<button class="ub-op" type="button" data-action="ub-op" data-op="${op.id}" aria-pressed="${on}" title="${esc(op.hint)}">
      <span class="ub-op-check" aria-hidden="true">${on ? '✓' : '+'}</span>
      <span>${esc(op.label)}</span>
    </button>`;
  }).join('');

  return `<main class="mode-main ub-main">
    <header class="ub-head">
      <div>
        <p class="mode-note">For prompts that sound like everyone else’s.</p>
        <h1 class="ub-title">Make it less <span class="ub-word">beige.</span></h1>
      </div>
      <p class="ub-desc">Paste a prompt that plays it safe. We keep the request and remove the wallpaper. The result still works; it just stops sounding like a default answer.</p>
    </header>

    <div class="ub-ops" role="group" aria-label="Rules to cut the beige">
      <span class="ub-ops-label">Cut it with</span>
      <div class="ub-op-list">${ops}</div>
    </div>

    <div class="ub-workspace">
      <section class="ub-sheet ub-before" aria-labelledby="ub-before-heading">
        <div class="ub-tape" aria-hidden="true"></div>
        <div class="ub-sheet-head"><h2 id="ub-before-heading">Before</h2><span>the safe version</span></div>
        <label class="sr-only" for="ub-raw">Your beige prompt</label>
        <textarea id="ub-raw" class="ub-textarea" rows="3" maxlength="900" spellcheck="true">${esc(ui.raw)}</textarea>
        <div class="ub-samples">
          <span>Borrow a bland one</span>
          <button type="button" data-action="ub-sample">${esc(sample.label)}</button>
        </div>
        <div class="ub-before-foot">
          <button class="ub-run" type="button" data-action="ub-run" ${ui.ops.length ? '' : 'disabled'}>Remove the beige <span aria-hidden="true">↗</span></button>
          <p class="ub-hint">${ui.ops.length ? 'Same request. Less wallpaper.' : 'Switch on at least one cut first.'}</p>
        </div>
      </section>
      ${resultShell('unbeige')}
    </div>
  </main>`;
}

// ── 5. Last line first view ──────────────────────────────────────────────────

function lastLineView() {
  const ui = state.modes.lastline;
  const ending = endingById(ui.endingId);
  const endings = ENDINGS.map(
    (item) => `<button class="ll-ending" type="button" data-action="ll-ending" data-ending="${item.id}" aria-pressed="${ui.endingId === item.id}">
      <span>${esc(item.label)}</span>
      <span class="ll-ending-mark" aria-hidden="true">${ui.endingId === item.id ? '●' : '○'}</span>
    </button>`,
  ).join('');
  const costs = LAST_COSTS.map(
    (item) =>
      `<button class="ll-cost" type="button" data-action="ll-cost" data-cost="${item.id}" aria-pressed="${ui.costId === item.id}">${esc(item.label)}</button>`,
  ).join('');

  return `<main class="mode-main ll-main">
    <section class="ll-hero">
      <div class="ll-intro">
        <p class="mode-note">For endings that need to be earned.</p>
        <h1 class="ll-title">Start at the <em>end.</em></h1>
        <p class="ll-desc">Pick the last beat first. Then build a prompt that makes it feel surprising for a second and inevitable for the next.</p>
      </div>
      <div class="ll-screen" aria-label="Selected final beat">
        <span class="ll-screen-tag">Final frame</span>
        <p class="ll-screen-line">“${esc(ending.line)}”</p>
        <span class="ll-screen-meta">${esc(ending.label)}</span>
      </div>
    </section>

    <div class="ll-workspace">
      <section class="ll-controls" aria-label="Build the ending backwards">
        <div class="ll-group">
          <h2 class="ll-label">Choose the last beat</h2>
          <div class="ll-endings">${endings}</div>
        </div>
        <div class="ll-group">
          <label class="ll-label" for="ll-who">Who has to earn it?</label>
          <textarea id="ll-who" class="ll-who" rows="2" maxlength="150" autocomplete="off" spellcheck="false">${esc(ui.who)}</textarea>
        </div>
        <div class="ll-group">
          <span class="ll-label" id="ll-cost-label">What does it cost?</span>
          <div class="ll-costs" role="group" aria-labelledby="ll-cost-label">${costs}</div>
        </div>
        <button class="ll-run" type="button" data-action="ll-run">
          <span>Build it backwards</span>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5m0 0 6-6m-6 6 6 6"/></svg>
        </button>
      </section>
      ${resultShell('lastline')}
    </div>
  </main>`;
}

const MODE_VIEWS = {
  collide: collideView,
  third: thirdView,
  pressure: pressureView,
  unbeige: unbeigeView,
  lastline: lastLineView,
};

// ── Rendering and navigation ─────────────────────────────────────────────────

function render() {
  document.body.dataset.mode = state.route;
  if (state.route === 'home') {
    document.title = 'Sideways — good prompts from the wrong side';
    app.innerHTML = homeView();
    return;
  }
  ensureMode(state.route);
  const active = MODES.find((mode) => mode.id === state.route);
  document.title = `${active.name} — Sideways`;
  app.innerHTML = shell(state.route, MODE_VIEWS[state.route]());
}

function go(route) {
  if (route !== 'home' && !MODE_IDS.includes(route)) return;
  state.route = route;
  if (route !== 'home') ensureMode(route);
  render();
  window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
}

function rerenderFocus(selector) {
  render();
  requestAnimationFrame(() => {
    const target = document.querySelector(selector);
    if (target) target.focus({ preventScroll: true });
  });
}

function scrollToResult() {
  if (!isNarrow()) return;
  requestAnimationFrame(() => {
    document.getElementById('result-panel')?.scrollIntoView({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      block: 'start',
    });
  });
}

// ── Actions ──────────────────────────────────────────────────────────────────

async function handleCopy(button) {
  const mode = state.route;
  const source = button.dataset.source;
  const text =
    source === 'ai' ? state.ai.text : (state.modes[mode]?.result?.prompt ?? '');
  if (!text) return;

  let copied = false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      copied = true;
    }
  } catch {
    copied = false;
  }
  if (!copied) {
    const helper = document.createElement('textarea');
    helper.value = text;
    helper.setAttribute('readonly', '');
    helper.style.position = 'fixed';
    helper.style.opacity = '0';
    document.body.appendChild(helper);
    helper.select();
    try {
      copied = document.execCommand('copy');
    } catch {
      copied = false;
    }
    helper.remove();
  }

  if (!copied) {
    showToast('Copy did not work in this browser. Select the prompt text instead.');
    return;
  }
  showToast(source === 'ai' ? 'AI polish copied to the clipboard.' : 'Prompt copied to the clipboard.');
  if (!button.dataset.label) button.dataset.label = button.textContent;
  button.textContent = 'Copied';
  setTimeout(() => {
    if (button.isConnected) button.textContent = button.dataset.label;
  }, 1600);
}

async function handleRefine(mode) {
  const result = state.modes[mode]?.result;
  if (!result) return;
  state.ai = { mode, status: 'loading', text: '', error: '' };
  refreshResult(mode);
  requestAnimationFrame(() => document.querySelector('[data-action="refine"]')?.focus({ preventScroll: true }));

  let payload = null;
  try {
    const response = await fetch('/api/refine', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: result.prompt, mode }),
    });
    payload = await response.json().catch(() => null);
    if (!response.ok) {
      if (response.status === 404) {
        throw new Error(
          'AI polish is not available on this host. Run the included server, or deploy to Vercel with OPENAI_API_KEY set.',
        );
      }
      throw new Error(payload?.error || 'AI polish could not finish. Try again in a moment.');
    }
    if (!payload?.text) throw new Error('The server returned an empty polish. Try again.');
    if (state.ai.mode !== mode || state.ai.status !== 'loading') return;
    state.ai = { mode, status: 'done', text: payload.text, error: '' };
  } catch (error) {
    if (state.ai.mode !== mode || state.ai.status !== 'loading') return;
    state.ai = {
      mode,
      status: 'error',
      text: '',
      error: error?.message || 'AI polish could not finish. Try again in a moment.',
    };
  }
  refreshResult(mode);
  requestAnimationFrame(() => document.querySelector('[data-action="refine"]')?.focus({ preventScroll: true }));
}

function collideInput(ui) {
  return { worldA: ui.a, worldB: ui.b, energy: ui.energy, seed: ui.seed };
}

function updateCollideResult(ui) {
  ui.result = collide(collideInput(ui));
  clearAiFor('collide');
  refreshResult('collide');
}

function updatePressureResult(ui, { rerender = false, focus = null } = {}) {
  ui.result = pressureDeck({
    subject: ui.subject,
    selectedIds: ui.selected,
    seed: ui.seed,
  });
  clearAiFor('pressure');
  if (rerender) {
    rerenderFocus(focus);
  } else {
    refreshResult('pressure');
  }
}

function updateLastLineResult(ui, { rerender = false, focus = null } = {}) {
  ui.result = lastLine({
    who: ui.who,
    endingId: ui.endingId,
    costId: ui.costId,
    seed: ui.seed,
  });
  clearAiFor('lastline');
  if (rerender) {
    rerenderFocus(focus);
  } else {
    refreshResult('lastline');
  }
}

function runAction(action, data = {}, button = null) {
  const mode = state.route;
  if (action === 'random-route') {
    const index = Math.floor(Math.random() * MODE_IDS.length);
    go(MODE_IDS[index]);
    return;
  }
  if (action === 'copy') {
    handleCopy(button);
    return;
  }
  if (action === 'refine') {
    handleRefine(data.mode || mode);
    return;
  }

  const ui = state.modes[mode];
  if (!ui) return;

  if (mode === 'collide') {
    if (action === 'collide-run') {
      ui.a = document.getElementById('collide-a').value;
      ui.b = document.getElementById('collide-b').value;
      ui.seed = newSeed();
      updateCollideResult(ui);
      scrollToResult();
    } else if (action === 'collide-surprise') {
      const seed = newSeed();
      const pair = randomPair(seed);
      const rng = makeRng(seed ^ 0x9e3779b9);
      const energyKeys = Object.keys(COLLIDE_ENERGIES);
      ui.a = pair.a;
      ui.b = pair.b;
      ui.energy = energyKeys[Math.floor(rng() * energyKeys.length) % energyKeys.length];
      ui.seed = seed;
      ui.result = collide(collideInput(ui));
      clearAiFor('collide');
      rerenderFocus('[data-action="collide-surprise"]');
    } else if (action === 'collide-swap') {
      [ui.a, ui.b] = [ui.b, ui.a];
      document.getElementById('collide-a').value = ui.a;
      document.getElementById('collide-b').value = ui.b;
      ui.seed = newSeed();
      updateCollideResult(ui);
    } else if (action === 'collide-energy') {
      ui.energy = COLLIDE_ENERGIES[data.energy] ? data.energy : 'wired';
      ui.seed = newSeed();
      updateCollideResult(ui);
      rerenderFocus(`[data-action="collide-energy"][data-energy="${ui.energy}"]`);
    }
    return;
  }

  if (mode === 'third') {
    if (action === 'third-run') {
      ui.subject = document.getElementById('td-subject').value;
      ui.claim = document.getElementById('td-claim').value;
      ui.pressure = document.getElementById('td-pressure').value;
      ui.seed = newSeed();
      ui.result = thirdDegree(ui);
      clearAiFor('third');
      refreshResult('third');
      scrollToResult();
    } else if (action === 'third-new') {
      const others = CASE_PRESETS.filter((preset) => preset.subject !== ui.subject);
      const preset = others[newSeed() % others.length];
      ui.subject = preset.subject;
      ui.claim = preset.claim;
      ui.pressure = preset.pressure;
      ui.seed = newSeed();
      ui.result = thirdDegree(ui);
      clearAiFor('third');
      rerenderFocus('[data-action="third-new"]');
    } else if (action === 'third-heat') {
      ui.heat = HEAT_LEVELS[data.heat] ? data.heat : 'warm';
      ui.seed = newSeed();
      ui.result = thirdDegree(ui);
      clearAiFor('third');
      rerenderFocus(`[data-action="third-heat"][data-heat="${ui.heat}"]`);
    }
    return;
  }

  if (mode === 'pressure') {
    if (action === 'pd-card') {
      const id = data.id;
      if (!constraintById(id)) return;
      if (ui.selected.includes(id)) {
        ui.selected = ui.selected.filter((item) => item !== id);
      } else {
        if (!ui.hand.includes(id)) ui.hand = [...ui.hand, id];
        ui.selected = [...ui.selected, id];
      }
      ui.seed = newSeed();
      updatePressureResult(ui, {
        rerender: true,
        focus: `[data-action="pd-card"][data-id="${id}"], [data-action="pd-remove"][data-id="${id}"]`,
      });
    } else if (action === 'pd-remove') {
      const id = data.id;
      ui.selected = ui.selected.filter((item) => item !== id);
      ui.seed = newSeed();
      updatePressureResult(ui, {
        rerender: true,
        focus: `[data-action="pd-card"][data-id="${id}"], [data-action="pd-remove"][data-id="${id}"]`,
      });
    } else if (action === 'pd-redeal') {
      ui.hand = dealHand(ui.selected, newSeed(), 6);
      ui.seed = newSeed();
      updatePressureResult(ui, { rerender: true, focus: '[data-action="pd-redeal"]' });
    } else if (action === 'pd-clear') {
      ui.selected = [];
      ui.result = null;
      clearAiFor('pressure');
      rerenderFocus('[data-action="pd-card"]');
    } else if (action === 'pd-subject-shuffle') {
      const current = PRESSURE_SUBJECTS.indexOf(ui.subject);
      const step = 1 + (newSeed() % (PRESSURE_SUBJECTS.length - 1));
      ui.subject = PRESSURE_SUBJECTS[(Math.max(current, 0) + step) % PRESSURE_SUBJECTS.length];
      ui.seed = newSeed();
      updatePressureResult(ui, { rerender: true, focus: '[data-action="pd-subject-shuffle"]' });
    }
    return;
  }

  if (mode === 'unbeige') {
    if (action === 'ub-op') {
      const opId = data.op;
      if (!UNBEIGE_OPS.some((op) => op.id === opId)) return;
      const next = new Set(ui.ops);
      if (next.has(opId)) next.delete(opId);
      else next.add(opId);
      ui.ops = UNBEIGE_OPS.filter((op) => next.has(op.id)).map((op) => op.id);
      ui.seed = newSeed();
      ui.result = unbeige({ raw: ui.raw, ops: ui.ops, seed: ui.seed });
      clearAiFor('unbeige');
      rerenderFocus(`[data-action="ub-op"][data-op="${opId}"]`);
    } else if (action === 'ub-run') {
      if (!ui.ops.length) return;
      ui.seed = newSeed();
      ui.result = unbeige({ raw: ui.raw, ops: ui.ops, seed: ui.seed });
      clearAiFor('unbeige');
      refreshResult('unbeige');
      scrollToResult();
    } else if (action === 'ub-sample') {
      const nextIndex = (ui.sampleIndex + 1) % BEIGE_SAMPLES.length;
      ui.sampleIndex = nextIndex;
      ui.raw = BEIGE_SAMPLES[nextIndex].text;
      ui.seed = newSeed();
      ui.result = unbeige({ raw: ui.raw, ops: ui.ops, seed: ui.seed });
      clearAiFor('unbeige');
      rerenderFocus('[data-action="ub-sample"]');
    }
    return;
  }

  if (mode === 'lastline') {
    if (action === 'll-ending') {
      if (!ENDINGS.some((item) => item.id === data.ending)) return;
      ui.endingId = data.ending;
      ui.seed = newSeed();
      updateLastLineResult(ui, {
        rerender: true,
        focus: `[data-action="ll-ending"][data-ending="${ui.endingId}"]`,
      });
    } else if (action === 'll-cost') {
      if (!LAST_COSTS.some((item) => item.id === data.cost)) return;
      ui.costId = data.cost;
      updateLastLineResult(ui, {
        rerender: true,
        focus: `[data-action="ll-cost"][data-cost="${ui.costId}"]`,
      });
    } else if (action === 'll-run') {
      ui.seed = newSeed();
      updateLastLineResult(ui);
      scrollToResult();
    }
  }
}

document.addEventListener('click', (event) => {
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return;

  const nav = target.closest('[data-nav]');
  if (nav) {
    if (nav.tagName === 'A') event.preventDefault();
    go(nav.dataset.nav);
    return;
  }

  const button = target.closest('[data-action]');
  if (!button || button.disabled) return;
  runAction(button.dataset.action, button.dataset, button);
});

document.addEventListener('input', (event) => {
  const target = event.target;
  const mode = state.route;
  const ui = state.modes[mode];
  if (!ui || !(target instanceof HTMLElement)) return;

  if (target.id === 'collide-a') {
    ui.a = target.value;
  } else if (target.id === 'collide-b') {
    ui.b = target.value;
  } else if (target.id === 'td-subject') {
    ui.subject = target.value;
  } else if (target.id === 'td-claim') {
    ui.claim = target.value;
  } else if (target.id === 'td-pressure') {
    ui.pressure = target.value;
  } else if (target.id === 'pd-subject') {
    ui.subject = target.value;
    if (ui.result) {
      ui.result = pressureDeck({
        subject: ui.subject,
        selectedIds: ui.selected,
        seed: ui.seed,
      });
      clearAiFor('pressure');
      refreshResult('pressure');
    }
  } else if (target.id === 'ub-raw') {
    ui.raw = target.value;
  } else if (target.id === 'll-who') {
    ui.who = target.value;
    if (ui.result) {
      ui.result = lastLine({
        who: ui.who,
        endingId: ui.endingId,
        costId: ui.costId,
        seed: ui.seed,
      });
      clearAiFor('lastline');
      refreshResult('lastline');
    }
  }
});

document.addEventListener('keydown', (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;

  if (event.key !== 'Enter' || event.isComposing) return;

  if (target.id === 'ub-raw' && (event.ctrlKey || event.metaKey)) {
    event.preventDefault();
    runAction('ub-run');
  } else if (target.id === 'collide-a' || target.id === 'collide-b') {
    event.preventDefault();
    runAction('collide-run');
  } else if (['td-subject', 'td-claim', 'td-pressure'].includes(target.id)) {
    event.preventDefault();
    runAction('third-run');
  } else if (target.id === 'll-who' && !event.shiftKey) {
    event.preventDefault();
    runAction('ll-run');
  }
});

render();

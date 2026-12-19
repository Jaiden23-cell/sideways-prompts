// Sideways prompt engine. Pure functions, no DOM, so the same code can be
// exercised from Node and from the browser.

export function hashSeed(seed) {
  const text = String(seed);
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function makeRng(seed = Date.now()) {
  let state = (typeof seed === 'number' ? seed : hashSeed(seed)) >>> 0;
  return function next() {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick(rng, list) {
  return list[Math.floor(rng() * list.length) % list.length];
}

function pickMany(rng, list, count) {
  const copy = [...list];
  const picked = [];
  while (picked.length < count && copy.length) {
    const index = Math.floor(rng() * copy.length);
    picked.push(copy.splice(index, 1)[0]);
  }
  return picked;
}

function clean(value, fallback, max = 140) {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim();
  return (text || fallback).slice(0, max);
}

function bare(value) {
  return String(value).replace(/[.!?,;:\s]+$/g, '');
}

function joinWithAnd(lines) {
  if (lines.length <= 1) return lines.join('');
  if (lines.length === 2) return `${lines[0]} and ${lines[1]}`;
  return `${lines.slice(0, -1).join('; ')}; and ${lines[lines.length - 1]}`;
}

// ── 1. Collide ──────────────────────────────────────────────────────────────

export const WORLDS_A = [
  'a night-shift lost-and-found desk',
  'a competitive sourdough bakery',
  'a two-person space station',
  'a small-town insurance office',
  'a midnight street-food stall',
  'a neighbourhood group chat',
  'a cut-price wedding band',
  'an automated lighthouse',
  'a hotel breakfast buffet',
  'a second-hand bookshop with one employee',
];

export const WORLDS_B = [
  'a heist that must finish before sunrise',
  'a slow-motion breakup',
  'a courtroom cross-examination',
  'a nature documentary about a dying star',
  'a prison pen-pal letter',
  'a last will and testament',
  'a job interview for a job that does not exist',
  'a rescue mission with no map',
  'a recipe passed down too many times',
  'a farewell speech nobody prepared for',
];

export const COLLIDE_ENERGIES = {
  slow: {
    label: 'Slow burn',
    format: 'a short story of roughly 700 words',
    voice: 'patient, exact, and quietly funny',
  },
  wired: {
    label: 'Short circuit',
    format: 'a short story of roughly 500 words',
    voice: 'quick, wry, and a little dangerous',
  },
  chaos: {
    label: 'Full chaos',
    format: 'a one-page story of roughly 350 words',
    voice: 'fast, feral, and impossible to summarize in one breath',
  },
};

const COLLISION_RULES = [
  'Make one character care about a small rule from {A} more than the big emergency of {B}.',
  'Give the protagonist a deadline they cannot mention out loud.',
  'Let an object from {A} become essential to {B}.',
  'Include one failed attempt to explain what is happening.',
  'Make the cheapest available solution create a worse problem.',
  'Put the most important conversation behind a locked door, a counter, or a queue.',
  'Give someone a completely wrong idea of what is at stake, and let them act on it.',
  'Let one character treat the whole situation as a normal day at work.',
];

export function defaultCollision(seed = 1) {
  const rng = makeRng(seed);
  const a = pick(rng, WORLDS_A);
  const b = pick(rng, WORLDS_B);
  const energy = pick(rng, Object.keys(COLLIDE_ENERGIES));
  return { a, b, energy };
}

export function randomPair(seed = Date.now()) {
  const rng = makeRng(seed);
  return { a: pick(rng, WORLDS_A), b: pick(rng, WORLDS_B) };
}

export function collide({ worldA, worldB, energy = 'wired', seed = 1 } = {}) {
  const a = clean(worldA, 'a night-shift lost-and-found desk', 90);
  const b = clean(worldB, 'a heist that must finish before sunrise', 90);
  const energyKey = COLLIDE_ENERGIES[energy] ? energy : 'wired';
  const mode = COLLIDE_ENERGIES[energyKey];
  const rng = makeRng(seed);
  const rules = pickMany(rng, COLLISION_RULES, 3).map((rule) =>
    rule.replaceAll('{A}', a).replaceAll('{B}', b),
  );

  const prompt = [
    `Put ${a} and ${b} in the same story. Do not blend them into a mood. Make both of them do real work in the plot.`,
    `Write ${mode.format} in a voice that is ${mode.voice}.`,
    [
      'Non-negotiables:',
      `- Start inside ${a}, in the middle of a task. Include one detail only an insider would notice.`,
      ...rules.map((rule) => `- ${rule}`),
      '- End on a single concrete image that belongs to both worlds. Do not explain it.',
    ].join('\n'),
    'The reader should finish unsure whether to laugh or wince. Treat the strange parts as ordinary. Nobody announces the theme.',
    'Avoid a dream twist, "it was all a simulation", a character who explains the metaphor, or a punchline that cancels the danger.',
  ].join('\n\n');

  return { a, b, energy: energyKey, energyLabel: mode.label, prompt };
}

// ── 2. Third degree ─────────────────────────────────────────────────────────

export const CASE_PRESETS = [
  {
    subject: 'a retired stunt driver',
    claim: 'she never finished the jump',
    pressure: 'her son has just found the car keys',
  },
  {
    subject: 'a wedding photographer',
    claim: 'he has never missed a vow',
    pressure: "the bride's mother recognizes him from a funeral",
  },
  {
    subject: 'the youngest city councillor',
    claim: 'the bridge report was released on time',
    pressure: 'the report is dated two days after the collapse',
  },
  {
    subject: 'a beloved primary-school teacher',
    claim: 'she has never had a favourite pupil',
    pressure: 'one desk has been empty for a month and nobody will say why',
  },
  {
    subject: 'a locksmith',
    claim: 'he has never picked a lock he did not install',
    pressure: 'there is a strange key on his keyring with his own address on it',
  },
  {
    subject: 'a late-night radio host',
    claim: 'every caller gets through to the right person',
    pressure: 'a voice from ten years ago calls in and uses his childhood nickname',
  },
];

export const HEAT_LEVELS = {
  cold: {
    label: 'Cold read',
    stamp: 'Cold read',
    length: 'a 500–700 word scene',
    tone: 'Keep the room quiet. Nobody raises their voice. The most important sentence should be the softest one.',
    ending: 'End before the confession. Let the other person’s silence do the damage.',
  },
  warm: {
    label: 'Long interview',
    stamp: 'Long interview',
    length: 'a 700–900 word scene',
    tone: 'Keep the pressure conversational. Let politeness do some of the damage.',
    ending: 'End on an answer that is technically true and completely dishonest.',
  },
  hot: {
    label: 'No way out',
    stamp: 'No way out',
    length: 'a 700–900 word scene',
    tone: 'Tighten the screws. Every answer should cost the speaker something.',
    ending: 'End on the moment the claim collapses, or on the moment the speaker chooses to keep it alive anyway.',
  },
};

const CASE_OPENINGS = [
  'the subject folding a napkin into smaller and smaller squares',
  'the subject answering a question that has not been asked yet',
  'the subject moving two cups until they sit exactly the same distance from the table edge',
  'the subject checking a phone that has not buzzed',
  'the subject correcting one tiny detail in the other person’s story',
  'the subject lining up sugar packets by colour while the other person talks',
];

const CASE_CLOSINGS = [
  'Keep the scene in one unbroken conversation, with no flashbacks.',
  'Include one moment of genuine kindness. It should make the lie harder to dismiss.',
  'Use one sentence the subject repeats almost word for word from earlier. The second time, it sounds worse.',
];

export function thirdDegree({ subject, claim, pressure, heat = 'warm', seed = 1 } = {}) {
  const who = clean(subject, CASE_PRESETS[0].subject, 110);
  const said = clean(claim, CASE_PRESETS[0].claim, 120);
  const trouble = clean(pressure, CASE_PRESETS[0].pressure, 140);
  const heatKey = HEAT_LEVELS[heat] ? heat : 'warm';
  const level = HEAT_LEVELS[heatKey];
  const rng = makeRng(seed);
  const opening = pick(rng, CASE_OPENINGS);
  const closing = pick(rng, CASE_CLOSINGS);

  const prompt = [
    `Write ${level.length} in which ${who} insists that ${bare(said)}. The problem: ${trouble}.`,
    'The other person already suspects something. They are not a detective, and they do not announce a theory. They just keep the conversation going.',
    [
      'Required beats:',
      `- Open with ${opening}. Establish the claim within the first three lines.`,
      `- Let ${trouble} surface through a misplaced object, a date, a name, or a bill. Not a monologue.`,
      `- Give ${who} a sympathetic reason to keep the lie alive.`,
      `- ${level.tone}`,
      `- ${level.ending}`,
      `- ${closing}`,
    ].join('\n'),
    'Do not use the words "lie", "truth", or "confess". Let the subtext carry it. No summary paragraph.',
  ].join('\n\n');

  return {
    subject: who,
    claim: bare(said),
    pressure: trouble,
    heat: heatKey,
    heatLabel: level.label,
    stamp: level.stamp,
    prompt,
  };
}

// ── 3. Pressure deck ────────────────────────────────────────────────────────

export const CONSTRAINT_KINDS = {
  Structure: { color: '#FFD84A' },
  Discipline: { color: '#A7D8FF' },
  Texture: { color: '#FFB3D9' },
  Risk: { color: '#FF845E' },
};

export const CONSTRAINTS = [
  {
    id: 'no-dialogue',
    kind: 'Discipline',
    label: 'Nobody speaks',
    hint: 'All conflict happens through objects and timing.',
    pressure: 2,
    brief: 'Nobody speaks. All conflict happens through objects, timing, and what people refuse to do.',
  },
  {
    id: 'one-room',
    kind: 'Structure',
    label: 'One room only',
    hint: 'No cuts. No rescue by a change of scene.',
    pressure: 2,
    brief: 'Keep the whole piece in one location. Do not cut away.',
  },
  {
    id: 'start-at-worst',
    kind: 'Structure',
    label: 'Start at the worst moment',
    hint: 'Skip the build-up. Land in the middle of it.',
    pressure: 1,
    brief: 'Open at the worst possible moment. Skip the build-up and earn the context through what follows.',
  },
  {
    id: 'wrong-number',
    kind: 'Risk',
    label: 'Wrong number, right moment',
    hint: 'A call reaches the last person who should hear it.',
    pressure: 2,
    brief: 'A phone number connects to the wrong person at the worst possible moment. Nobody explains the mistake.',
  },
  {
    id: 'no-adjectives',
    kind: 'Discipline',
    label: 'First paragraph, no adjectives',
    hint: 'Make the nouns carry the weight.',
    pressure: 2,
    brief: 'Use no adjectives in the first paragraph. Make the nouns do the work.',
  },
  {
    id: 'backwards',
    kind: 'Structure',
    label: 'Run it backwards',
    hint: 'Open with the last moment, then earn it.',
    pressure: 3,
    brief: 'Open with the final moment of the scene, then show how it happened. That moment must land differently when the reader meets it again.',
  },
  {
    id: 'offstage',
    kind: 'Discipline',
    label: 'Keep the big event offstage',
    hint: 'Show only what it changes in the room.',
    pressure: 3,
    brief: 'Keep the most important event offstage. Show only what it changes in the room.',
  },
  {
    id: 'borrowed-object',
    kind: 'Texture',
    label: 'Borrowed, never returned',
    hint: 'Someone carries what belongs to someone else.',
    pressure: 2,
    brief: 'Someone carries an object that belongs to someone else. Never explain how they got it.',
  },
  {
    id: 'bad-weather',
    kind: 'Texture',
    label: 'Weather that disagrees',
    hint: 'The sky works against the plan. It is not a symbol.',
    pressure: 1,
    brief: 'The weather actively works against the main character’s plan, without becoming a symbol.',
  },
  {
    id: 'five-things',
    kind: 'Structure',
    label: 'A list of exactly five',
    hint: 'The fifth item changes the first four.',
    pressure: 2,
    brief: 'Build the middle around a list of exactly five things. The fifth must change the meaning of the first four.',
  },
  {
    id: 'verifiable-lie',
    kind: 'Risk',
    label: 'A lie we can check',
    hint: 'Let a detail already on the page expose it later.',
    pressure: 2,
    brief: 'Include a lie the reader can verify later using a detail already on the page. Do not point at it.',
  },
  {
    id: 'deadline',
    kind: 'Structure',
    label: 'Deadline in line one',
    hint: 'Name the clock immediately. Never extend it.',
    pressure: 1,
    brief: 'Put a deadline in the first line. Do not extend it.',
  },
  {
    id: 'no-villain',
    kind: 'Risk',
    label: 'No villain',
    hint: 'Someone still has to be stopped.',
    pressure: 3,
    brief: 'Nobody is a villain. Someone still has to be stopped.',
  },
  {
    id: 'interrupted',
    kind: 'Risk',
    label: 'Interrupt every explanation',
    hint: 'Unfinished versions pile up.',
    pressure: 2,
    brief: 'Interrupt every attempt to explain something after one sentence. Let the unfinished versions pile up.',
  },
  {
    id: 'one-word',
    kind: 'Texture',
    label: 'One word, three meanings',
    hint: 'Use an ordinary word three ways. Never wink at it.',
    pressure: 2,
    brief: 'Use one ordinary word in three different senses. Never draw attention to the trick.',
  },
  {
    id: 'refusal',
    kind: 'Discipline',
    label: 'One unanswered question',
    hint: 'The question stays the same for the whole piece.',
    pressure: 1,
    brief: 'One character refuses to answer one question for the whole piece. The question never changes.',
  },
  {
    id: 'receipt',
    kind: 'Texture',
    label: 'Evidence from before',
    hint: 'Show something written before the story began.',
    pressure: 2,
    brief: 'Include one piece of written evidence created before the story began. Reveal it late.',
  },
  {
    id: 'last-line-title',
    kind: 'Structure',
    label: 'Title from the last line',
    hint: 'The title must change after the final sentence.',
    pressure: 1,
    brief: 'Use the last spoken line as the title. The title must read differently after the piece.',
  },
];

export const PRESSURE_SUBJECTS = [
  'a family reunion where nobody has told the grandmother about the house sale',
  'a first day at a job everyone else has already quit',
  'a last-minute best-man speech for a wedding that may not happen',
  'a bus stop at 2 a.m. in a town with one taxi',
  'a museum audio guide for an exhibition that has not opened yet',
  'a return visit to a childhood home now owned by strangers',
  'a rooftop dinner during a power cut',
  'a job interview conducted entirely in a lift',
  'a village meeting about a road nobody can find',
  'a recipe being cooked for the first time in someone else’s kitchen',
];

export const DEFAULT_DECK = ['one-room', 'wrong-number', 'no-adjectives'];

const DECK_CLOSERS = [
  'Do not mention the rules or explain what they mean. Let them make the story strange and exact.',
  'No rule may appear as a clever aside. Each one must change what happens on the page.',
  'Do not stop to admire a rule. Make each one change a decision a character makes.',
];

export function constraintById(id) {
  return CONSTRAINTS.find((item) => item.id === id);
}

export function deckPressure(selectedIds = []) {
  return selectedIds.reduce((sum, id) => sum + (constraintById(id)?.pressure || 0), 0);
}

export function pressureReadout(pressure) {
  if (pressure <= 3) {
    return { label: 'A little loose', note: 'Add another rule and watch the story lean.' };
  }
  if (pressure <= 6) {
    return { label: 'Good pressure', note: 'The rules are starting to shape the piece.' };
  }
  if (pressure <= 9) {
    return { label: 'Tight', note: 'Keep every rule. Cut anything that explains them.' };
  }
  return { label: 'Overloaded', note: 'Something will break. Make that the point.' };
}

export function pressureDeck({ subject, selectedIds = [], seed = 1 } = {}) {
  const chosen = selectedIds.map(constraintById).filter(Boolean);
  if (!chosen.length) return null;

  const topic = clean(subject, PRESSURE_SUBJECTS[0], 160);
  const pressure = deckPressure(chosen.map((item) => item.id));
  const readout = pressureReadout(pressure);
  const rng = makeRng(seed);
  const closer = pick(rng, DECK_CLOSERS);

  const prompt = [
    `Write a short story about ${bare(topic)}.`,
    [
      'Treat these rules as load-bearing walls, not decoration:',
      ...chosen.map((item) => `- ${item.brief}`),
    ].join('\n'),
    'If a rule gets in the way, do not drop it. Change the story.',
    `Keep the piece under 900 words. ${closer}`,
    'Before you finish, ask yourself: could this story still work if the rules were removed? If yes, rewrite the parts that could.',
  ].join('\n\n');

  return {
    subject: topic,
    constraints: chosen,
    pressure,
    readout,
    prompt,
  };
}

export function dealHand(selectedIds = [], seed = Date.now(), size = 6) {
  const rng = makeRng(seed);
  const selected = [...new Set(selectedIds)].filter(constraintById);
  const pool = pickMany(
    rng,
    CONSTRAINTS.map((item) => item.id).filter((id) => !selected.includes(id)),
    Math.max(0, size - selected.length),
  );
  return [...selected, ...pool];
}

// ── 4. Un-beige ─────────────────────────────────────────────────────────────

export const BEIGE_SAMPLES = [
  { label: 'Lonely robot', text: 'Write a story about a lonely robot.' },
  { label: 'Magic forest', text: 'A magical adventure in an enchanted forest.' },
  { label: 'Teamwork post', text: 'An inspiring social media post about teamwork.' },
  { label: 'Changing seasons', text: 'Write a poem about the changing seasons.' },
  { label: 'Never give up', text: 'A motivational speech about never giving up.' },
  { label: 'Detective story', text: 'A short story about a detective solving a mystery.' },
];

export const UNBEIGE_OPS = [
  {
    id: 'no-easy-words',
    label: 'No easy words',
    hint: 'Remove the labels, moods, and stock phrases.',
    variants: [
      'Ban the most predictable three words this request would normally produce. Replace each one with a concrete action, object, or detail.',
      'Do not name the feeling or the wonder. Show only what a character does when they think nobody is watching.',
    ],
  },
  {
    id: 'wrong-first-image',
    label: 'Wrong first image',
    hint: 'Open with the image nobody expects.',
    variants: [
      'Open with the least expected concrete image this idea allows. Do not ease into the setting; start there and make it make sense.',
      'Begin with a small, specific inconvenience that belongs to this world. Let the bigger idea arrive late.',
    ],
  },
  {
    id: 'inconvenient-fact',
    label: 'One awkward fact',
    hint: 'Add a detail that refuses to fit.',
    variants: [
      'Include one plain, inconvenient fact that refuses to fit the mood. Do not resolve it and do not turn it into a metaphor.',
      'Give the main character one ordinary obligation that will not pause while the important thing happens.',
    ],
  },
  {
    id: 'disobedient-ending',
    label: 'No neat ending',
    hint: 'Leave one thing genuinely unfinished.',
    variants: [
      'End on an action or an image, not a lesson. Leave one question unanswered, but make the reader feel that the missing answer is specific.',
      'Do not wrap up the idea. Let the last line change the temperature of the piece without explaining what it means.',
    ],
  },
];

export function activeUnbeigeOps(ops = []) {
  return UNBEIGE_OPS.filter((op) => ops.includes(op.id));
}

export function unbeige({ raw, ops = ['no-easy-words', 'wrong-first-image', 'inconvenient-fact'], seed = 1 } = {}) {
  const chosen = activeUnbeigeOps(ops);
  if (!chosen.length) return null;

  const original = clean(raw, BEIGE_SAMPLES[0].text, 900);
  const rng = makeRng(seed);
  const rules = chosen.map((op) => pick(rng, op.variants));

  const prompt = [
    `Original request: "${original}"`,
    'Rewrite it, but follow every rule below:',
    rules.map((rule, index) => `${index + 1}. ${rule}`).join('\n'),
    'Do not write a polite, generic version and then add quirks. Build the piece from the strangest specific thing you can justify.',
    'Before you answer, silently identify the most predictable version of this request. Do not write it. Then write the version that could only come from a person who noticed something everyone else walked past.',
    'If a rule clashes with the request, keep the rule and change how you satisfy the request. If the request asks for a length or format, keep it.',
    'Deliver only the requested piece. No preamble and no explanation of your choices.',
  ].join('\n\n');

  return { raw: original, rules, opIds: chosen.map((op) => op.id), prompt };
}

// ── 5. Last line first ──────────────────────────────────────────────────────

export const ENDINGS = [
  {
    id: 'wrong-apology',
    label: 'The wrong apology',
    line: 'The apology finally arrives, but it is for the wrong thing.',
  },
  {
    id: 'got-away',
    label: 'The getaway',
    line: 'They get away with it, and nobody believes they did.',
  },
  {
    id: 'hollow-win',
    label: 'The hollow win',
    line: 'They win, and it costs them the only person who was cheering.',
  },
  {
    id: 'lie-true',
    label: 'The lie comes true',
    line: 'The lie becomes true, but in the worst possible way.',
  },
  {
    id: 'hidden-thing',
    label: 'The hidden thing',
    line: 'The missing thing was in their hand the whole time.',
  },
  {
    id: 'machine-yes',
    label: 'The machine says yes',
    line: 'The machine finally says yes, and everyone wishes it had said no.',
  },
];

export const LAST_COSTS = [
  {
    id: 'a-secret',
    label: 'A secret',
    phrase: 'a secret they have kept from the person who trusts them most',
  },
  {
    id: 'a-promise',
    label: 'A promise',
    phrase: 'a promise they made when keeping it was easy',
  },
  {
    id: 'good-name',
    label: 'Their good name',
    phrase: 'their reputation as the reasonable one',
  },
  {
    id: 'safe-way',
    label: 'The safe way out',
    phrase: 'the last safe option they had left',
  },
  {
    id: 'small-kindness',
    label: 'A small kindness',
    phrase: 'a small kindness they were not owed',
  },
  {
    id: 'favourite-self',
    label: 'Their favourite self',
    phrase: 'the version of themselves they liked best',
  },
];

const LAST_TURNS = [
  {
    short: 'Offer the easy way out halfway through. They refuse it.',
    long: 'Halfway through, put the easiest possible way out within reach. Make it reasonable. Then have the main character refuse it without explaining why.',
  },
  {
    short: 'Let someone offer a sensible alternative. They say no.',
    long: 'Let someone they trust offer a sensible alternative. The main character declines, and the reason should be visible in what they do next, not in what they say.',
  },
  {
    short: 'Make them choose the harder route when nobody is watching.',
    long: 'Give them a moment alone where the easier choice is available and nobody would know. Make them choose the harder route anyway.',
  },
];

const LAST_PLANTS = [
  {
    short: 'Plant one harmless detail that becomes essential later.',
    long: 'Early on, include one harmless detail that will make the ending possible. Mention it once. Do not draw attention to it.',
  },
  {
    short: 'Give an ordinary object a history. Never call it a clue.',
    long: 'Give an ordinary object one specific history before the ending arrives. Never call it a clue and do not repeat it for emphasis.',
  },
  {
    short: 'Show one odd little habit early. The ending explains it.',
    long: 'Show the main character doing one small, odd thing near the start. Later, the ending proves why they did it.',
  },
];

export function endingById(id) {
  return ENDINGS.find((item) => item.id === id) || ENDINGS[0];
}

export function lastLine({
  who,
  endingId = 'wrong-apology',
  costId = 'a-promise',
  seed = 1,
} = {}) {
  const character = clean(
    who,
    'a night-shift security guard who has been using a borrowed name',
    150,
  );
  const ending = endingById(endingId);
  const cost = LAST_COSTS.find((item) => item.id === costId) || LAST_COSTS[1];
  const rng = makeRng(seed);
  const turn = pick(rng, LAST_TURNS);
  const plant = pick(rng, LAST_PLANTS);

  const prompt = [
    `Write a short story of roughly 900–1,200 words that ends with this exact closing beat: "${ending.line}"`,
    `Main character: ${bare(character)}.`,
    `Make the ending cost them ${cost.phrase}. It must feel surprising for one second and inevitable for the next.`,
    [
      'Work backwards:',
      `- Plant: ${plant.long}`,
      `- Choice: ${turn.long}`,
      `- Last frame: Land on the closing beat above. Do not add a sentence after it.`,
    ].join('\n'),
    'Keep the point of view close and the language plain and concrete. Do not foreshadow with warnings or symbols; let the early detail look ordinary.',
    'When the last beat arrives, stop. No epilogue, no explanation, no final paragraph that tells the reader what it meant.',
  ].join('\n\n');

  return {
    who: bare(character),
    ending,
    cost,
    frames: { plant, turn },
    prompt,
  };
}

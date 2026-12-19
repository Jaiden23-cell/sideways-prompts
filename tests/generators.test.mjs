import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONSTRAINTS,
  ENDINGS,
  UNBEIGE_OPS,
  collide,
  deckPressure,
  dealHand,
  defaultCollision,
  endingById,
  lastLine,
  makeRng,
  pressureDeck,
  randomPair,
  thirdDegree,
  unbeige,
} from '../src/generators.js';
import { extractText } from '../lib/refine.js';

test('the random source is repeatable for a seed', () => {
  const a = makeRng(42);
  const b = makeRng(42);
  assert.deepEqual([a(), a(), a()], [b(), b(), b()]);
});

test('collide puts both worlds in the prompt and changes rules with the seed', () => {
  const one = collide({
    worldA: 'a midnight bus depot',
    worldB: 'a wedding speech with no notes',
    energy: 'wired',
    seed: 7,
  });
  const again = collide({
    worldA: 'a midnight bus depot',
    worldB: 'a wedding speech with no notes',
    energy: 'wired',
    seed: 7,
  });
  const other = collide({
    worldA: 'a midnight bus depot',
    worldB: 'a wedding speech with no notes',
    energy: 'wired',
    seed: 19,
  });
  assert.equal(one.prompt, again.prompt);
  assert.notEqual(one.prompt, other.prompt);
  assert.match(one.prompt, /a midnight bus depot/);
  assert.match(one.prompt, /a wedding speech with no notes/);
  assert.match(one.prompt, /Non-negotiables:/);
});

test('collide falls back cleanly when fields are blank or energy is unknown', () => {
  const result = collide({ worldA: '   ', worldB: '', energy: 'nonsense' });
  assert.equal(result.energy, 'wired');
  assert.match(result.prompt, /lost-and-found desk/);
  assert.match(result.prompt, /heist/);
});

test('defaultCollision and randomPair return usable inputs', () => {
  const defaults = defaultCollision(3);
  assert.ok(defaults.a && defaults.b && defaults.energy);
  const pair = randomPair(3);
  const again = randomPair(3);
  assert.equal(pair.a, again.a);
  assert.equal(pair.b, again.b);
});

test('third degree includes subject, claim, pressure, and the heat rule', () => {
  const result = thirdDegree({
    subject: 'a ferry captain',
    claim: 'the manifest was complete',
    pressure: 'a passenger is listed twice',
    heat: 'hot',
    seed: 4,
  });
  assert.equal(result.heat, 'hot');
  assert.match(result.prompt, /ferry captain/);
  assert.match(result.prompt, /manifest was complete/);
  assert.match(result.prompt, /a passenger is listed twice/);
  assert.match(result.prompt, /Every answer should cost the speaker something/);
});

test('third degree seeds produce different beats but keep the same facts', () => {
  const inputs = {
    subject: 'a ferry captain',
    claim: 'the manifest was complete',
    pressure: 'a passenger is listed twice',
    heat: 'cold',
  };
  const first = thirdDegree({ ...inputs, seed: 1 });
  const second = thirdDegree({ ...inputs, seed: 8 });
  const third = thirdDegree({ ...inputs, seed: 15 });
  assert.ok(new Set([first.prompt, second.prompt, third.prompt]).size > 1);
  for (const result of [first, second, third]) {
    assert.match(result.prompt, /ferry captain/);
    assert.match(result.prompt, /manifest was complete/);
  }
});

test('pressure deck keeps constraint order, adds pressure, and returns null with no cards', () => {
  const selected = ['one-room', 'no-villain', 'last-line-title'];
  const result = pressureDeck({
    subject: 'a village meeting about a road nobody can find',
    selectedIds: selected,
    seed: 11,
  });
  assert.equal(result.pressure, deckPressure(selected));
  assert.equal(result.pressure, 6);
  assert.deepEqual(
    result.constraints.map((item) => item.id),
    selected,
  );
  assert.equal(result.readout.label, 'Good pressure');
  for (const item of result.constraints) {
    assert.ok(result.prompt.includes(item.brief));
  }
  assert.equal(pressureDeck({ selectedIds: [] }), null);
  assert.equal(pressureDeck({ selectedIds: ['not-a-card'] }), null);
});

test('pressure readout changes at its thresholds', () => {
  const low = pressureDeck({ selectedIds: ['deadline'] });
  const high = pressureDeck({ selectedIds: ['backwards', 'offstage', 'no-villain', 'deadline'] });
  assert.equal(low.readout.label, 'A little loose');
  assert.equal(high.readout.label, 'Overloaded');
  assert.equal(deckPressure(), 0);
});

test('dealHand keeps selected cards and does not duplicate cards', () => {
  const hand = dealHand(['one-room', 'deadline'], 123, 6);
  assert.equal(hand.length, 6);
  assert.equal(new Set(hand).size, 6);
  assert.ok(hand.includes('one-room'));
  assert.ok(hand.includes('deadline'));
  const allIds = new Set(CONSTRAINTS.map((item) => item.id));
  assert.ok(hand.every((id) => allIds.has(id)));
});

test('unbeige preserves the request and includes one rule per selected operation', () => {
  const selected = ['no-easy-words', 'inconvenient-fact'];
  const result = unbeige({
    raw: 'Write a story about a lonely robot.',
    ops: selected,
    seed: 2,
  });
  assert.ok(result);
  assert.equal(result.raw, 'Write a story about a lonely robot.');
  assert.equal(result.rules.length, selected.length);
  assert.match(result.prompt, /Original request: "Write a story about a lonely robot\."/);
  assert.match(result.prompt, /1\. /);
  assert.match(result.prompt, /2\. /);
  assert.ok(UNBEIGE_OPS.every((op) => !result.opIds.includes(op.id) || selected.includes(op.id)));
  assert.equal(unbeige({ raw: 'anything', ops: [] }), null);
  assert.equal(unbeige({ raw: '   ', ops: ['no-easy-words'] }).raw.length > 0, true);
});

test('last line builds the prompt around the chosen ending and cost', () => {
  const result = lastLine({
    who: 'a night-shift security guard',
    endingId: 'got-away',
    costId: 'a-secret',
    seed: 5,
  });
  assert.equal(result.ending.id, 'got-away');
  assert.match(result.prompt, /They get away with it, and nobody believes they did\./);
  assert.match(result.prompt, /a night-shift security guard/);
  assert.match(result.prompt, /a secret they have kept from the person who trusts them most/);
  assert.match(result.prompt, /Work backwards:/);
  assert.equal(result.frames.turn.short.length > 0, true);
  assert.equal(endingById('missing').id, ENDINGS[0].id);
  assert.equal(ENDINGS.length, 6);
});

test('last line seed changes the plan, not the ending', () => {
  const prompts = new Set();
  for (let seed = 1; seed <= 8; seed += 1) {
    prompts.add(
      lastLine({
        who: 'a night-shift security guard',
        endingId: 'machine-yes',
        costId: 'good-name',
        seed,
      }).prompt,
    );
  }
  assert.ok(prompts.size > 1);
  for (const prompt of prompts) {
    assert.match(prompt, /The machine finally says yes, and everyone wishes it had said no\./);
  }
});

test('OpenAI response text is extracted from either response shape', () => {
  assert.equal(extractText({ output_text: '  Better prompt.  ' }), 'Better prompt.');
  assert.equal(
    extractText({
      output: [{ content: [{ type: 'output_text', text: 'One' }, { type: 'text', text: 'Two' }] }],
    }),
    'One\nTwo',
  );
  assert.equal(extractText({ output: [] }), '');
  assert.equal(extractText(null), '');
});

/* Aschenjagd – grimdark fitness RPG prototype.
 * Single-file vanilla JS app. All data lives in localStorage on the device.
 * Game rules follow the GDD ("GDD – Grimdark Fitness RPG").
 */
'use strict';

/* ------------------------------------------------------------------ */
/* Constants                                                          */
/* ------------------------------------------------------------------ */

const STORAGE_KEY = 'aschenjagd.v1';

const MUSCLES = {
  quads: 'Beine (vorn)',
  hams: 'Beinbeuger',
  glutes: 'Gesäß',
  chest: 'Brust',
  back: 'Rücken',
  shoulders: 'Schultern',
  biceps: 'Bizeps',
  triceps: 'Trizeps',
  core: 'Bauch',
  calves: 'Waden',
};

const ATTRS = {
  str: { name: 'Stärke', slot: 'weapon', desc: 'Steigerungen und Rekorde' },
  hp: { name: 'Gesundheit', slot: 'armor', desc: 'Harte Sätze pro Woche' },
  end: { name: 'Ausdauer', slot: 'boots', desc: 'Lockere Cardio-Minuten' },
  dex: { name: 'Geschick', slot: 'gloves', desc: 'Harte Cardio-Minuten' },
  dis: { name: 'Disziplin', slot: 'amulet', desc: 'Wochenquests, Ruhetage, Wiegen' },
};

const SLOTS = {
  weapon: { name: 'Waffe', attr: 'str', bases: ['Klinge', 'Axt', 'Streitkolben', 'Kriegshammer', 'Hellebarde'] },
  armor: { name: 'Rüstung', attr: 'hp', bases: ['Kettenhemd', 'Plattenpanzer', 'Lederwams', 'Schuppenpanzer'] },
  boots: { name: 'Stiefel', attr: 'end', bases: ['Stiefel', 'Beinschienen', 'Wanderschuhe'] },
  gloves: { name: 'Handschuhe', attr: 'dex', bases: ['Handschuhe', 'Panzerhandschuhe', 'Fausthüllen'] },
  amulet: { name: 'Amulett', attr: 'dis', bases: ['Amulett', 'Talisman', 'Reliquie', 'Siegelring'] },
};

const SUFFIXES = [
  'der Asche', 'des Wächters', 'der letzten Glut', 'des Eisenschwurs', 'der stillen Gruft',
  'des Pilgers', 'der Morgenwacht', 'des Rabenpfads', 'der Knochenkrone', 'des Aschenkönigs',
  'der grauen Mauer', 'des Rußherolds',
];

const RARITY = {
  common: { name: 'Gewöhnlich', bonus: 1, rank: 0 },
  magic: { name: 'Magisch', bonus: 2, rank: 1 },
  rare: { name: 'Selten', bonus: 4, rank: 2 },
  legendary: { name: 'Legendär', bonus: 6, rank: 3 },
};

// RIR -> effort factor E (GDD: XP-System)
const RIR_FACTOR = { 0: 1.0, 1: 1.0, 2: 0.9, 3: 0.75, 4: 0.4 };

// Placeholder story fragments for Act I. Real lore comes in project phase 3.
const STORY = [
  'Die Glocke von Varrow schlägt zum ersten Mal seit Jahren. Unter der Stadt öffnet sich die Eisengruft, und irgendetwas darin hat deinen Namen geflüstert.',
  'Die erste Kammer riecht nach kaltem Eisen und altem Schweiß. An der Wand: Kerben. Hunderte. Jemand hat hier gezählt, Tag um Tag. Die letzte Kerbe ist frisch.',
  'Ein Wächter aus rostigem Blech versperrt den Gang. Er bewegt sich nicht, doch seine leeren Augen folgen dir. Auf seinem Schild steht ein Wort, das du nicht lesen kannst. Noch nicht.',
  'Die Kerbenzählerin heißt Maren. Sie lebt seit drei Wintern in der Gruft. „Wer jeden Tag kämpft, zerbricht“, sagt sie. „Wer nie kämpft, verrostet. Die Gruft belohnt nur den Rhythmus.“',
  'Hinter dem Blechwächter liegt eine Treppe nach unten. Von dort kommt Wärme. Und ein Geräusch wie Atmen, sehr langsam, sehr groß.',
  'Maren zeigt dir eine Karte aus Leder. Fünf Siegel sind darauf eingebrannt. „Jedes Siegel bricht nur, wenn du stärker zurückkommst, als du gegangen bist.“',
  'Auf der dritten Ebene findest du die Rüstung eines Gefallenen. Sie ist leer. Daneben eine Botschaft, in den Stein gekratzt: „Ich wollte alles an einem Tag.“',
  'Das Atmen ist lauter geworden. Maren nennt es den Schläfer unter Varrow. „Er wacht auf, wenn die Feuer der Stadt verlöschen. Halte deins am Brennen.“',
  'Das Wort auf dem Schild des Blechwächters hat sich verändert. Jetzt kannst du es lesen: WIEDERKEHR. Der Wächter tritt beiseite.',
  'Unten, in der Glut, erkennst du eine zweite Gestalt. Sie trägt dein Gesicht, nur älter, härter. Sie hebt die Hand zum Gruß. Dann ist sie fort.',
  'Das erste Siegel ist warm unter deiner Hand. Maren lächelt zum ersten Mal. „Akt I endet nicht mit einem Sieg“, sagt sie. „Er endet damit, dass du wiederkommst.“',
];

const RETURN_STORY = 'Die Feuer verlöschen. Varrow liegt still, und in der Gruft ist es kalt geworden. Doch die Tür steht noch offen. Ein einziger Schritt hinein genügt, um die Glut neu zu entfachen.';

/* ------------------------------------------------------------------ */
/* Default data (sample week from the GDD)                            */
/* ------------------------------------------------------------------ */

function defaultExercises() {
  // weight = start weight in kg, step = smallest weight increment of the machine
  return [
    { id: 'legpress', name: 'Beinpresse', type: 'strength', muscles: ['quads', 'glutes'], repMin: 8, repMax: 12, sets: 3, step: 5, compound: true, weight: 60, dungeon: 'A' },
    { id: 'chestpress', name: 'Brustpresse', type: 'strength', muscles: ['chest', 'triceps'], repMin: 8, repMax: 12, sets: 3, step: 2.5, compound: false, weight: 30, dungeon: 'A' },
    { id: 'latpull', name: 'Latzug', type: 'strength', muscles: ['back', 'biceps'], repMin: 8, repMax: 12, sets: 3, step: 2.5, compound: false, weight: 35, dungeon: 'A' },
    { id: 'cablecrunch', name: 'Kabel-Crunch', type: 'strength', muscles: ['core'], repMin: 10, repMax: 15, sets: 3, step: 2.5, compound: false, weight: 20, dungeon: 'A' },
    { id: 'legcurl', name: 'Beinbeuger', type: 'strength', muscles: ['hams'], repMin: 8, repMax: 12, sets: 3, step: 2.5, compound: false, weight: 30, dungeon: 'B' },
    { id: 'shoulderpress', name: 'Schulterpresse', type: 'strength', muscles: ['shoulders', 'triceps'], repMin: 8, repMax: 12, sets: 3, step: 2.5, compound: false, weight: 20, dungeon: 'B' },
    { id: 'cablerow', name: 'Kabelrudern sitzend', type: 'strength', muscles: ['back', 'biceps'], repMin: 8, repMax: 12, sets: 3, step: 2.5, compound: false, weight: 35, dungeon: 'B' },
    { id: 'tricepcable', name: 'Trizepsdrücken am Kabel', type: 'strength', muscles: ['triceps'], repMin: 10, repMax: 15, sets: 2, step: 2.5, compound: false, weight: 15, dungeon: 'B' },
    { id: 'bicepcable', name: 'Bizepscurl am Kabel', type: 'strength', muscles: ['biceps'], repMin: 10, repMax: 15, sets: 2, step: 2.5, compound: false, weight: 12.5, dungeon: 'B' },
    { id: 'rower', name: 'Rudergerät', type: 'cardio', minutes: 15 },
    { id: 'bike', name: 'Fahrradergometer', type: 'cardio', minutes: 20 },
    { id: 'treadmill', name: 'Laufband', type: 'cardio', minutes: 20 },
    { id: 'crosstrainer', name: 'Crosstrainer', type: 'cardio', minutes: 20 },
  ];
}

function defaultState() {
  return {
    version: 1,
    createdAt: new Date().toISOString(),
    settings: { maxHr: 190, schedule: 'Mo, Mi, Fr' },
    exercises: defaultExercises(),
    // Cardio finisher per dungeon. 'C' is the optional side quest (cardio only).
    plans: {
      A: { name: 'Kraft A', cardio: 'rower', minutes: 15 },
      B: { name: 'Kraft B', cardio: 'bike', minutes: 20 },
      C: { name: 'Nebenquest', cardio: 'bike', minutes: 40 },
    },
    runs: [],        // finished runs, each with stored result
    weighIns: [],
    equipped: {},    // slot -> item id
    fates: {},       // exercise id -> open fate dungeon
    fateWeeks: {},   // exercise id -> week key of last fate opened (max 1 per week)
    storyIndex: 0,
    active: null,    // run in progress
  };
}

/* ------------------------------------------------------------------ */
/* Storage                                                            */
/* ------------------------------------------------------------------ */

let state = load();

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return Object.assign(defaultState(), JSON.parse(raw));
  } catch (e) {
    console.error('Load failed', e);
  }
  return defaultState();
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

/* ------------------------------------------------------------------ */
/* Date helpers (local time, weeks start on Monday)                   */
/* ------------------------------------------------------------------ */

const DAY_NAMES = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];

function isoDate(d) {
  const z = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
}
function parseDate(s) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}
function today() { return isoDate(new Date()); }
function addDays(s, n) {
  const d = parseDate(s);
  d.setDate(d.getDate() + n);
  return isoDate(d);
}
function weekStart(s) {
  const d = parseDate(s);
  const dow = (d.getDay() + 6) % 7; // Monday = 0
  d.setDate(d.getDate() - dow);
  return isoDate(d);
}
function daysBetween(a, b) {
  return Math.round((parseDate(b) - parseDate(a)) / 86400000);
}
function fmtDate(s) {
  const d = parseDate(s);
  return `${DAY_NAMES[d.getDay()]}, ${d.getDate()}.${d.getMonth() + 1}.`;
}
function isWeekend(s) {
  const dow = parseDate(s).getDay();
  return dow === 0 || dow === 6;
}

/* ------------------------------------------------------------------ */
/* Lookups and small helpers                                          */
/* ------------------------------------------------------------------ */

const exById = (id) => state.exercises.find((e) => e.id === id);
const strengthExercises = () => state.exercises.filter((e) => e.type === 'strength');
const cardioExercises = () => state.exercises.filter((e) => e.type === 'cardio');
const planExercises = (key) => strengthExercises().filter((e) => e.dungeon === key);

function uid() { return Math.random().toString(36).slice(2, 10); }
function fmtKg(n) { return (Math.round(n * 100) / 100).toLocaleString('de-DE'); }
function roundToStep(w, step) { return Math.round(w / step) * step; }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function runsInWeek(wk, excludeId) {
  return state.runs.filter((r) => weekStart(r.date) === wk && r.id !== excludeId);
}

/** Sessions (runs) that contain sets of an exercise, oldest first. */
function sessionsOf(exId, runs = state.runs) {
  return runs
    .filter((r) => r.sets.some((s) => s.exId === exId))
    .map((r) => ({ date: r.date, runId: r.id, sets: r.sets.filter((s) => s.exId === exId) }));
}

/** A day counts as rest when there is no strength set and no hard cardio. */
function dayIsRest(date, runs = state.runs) {
  return !runs.some((r) => r.date === date && (r.sets.length > 0 || r.cardio.some((c) => c.zone === 'hard')));
}

/** Count consecutive non-rest days ending the day before `date`. */
function trainingStreakBefore(date, runs = state.runs) {
  let n = 0;
  let d = addDays(date, -1);
  while (!dayIsRest(d, runs) && n < 30) { n++; d = addDays(d, -1); }
  return n;
}

/** Campfire buff: the previous day was a rest day (GDD: Rast am Lagerfeuer). */
function campfireActive(date, runs = state.runs) {
  return dayIsRest(addDays(date, -1), runs) && trainingStreakBefore(date, runs) < 6;
}

/** Totals derived from all stored run results and weigh-ins. */
function totals() {
  const t = { xp: 0, attr: { str: 0, hp: 0, end: 0, dex: 0, dis: 0 } };
  for (const r of state.runs) {
    t.xp += r.result.xp;
    for (const k in r.result.attr) t.attr[k] += r.result.attr[k];
  }
  for (const w of state.weighIns) {
    t.xp += w.xp || 0;
    t.attr.dis += w.xp || 0;
  }
  return t;
}

function attrPoints(attrXp) { return Math.floor(attrXp / 100); }

function levelInfo(xp) {
  let level = 1;
  let need = 400;
  let rest = xp;
  while (rest >= need) {
    rest -= need;
    level++;
    need = Math.round(400 * Math.pow(level, 1.3));
  }
  return { level, into: rest, need };
}

function allItems() {
  return state.runs.flatMap((r) => r.result.loot || []);
}

function gearBonus(attr) {
  const slot = ATTRS[attr].slot;
  const id = state.equipped[slot];
  const item = id && allItems().find((i) => i.id === id);
  return item ? item.bonus : 0;
}

function disciplineMultiplier(disXp) {
  // +1 % XP per 10 discipline points, max +25 %
  return Math.min(0.25, Math.floor(attrPoints(disXp) / 10) * 0.01);
}

/* ------------------------------------------------------------------ */
/* Cardio zones                                                       */
/* ------------------------------------------------------------------ */

function zoneFor(entry) {
  if (entry.mode === 'effort') {
    if (entry.effort <= 4) return 'easy';
    if (entry.effort <= 6) return 'mid';
    return 'hard';
  }
  const pct = entry.hr / state.settings.maxHr;
  if (pct < 0.7) return 'easy';
  if (pct < 0.8) return 'mid';
  return 'hard';
}
const ZONE_LABEL = { easy: 'Zone 1–2 locker', mid: 'Zone 3 mittel', hard: 'Zone 4–5 hart' };
const ZONE_XP = { easy: 1.0, mid: 1.2, hard: 2.0 };

/* ------------------------------------------------------------------ */
/* Scoring (XP formulas from the GDD)                                 */
/* ------------------------------------------------------------------ */

/**
 * Score a run against all runs that happened before it in the same week.
 * Returns a full result incl. XP breakdown; does not touch loot or fates.
 */
function scoreBase(run) {
  const wk = weekStart(run.date);
  const prior = runsInWeek(wk, run.id);
  const lines = [];
  const attr = { str: 0, hp: 0, end: 0, dex: 0, dis: 0 };
  let base = 0;

  // --- Strength: XP_set = 10 * E_RIR * N_week (by primary muscle) ---
  const muscleCount = {};
  for (const r of prior) for (const s of r.sets) {
    const m = exById(s.exId)?.muscles[0];
    if (m) muscleCount[m] = (muscleCount[m] || 0) + 1;
  }
  let setXp = 0;
  let cappedSets = 0;
  for (const s of run.sets) {
    const ex = exById(s.exId);
    const m = ex?.muscles[0];
    if (!m) continue;
    muscleCount[m] = (muscleCount[m] || 0) + 1;
    const c = muscleCount[m];
    const n = c <= 10 ? 1 : c <= 20 ? 0.5 : 0;
    if (n === 0) cappedSets++;
    setXp += 10 * RIR_FACTOR[Math.min(4, s.rir)] * n;
  }
  if (run.sets.length) {
    lines.push([`${run.sets.length} Sätze`, setXp]);
    attr.hp += setXp;
    base += setXp;
  }
  if (cappedSets) lines.push([`${cappedSets} Sätze über 20 pro Muskel: keine XP (Erholung schlägt Volumen)`, 0]);

  // --- Cardio: XP per minute by zone, hard share capped at 20 %, >300 min/week at 25 % ---
  let priorTotal = 0;
  let priorHard = 0;
  for (const r of prior) for (const c of r.cardio) {
    priorTotal += c.minutes;
    if (c.zone === 'hard') priorHard += c.minutes;
  }
  const runMinutes = run.cardio.reduce((a, c) => a + c.minutes, 0);
  const weekTotal = priorTotal + runMinutes;
  let hardFullLeft = Math.max(0, 0.2 * weekTotal - priorHard);
  let minuteIndex = priorTotal;
  for (const c of run.cardio) {
    let xp = 0;
    for (let i = 0; i < c.minutes; i++) {
      minuteIndex++;
      let v = ZONE_XP[c.zone];
      if (c.zone === 'hard') {
        if (hardFullLeft >= 1) hardFullLeft -= 1;
        else v *= 0.5;
      }
      if (minuteIndex > 300) v *= 0.25;
      xp += v;
    }
    xp = Math.round(xp);
    lines.push([`${exById(c.exId)?.name || 'Cardio'}: ${c.minutes} Min. (${ZONE_LABEL[c.zone]})`, xp]);
    if (c.zone === 'hard') attr.dex += xp; else attr.end += xp;
    base += xp;
  }

  // --- Weekly quest (Act I: 3 runs on different days) ---
  const priorDays = new Set(prior.map((r) => r.date));
  const daysAfter = new Set([...priorDays, run.date]);
  const questDone = priorDays.size < 3 && daysAfter.size >= 3;
  if (questDone) {
    lines.push(['Wochenquest erfüllt (3 Runs)', 200]);
    attr.dis += 200;
    base += 200;
  }

  // --- Rest day kept -> campfire buff and +20 discipline ---
  const others = state.runs.filter((r) => r.id !== run.id);
  const campfire = campfireActive(run.date, others);
  if (campfire) {
    lines.push(['Ruhetag eingehalten', 20]);
    attr.dis += 20;
    base += 20;
  }

  return { lines, attr, base, campfire, questDone, cappedSets };
}

/**
 * Check personal records (boss kills) and fate dungeons for a finished run.
 * Mutates state.fates / state.fateWeeks. Returns events for the result screen.
 */
function resolveProgression(run) {
  const events = { boss: [], fateWon: [], fateFailed: [], fateGaveUp: [], fateOpened: [] };
  const others = state.runs.filter((r) => r.id !== run.id);
  const wk = weekStart(run.date);
  const exIds = [...new Set(run.sets.map((s) => s.exId))];

  for (const exId of exIds) {
    const ex = exById(exId);
    if (!ex) continue;
    const sets = run.sets.filter((s) => s.exId === exId);
    const prevSessions = sessionsOf(exId, others).filter((s) => s.date <= run.date);
    const learning = prevSessions.length < 2; // first 2 sessions = technique phase

    // Boss kill: best estimated 1RM (Epley) beats every earlier session.
    // A won fate dungeon already rewards the same lift, so it is not counted twice.
    if (!learning && !state.fates[exId]) {
      const e1rm = (s) => s.weight * (1 + s.reps / 30);
      const best = Math.max(...sets.map(e1rm));
      const prevBest = Math.max(...prevSessions.flatMap((p) => p.sets).map(e1rm));
      if (best > prevBest + 0.01) events.boss.push(ex);
    }

    // Open fate dungeon: was the new target reached?
    const fate = state.fates[exId];
    if (fate) {
      const atTarget = sets.filter((s) => s.weight >= fate.weight - 0.01 && s.reps >= ex.repMin);
      if (atTarget.length >= ex.sets) {
        events.fateWon.push({ ex, fate });
        delete state.fates[exId];
      } else {
        fate.attempts += 1;
        if (fate.attempts >= 2) {
          events.fateGaveUp.push({ ex, fate });
          delete state.fates[exId];
        } else {
          events.fateFailed.push({ ex, fate });
        }
      }
      continue;
    }

    // Is a new progression due? Two sessions in a row: all working sets at the
    // top of the rep range with at least 1 RIR (double progression).
    if (learning) continue;
    if (state.fateWeeks[exId] === wk) continue; // max one fate per exercise and week
    const lastTwo = [...prevSessions.slice(-1), { date: run.date, sets }];
    const topped = (ss) => {
      const work = ss.slice(0, ex.sets);
      return work.length >= ex.sets && work.every((s) => s.reps >= ex.repMax && s.rir >= 1);
    };
    if (lastTwo.length === 2 && lastTwo.every((s) => topped(s.sets))) {
      const current = Math.max(...sets.map((s) => s.weight));
      const pct = ex.compound ? 0.05 : 0.025;
      let target = roundToStep(current * (1 + pct), ex.step);
      if (target < current + ex.step) target = current + ex.step;
      const fateNew = { weight: target, from: current, reps: ex.repMin, sets: ex.sets, attempts: 0, openedAt: run.date };
      state.fates[exId] = fateNew;
      state.fateWeeks[exId] = wk;
      events.fateOpened.push({ ex, fate: fateNew });
    }
  }
  return events;
}

/* ------------------------------------------------------------------ */
/* Loot                                                               */
/* ------------------------------------------------------------------ */

function makeItem(rarity, opts = {}) {
  const slotKey = opts.slot || pick(Object.keys(SLOTS));
  const slot = SLOTS[slotKey];
  const base = pick(slot.bases);
  let name = `${base} ${pick(SUFFIXES)}`;
  let bonus = RARITY[rarity].bonus;
  let note = '';
  if (rarity === 'legendary' && opts.fate) {
    const pctUp = Math.max(1, Math.round(((opts.fate.weight - opts.fate.from) / opts.fate.from) * 100));
    bonus = Math.min(10, pctUp);
    name = `${base} des gebrochenen Siegels`;
    note = `Geschmiedet aus deinem Sieg: ${opts.ex.name} ${fmtKg(opts.fate.weight)} kg statt ${fmtKg(opts.fate.from)} kg.`;
  }
  return { id: uid(), rarity, slot: slotKey, name, bonus, attr: slot.attr, note };
}

/** Rarity roll with completeness gate and pity protection. */
function rollRarity(completeness, pity) {
  if (pity >= 10) return 'rare';
  const r = Math.random() * 100;
  let rarity = r < 1 ? 'legendary' : r < 10 ? 'rare' : r < 40 ? 'magic' : 'common';
  if (completeness < 0.8) rarity = 'common'; // magic+ needs >= 80 % of the plan
  return rarity;
}

function runsSinceRare(runs) {
  let n = 0;
  for (let i = runs.length - 1; i >= 0; i--) {
    if ((runs[i].result.loot || []).some((it) => RARITY[it.rarity].rank >= 2)) break;
    n++;
  }
  return n;
}

function completenessOf(run) {
  const plan = state.plans[run.plan];
  const plannedSets = run.plan === 'C' ? 0 : planExercises(run.plan).reduce((a, e) => a + e.sets, 0);
  const plannedMin = plan?.minutes || 0;
  const doneSets = run.sets.length;
  const doneMin = run.cardio.reduce((a, c) => a + c.minutes, 0);
  const parts = [];
  if (plannedSets) parts.push(Math.min(1, doneSets / plannedSets));
  if (plannedMin) parts.push(Math.min(1, doneMin / plannedMin));
  if (!parts.length) return 1;
  return parts.reduce((a, b) => a + b, 0) / parts.length;
}

/* ------------------------------------------------------------------ */
/* Finishing a run                                                    */
/* ------------------------------------------------------------------ */

function finishRun() {
  const run = state.active;
  if (!run) return;
  if (!run.sets.length && !run.cardio.length) {
    toast('Trag mindestens einen Satz oder eine Cardio-Einheit ein.');
    return;
  }
  const before = totals();
  const prevLastRun = state.runs.length ? state.runs[state.runs.length - 1].date : null;
  const score = scoreBase(run);
  const prog = resolveProgression(run);

  const attr = { ...score.attr };
  const lines = [...score.lines];
  let base = score.base;

  for (const ex of prog.boss) {
    lines.push([`Bosskill: neuer Rekord bei ${ex.name}`, 100]);
    attr.str += 100;
    base += 100;
  }
  for (const { ex } of prog.fateWon) {
    lines.push([`Schicksals-Dungeon bezwungen: ${ex.name}`, 150]);
    attr.str += 150;
    base += 150;
  }

  // Multipliers: discipline (max +25 %) and campfire (+15 %)
  const disMult = disciplineMultiplier(before.attr.dis);
  const campMult = score.campfire ? 0.15 : 0;
  const factor = (1 + disMult) * (1 + campMult);
  const xp = Math.round(base * factor);
  const attrOut = {};
  for (const k in attr) attrOut[k] = Math.round(attr[k] * factor * (1 + gearBonus(k) / 100));

  // Loot
  const loot = [];
  const completeness = completenessOf(run);
  const pity = runsSinceRare(state.runs);
  loot.push(makeItem(rollRarity(completeness, pity)));
  if (score.questDone) loot.push(makeItem('rare'));
  if (prog.boss.length) loot.push(makeItem('rare'));
  for (const f of prog.fateWon) loot.push(makeItem('legendary', { fate: f.fate, ex: f.ex, slot: 'weapon' }));
  for (const f of prog.fateGaveUp) loot.push(makeItem('rare'));

  // Story fragment (return story after a long break)
  let story;
  const longBreak = prevLastRun && daysBetween(prevLastRun, run.date) > 7;
  if (longBreak) story = RETURN_STORY;
  else {
    story = STORY[Math.min(state.storyIndex, STORY.length - 1)];
    if (state.storyIndex < STORY.length - 1) state.storyIndex++;
  }

  run.result = {
    xp, attr: attrOut, lines, factor, disMult, campfire: score.campfire,
    loot, story, completeness, events: {
      boss: prog.boss.map((e) => e.name),
      fateWon: prog.fateWon.map((f) => `${f.ex.name}: ${fmtKg(f.fate.weight)} kg`),
      fateFailed: prog.fateFailed.map((f) => f.ex.name),
      fateGaveUp: prog.fateGaveUp.map((f) => f.ex.name),
      fateOpened: prog.fateOpened.map((f) => `${f.ex.name}: ${fmtKg(f.fate.weight)} kg × ${f.fate.reps}`),
    },
  };
  run.finishedAt = new Date().toISOString();
  state.runs.push(run);
  state.runs.sort((a, b) => (a.date + (a.finishedAt || '')).localeCompare(b.date + (b.finishedAt || '')));
  state.active = null;

  // Auto-equip upgrades
  for (const it of loot) {
    const cur = state.equipped[it.slot];
    const curItem = cur && allItems().find((i) => i.id === cur);
    if (!curItem || it.bonus > curItem.bonus) state.equipped[it.slot] = it.id;
  }

  const after = totals();
  run.result.levelUp = levelInfo(after.xp).level > levelInfo(before.xp).level ? levelInfo(after.xp).level : 0;
  save();
  ui.view = 'result';
  ui.resultId = run.id;
  render();
}

/* ------------------------------------------------------------------ */
/* Starting and editing an active run                                 */
/* ------------------------------------------------------------------ */

function nextPlan() {
  const lastStrength = [...state.runs].reverse().find((r) => r.plan === 'A' || r.plan === 'B');
  return lastStrength?.plan === 'A' ? 'B' : 'A';
}

function startRun(plan) {
  const exIds = plan === 'C' ? [] : planExercises(plan).map((e) => e.id);
  state.active = {
    id: uid(), date: today(), plan, startedAt: new Date().toISOString(),
    order: exIds, exIndex: 0, sets: [], cardio: [],
    stage: exIds.length ? 'strength' : 'cardio',
    draft: null,
  };
  prepareDraft();
  save();
  ui.view = 'run';
  render();
}

/** Last performance of an exercise: weights and reps per set. */
function lastPerformance(exId) {
  const s = sessionsOf(exId);
  return s.length ? s[s.length - 1] : null;
}

function prepareDraft() {
  const run = state.active;
  if (!run) return;
  if (run.stage === 'strength') {
    const exId = run.order[run.exIndex];
    const ex = exById(exId);
    if (!ex) return;
    const done = run.sets.filter((s) => s.exId === exId);
    const last = lastPerformance(exId);
    const fate = state.fates[exId];
    let weight = ex.weight;
    let reps = ex.repMin;
    if (done.length) {
      weight = done[done.length - 1].weight;
      reps = done[done.length - 1].reps;
    } else if (last) {
      weight = last.sets[0].weight;
      reps = last.sets[0].reps;
    }
    if (fate && !done.length) { weight = fate.weight; reps = fate.reps; }
    if (last && !fate && done.length < last.sets.length) reps = last.sets[done.length].reps;
    run.draft = { exId, weight, reps, rir: 2 };
  } else {
    const plan = state.plans[run.plan];
    run.draft = { exId: plan.cardio, minutes: plan.minutes, km: '', mode: 'effort', effort: run.plan === 'C' ? 3 : 3, hr: 130 };
  }
}

function logSet() {
  const run = state.active;
  const d = run.draft;
  run.sets.push({ exId: d.exId, weight: d.weight, reps: d.reps, rir: d.rir, ts: new Date().toISOString() });
  const ex = exById(d.exId);
  const done = run.sets.filter((s) => s.exId === d.exId).length;
  if (run.sets.length === 1) toast('Die Schwelle ist überschritten. Dieser Run zählt bereits.');
  if (done >= ex.sets) advanceExercise();
  else prepareDraft();
  save();
  render();
}

function advanceExercise() {
  const run = state.active;
  run.exIndex++;
  if (run.exIndex >= run.order.length) {
    run.stage = 'cardio';
  }
  prepareDraft();
}

function logCardio() {
  const run = state.active;
  const d = run.draft;
  if (!d.minutes || d.minutes < 1) { toast('Wie viele Minuten?'); return; }
  const entry = { exId: d.exId, minutes: d.minutes, km: d.km ? Number(d.km) : null, mode: d.mode, effort: d.effort, hr: d.hr };
  entry.zone = zoneFor(entry);
  run.cardio.push(entry);
  run.stage = 'done';
  save();
  render();
}

/* ------------------------------------------------------------------ */
/* UI state                                                           */
/* ------------------------------------------------------------------ */

const ui = { view: state.active ? 'run' : 'board', resultId: null, editEx: null };

function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => { el.hidden = true; }, 3200);
}

/* ------------------------------------------------------------------ */
/* Views                                                              */
/* ------------------------------------------------------------------ */

function weekMuscleSets(wk) {
  const counts = {};
  for (const r of runsInWeek(wk)) for (const s of r.sets) {
    for (const m of exById(s.exId)?.muscles || []) counts[m] = (counts[m] || 0) + 1;
  }
  return counts;
}

function viewBoard() {
  const t = today();
  const wk = weekStart(t);
  const weekRuns = runsInWeek(wk);
  const runDays = new Set(weekRuns.map((r) => r.date));
  const lv = levelInfo(totals().xp);
  const plan = nextPlan();
  const lastRun = state.runs[state.runs.length - 1];
  const longBreak = lastRun && daysBetween(lastRun.date, t) > 7;
  const camp = campfireActive(t);
  const doneToday = runDays.has(t);
  const cardioMin = weekRuns.reduce((a, r) => a + r.cardio.reduce((b, c) => b + c.minutes, 0), 0);

  const pips = [0, 1, 2, 3, 4, 5, 6].map((i) => {
    const d = addDays(wk, i);
    const cls = ['pip', runDays.has(d) ? 'done' : '', i >= 5 ? 'rest' : '', d === t ? 'today' : ''].join(' ');
    return `<div class="${cls}">${DAY_NAMES[parseDate(d).getDay()]}</div>`;
  }).join('');

  // All open fate seals in one compact card; seals of today's dungeon first.
  const fateEntries = Object.entries(state.fates)
    .map(([exId, f]) => ({ ex: exById(exId), f }))
    .filter((x) => x.ex)
    .sort((a, b) => (b.ex.dungeon === plan) - (a.ex.dungeon === plan));
  const fates = fateEntries.length ? `<div class="card seal">
      <h3 class="r-legendary">Schicksals-Siegel (${fateEntries.length})</h3>
      <p class="muted small">Deine Daten zeigen: Hier bist du bereit für mehr. Schaffst du das neue Ziel, fällt ein legendärer Gegenstand. Scheitern kostet nichts.</p>
      <table class="mini">${fateEntries.map(({ ex, f }) => `<tr><td>${esc(ex.name)}${ex.dungeon === plan ? ' <span class="tag ember">heute</span>' : ''}</td><td>${fmtKg(f.weight)} kg statt ${fmtKg(f.from)}, ${f.sets} × ${f.reps}</td></tr>`).join('')}</table>
    </div>` : '';

  let main;
  if (isWeekend(t) && !doneToday) {
    main = `<div class="card calm"><h2>Lagerfeuer</h2>
      <p>Heute ist Rast. Ruhe lädt die <b>Glut des Lagerfeuers</b> auf: +15 % XP auf deinen nächsten Run am Montag.</p>
      <p class="muted small">Lockeres Gehen oder Mobility ist erlaubt.</p></div>`;
  } else if (doneToday) {
    main = `<div class="card calm"><h2>Für heute vollbracht</h2>
      <p>Der Run von heute ist eingetragen. Ruh dich aus, morgen wartet die Gruft wieder.</p></div>`;
  } else {
    const exList = planExercises(plan).map((e) => esc(e.name)).join(', ');
    main = `<div class="card ember">
      ${longBreak ? `<p class="story">${RETURN_STORY}</p><div class="hint">Rückkehr-Quest: Eine einzige Übung genügt heute. Nichts ist verloren.</div>` : ''}
      <p class="muted">Heutiger Dungeon</p>
      <h2 style="margin-top:0">${state.plans[plan].name}</h2>
      <p class="small">${exList}; danach ${state.plans[plan].minutes} Min. ${esc(exById(state.plans[plan].cardio)?.name || '')}</p>
      ${camp ? '<p><span class="tag ember">Glut des Lagerfeuers: +15 % XP</span></p>' : ''}
      <button class="primary big" data-action="start" data-plan="${plan}">Zur Jagd aufbrechen</button>
      <p class="muted small center" style="margin-top:8px">Eine einzige Übung zählt schon als Run.</p>
    </div>
    <button class="full ghost" data-action="start" data-plan="C">Nebenquest: nur Cardio</button>`;
  }

  const counts = weekMuscleSets(wk);
  const muscleRows = Object.entries(MUSCLES).filter(([m]) => counts[m]).map(([m, name]) =>
    `<tr><td>${name}</td><td>${counts[m]}${counts[m] > 20 ? ' <span class="tag warn">über 20</span>' : ''}</td></tr>`).join('');

  return `
    <div class="spread"><h1>Aschenjagd</h1><span class="tag">Stufe ${lv.level}</span></div>
    <p class="muted">${fmtDate(t)} · Akt I: Die Eisengruft</p>
    ${main}
    ${fates}
    <div class="card">
      <div class="spread"><h3>Wochenquest</h3><span class="${runDays.size >= 3 ? 'r-rare' : 'muted'}">${Math.min(runDays.size, 3)} / 3 Runs</span></div>
      <div class="pips">${pips}</div>
      <p class="muted small" style="margin-top:8px">Belohnung: +200 Disziplin und eine seltene Beute. Ein verpasster Tag lässt sich am nächsten Wochentag nachholen.</p>
    </div>
    <div class="card">
      <h3>Diese Woche</h3>
      <div class="stat"><span>Cardio-Minuten</span><span class="val">${cardioMin}</span></div>
      ${muscleRows ? `<table class="mini"><tr><th>Muskelgruppe</th><th>Sätze</th></tr>${muscleRows}</table>` : '<p class="muted small">Noch keine Sätze diese Woche.</p>'}
      <p class="muted small" style="margin-top:8px">Muskelgruppen- und Cardio-Ziele kommen ab Akt II dazu.</p>
    </div>`;
}

function viewRun() {
  const run = state.active;
  if (!run) { ui.view = 'board'; return viewBoard(); }
  const plan = state.plans[run.plan];
  const d = run.draft;
  let body = '';

  if (run.stage === 'strength' && d) {
    const ex = exById(d.exId);
    const done = run.sets.filter((s) => s.exId === ex.id);
    const last = lastPerformance(ex.id);
    const fate = state.fates[ex.id];
    const learning = sessionsOf(ex.id).length < 2;
    const recent = state.runs.some((r) => daysBetween(r.date, run.date) <= 1 && r.date !== run.date
      && r.sets.some((s) => exById(s.exId)?.muscles[0] === ex.muscles[0]));
    const weekSets = (weekMuscleSets(weekStart(run.date))[ex.muscles[0]] || 0)
      + run.sets.filter((s) => exById(s.exId)?.muscles[0] === ex.muscles[0]).length;

    body = `
      <div class="card ember">
        <div class="spread"><span class="muted small">Übung ${run.exIndex + 1} von ${run.order.length}</span><span class="tag">Satz ${done.length + 1} / ${ex.sets}</span></div>
        <h2 style="margin-top:4px">${esc(ex.name)}</h2>
        <p class="small">Ziel: ${ex.sets} × ${ex.repMin}–${ex.repMax}, 1–3 Wdh. in Reserve</p>
        ${last ? `<p class="muted small">Letztes Mal (${fmtDate(last.date)}): ${last.sets.map((s) => `${fmtKg(s.weight)}×${s.reps}`).join(', ')}</p>` : ''}
        ${fate ? `<div class="hint">Schicksals-Siegel: ${ex.sets} × ${fate.reps} mit ${fmtKg(fate.weight)} kg bricht es.</div>` : ''}
        ${learning ? '<div class="hint">Lernphase: Die ersten 2 Einheiten mit leichtem Gewicht, Technik zuerst.</div>' : ''}
        ${recent ? '<div class="hint warn">Diese Muskelgruppe wurde in den letzten 48 Stunden hart trainiert. Nur ein Hinweis, keine Strafe.</div>' : ''}
        ${weekSets >= 20 ? '<div class="hint warn">Über 20 Sätze diese Woche für diesen Muskel: keine weiteren XP. Erholung schlägt Volumen.</div>' : ''}

        <div class="stepper">
          <button data-action="adj" data-field="weight" data-delta="-${ex.step}">−</button>
          <div class="val"><b>${fmtKg(d.weight)}</b><span>kg</span></div>
          <button data-action="adj" data-field="weight" data-delta="${ex.step}">+</button>
        </div>
        <div class="stepper">
          <button data-action="adj" data-field="reps" data-delta="-1">−</button>
          <div class="val"><b>${d.reps}</b><span>Wiederholungen</span></div>
          <button data-action="adj" data-field="reps" data-delta="1">+</button>
        </div>
        <label>Wie viele Wiederholungen wären noch gegangen? (RIR)</label>
        <div class="choice c5">${[0, 1, 2, 3, 4].map((v) => `<button class="${d.rir === v ? 'sel' : ''}" data-action="rir" data-v="${v}">${v === 4 ? '4+' : v}</button>`).join('')}</div>
        <button class="primary big" style="margin-top:12px" data-action="logset">Satz eintragen</button>
        ${done.length ? `<ul class="setlist">${done.map((s, i) => `<li><span>Satz ${i + 1}</span><span>${fmtKg(s.weight)} kg × ${s.reps}, RIR ${s.rir === 4 ? '4+' : s.rir}</span></li>`).join('')}</ul>` : ''}
      </div>
      <div class="row">
        <button class="grow" data-action="skipex">Übung überspringen</button>
        <button class="grow" data-action="tocardio">Zum Cardio</button>
      </div>`;
  } else if (run.stage === 'cardio' && d) {
    const opts = cardioExercises().map((e) => `<option value="${e.id}" ${e.id === d.exId ? 'selected' : ''}>${esc(e.name)}</option>`).join('');
    body = `
      <div class="card ember">
        <h2 style="margin-top:0">Cardio</h2>
        <p class="muted small">Geplant: ${plan.minutes} Min. Wenn du keine Kraft mehr hast, ist das kein Problem: einfach „Run beenden“.</p>
        <label>Gerät</label>
        <select data-action="cardioex">${opts}</select>
        <div class="stepper">
          <button data-action="adj" data-field="minutes" data-delta="-5">−5</button>
          <div class="val"><b>${d.minutes}</b><span>Minuten</span></div>
          <button data-action="adj" data-field="minutes" data-delta="5">+5</button>
        </div>
        <label>Distanz in km (optional)</label>
        <input type="number" inputmode="decimal" step="0.1" min="0" value="${d.km}" data-action="km" placeholder="z. B. 3,5">
        <label>Erfassen über</label>
        <div class="choice c2">
          <button class="${d.mode === 'effort' ? 'sel' : ''}" data-action="mode" data-v="effort">Anstrengung</button>
          <button class="${d.mode === 'hr' ? 'sel' : ''}" data-action="mode" data-v="hr">Puls (Watch)</button>
        </div>
        ${d.mode === 'effort' ? `
          <label>Anstrengung 1–10 (1–4 locker, 5–6 mittel, 7–10 hart)</label>
          <div class="choice c5">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((v) => `<button class="${d.effort === v ? 'sel' : ''}" data-action="effort" data-v="${v}">${v}</button>`).join('')}</div>`
        : `<div class="stepper">
            <button data-action="adj" data-field="hr" data-delta="-5">−5</button>
            <div class="val"><b>${d.hr}</b><span>Ø Puls</span></div>
            <button data-action="adj" data-field="hr" data-delta="5">+5</button>
          </div>`}
        <p class="muted small">Zone: ${ZONE_LABEL[zoneFor(d)]}</p>
        <button class="primary big" style="margin-top:8px" data-action="logcardio">Cardio eintragen</button>
      </div>`;
  }

  const summary = `
    <div class="card">
      <h3>Bisher in diesem Run</h3>
      ${run.sets.length || run.cardio.length ? `<ul class="setlist">
        ${run.sets.map((s) => `<li><span>${esc(exById(s.exId)?.name || '?')}</span><span>${fmtKg(s.weight)} × ${s.reps}</span></li>`).join('')}
        ${run.cardio.map((c) => `<li><span>${esc(exById(c.exId)?.name || 'Cardio')}</span><span>${c.minutes} Min.</span></li>`).join('')}
      </ul>` : '<p class="muted small">Noch nichts eingetragen.</p>'}
      ${run.sets.length ? '<button class="full" style="margin-top:8px" data-action="undo">Letzten Satz löschen</button>' : ''}
    </div>`;

  return `
    <div class="spread"><h1>${plan.name}</h1><span class="muted small">${fmtDate(run.date)}</span></div>
    ${run.stage === 'done' ? `<div class="card ember"><h2 style="margin-top:0">Der Dungeon ist geräumt</h2><p>Zeit für die Beute.</p></div>` : body}
    <button class="primary big" data-action="finish" ${run.sets.length || run.cardio.length ? '' : 'disabled'}>Run beenden und Beute ziehen</button>
    ${summary}
    <button class="full ghost danger" data-action="abort">Run abbrechen (nichts speichern)</button>`;
}

function itemHtml(it, extra = '') {
  return `<div class="item loot-reveal">
    <div class="name r-${it.rarity}">${esc(it.name)}</div>
    <div class="muted small">${RARITY[it.rarity].name} · ${SLOTS[it.slot].name} · +${it.bonus} % ${ATTRS[it.attr].name}-XP</div>
    ${it.note ? `<div class="small">${esc(it.note)}</div>` : ''}
    ${extra}
  </div>`;
}

function viewResult() {
  const run = state.runs.find((r) => r.id === ui.resultId);
  if (!run) { ui.view = 'board'; return viewBoard(); }
  const r = run.result;
  const lv = levelInfo(totals().xp);
  const ev = r.events;
  const evHtml = [
    ...ev.boss.map((n) => `<div class="hint">Bosskill! Neuer persönlicher Rekord bei ${esc(n)}.</div>`),
    ...ev.fateWon.map((n) => `<div class="hint">Das Siegel ist gebrochen: ${esc(n)}.</div>`),
    ...ev.fateFailed.map((n) => `<div class="hint">Das Siegel hält (${esc(n)}). Keine Strafe, das Portal bleibt offen.</div>`),
    ...ev.fateGaveUp.map((n) => `<div class="hint">Das Siegel hält weiter (${esc(n)}). Bleib vorerst beim alten Gewicht. Als Trost fällt eine seltene Beute.</div>`),
    ...ev.fateOpened.map((n) => `<div class="hint">Ein Schicksals-Siegel erscheint: ${esc(n)}. Deine Daten zeigen, dass du bereit bist.</div>`),
  ].join('');

  return `
    <h1 class="center">Beute</h1>
    ${r.levelUp ? `<div class="card ember center"><h2 class="r-legendary" style="margin:0">Stufe ${r.levelUp} erreicht</h2></div>` : ''}
    <div class="card">${r.loot.map((it) => itemHtml(it)).join('')}</div>
    ${evHtml}
    <div class="card">
      <div class="spread"><h3>XP</h3><span class="val" style="font-family:var(--serif);font-size:24px;color:var(--gold)">+${r.xp}</span></div>
      <table class="mini">${r.lines.map(([l, v]) => `<tr><td>${esc(l)}</td><td>${Math.round(v)}</td></tr>`).join('')}
        ${r.disMult ? `<tr><td>Disziplin-Bonus</td><td>+${Math.round(r.disMult * 100)} %</td></tr>` : ''}
        ${r.campfire ? '<tr><td>Glut des Lagerfeuers</td><td>+15 %</td></tr>' : ''}
      </table>
      <p class="muted small" style="margin-top:8px">Stufe ${lv.level}: ${lv.into} / ${lv.need} XP</p>
      <div class="bar"><i style="width:${Math.round((lv.into / lv.need) * 100)}%"></i></div>
    </div>
    <div class="card"><p class="story">${esc(r.story)}</p><p class="muted small">Das nächste Kapitel öffnet sich im nächsten Dungeon.</p></div>
    <button class="primary big" data-action="tab" data-tab="board">Zurück zum Quest-Brett</button>`;
}

function viewHero() {
  const t = totals();
  const lv = levelInfo(t.xp);
  const items = allItems();
  const attrs = Object.entries(ATTRS).map(([k, a]) => {
    const pts = attrPoints(t.attr[k]);
    const into = t.attr[k] % 100;
    return `<div class="stat"><span>${a.name} <span class="muted small">· ${a.desc}</span></span><span class="val">${pts}</span></div>
      <div class="bar"><i style="width:${into}%"></i></div>`;
  }).join('');
  const disMult = disciplineMultiplier(t.attr.dis);

  const equipped = Object.entries(SLOTS).map(([slot, s]) => {
    const it = items.find((i) => i.id === state.equipped[slot]);
    return `<div class="item"><div class="muted small">${s.name}</div>${it ? `<div class="name r-${it.rarity}">${esc(it.name)}</div><div class="muted small">+${it.bonus} % ${ATTRS[it.attr].name}-XP</div>` : '<div class="muted">leer</div>'}</div>`;
  }).join('');

  const inv = items.filter((i) => !Object.values(state.equipped).includes(i.id))
    .sort((a, b) => RARITY[b.rarity].rank - RARITY[a.rarity].rank || b.bonus - a.bonus)
    .slice(0, 40)
    .map((it) => itemHtml(it, `<button style="margin-top:6px" data-action="equip" data-id="${it.id}">Anlegen</button>`)).join('');

  const runs = [...state.runs].reverse().slice(0, 30).map((r) =>
    `<tr><td>${fmtDate(r.date)}</td><td>${esc(state.plans[r.plan]?.name || r.plan)}</td><td>+${r.result.xp}</td><td><button class="ghost small" data-action="delrun" data-id="${r.id}" aria-label="Run löschen">✕</button></td></tr>`).join('');

  return `
    <h1>Held</h1>
    <div class="card">
      <div class="spread"><h2 style="margin:0">Stufe ${lv.level}</h2><span class="muted">${t.xp} XP gesamt</span></div>
      <p class="muted small">${lv.into} / ${lv.need} bis Stufe ${lv.level + 1}</p>
      <div class="bar"><i style="width:${Math.round((lv.into / lv.need) * 100)}%"></i></div>
      ${disMult ? `<p class="small" style="margin-top:8px">Disziplin-Bonus auf alle XP: +${Math.round(disMult * 100)} %</p>` : ''}
    </div>
    <h2>Attribute</h2>
    <div class="card">${attrs}<p class="muted small">Je 100 Attribut-XP steigt ein Attribut um 1 Punkt.</p></div>
    <h2>Ausrüstung</h2>
    <div class="card">${equipped}</div>
    ${inv ? `<h2>Truhe</h2><div class="card">${inv}</div>` : ''}
    <h2>Chronik</h2>
    <div class="card">${runs ? `<table class="mini"><tr><th>Tag</th><th>Dungeon</th><th>XP</th><th></th></tr>${runs}</table>` : '<p class="muted">Noch keine Runs. Die Gruft wartet.</p>'}</div>`;
}

function viewArsenal() {
  if (ui.editEx) return viewEditExercise();
  const group = (key, title) => {
    const list = state.exercises.filter((e) => (key === 'cardio' ? e.type === 'cardio' : e.type === 'strength' && e.dungeon === key));
    if (!list.length) return '';
    return `<h2>${title}</h2><div class="card">${list.map((e) => `
      <div class="item spread">
        <div><div class="name">${esc(e.name)}</div>
        <div class="muted small">${e.type === 'strength'
          ? `${e.sets} × ${e.repMin}–${e.repMax} · ${e.muscles.map((m) => MUSCLES[m]).join(', ')} · Schritt ${fmtKg(e.step)} kg${state.fates[e.id] ? ' · <span class="r-legendary">Siegel offen</span>' : ''}`
          : `Standard ${e.minutes} Min.`}</div></div>
        <button data-action="editex" data-id="${e.id}">Ändern</button>
      </div>`).join('')}</div>`;
  };
  const planCardio = ['A', 'B', 'C'].map((k) => {
    const p = state.plans[k];
    return `<label>${p.name}: Cardio</label>
      <div class="row">
        <select class="grow" data-action="plancardio" data-plan="${k}">${cardioExercises().map((e) => `<option value="${e.id}" ${e.id === p.cardio ? 'selected' : ''}>${esc(e.name)}</option>`).join('')}</select>
        <input style="width:90px" type="number" inputmode="numeric" min="0" value="${p.minutes}" data-action="planmin" data-plan="${k}">
        <span class="muted small">Min.</span>
      </div>`;
  }).join('');

  return `
    <h1>Arsenal</h1>
    <p class="muted">Jedes Gerät deines Gyms, einmal angelegt. Daraus baut die App deine Dungeons.</p>
    ${group('A', 'Dungeon Kraft A')}
    ${group('B', 'Dungeon Kraft B')}
    ${group('', 'Nicht eingeplant')}
    ${group('cardio', 'Cardio-Geräte')}
    <div class="card">${planCardio}</div>
    <div class="row">
      <button class="grow" data-action="newex" data-type="strength">+ Kraftübung</button>
      <button class="grow" data-action="newex" data-type="cardio">+ Cardio-Gerät</button>
    </div>`;
}

function viewEditExercise() {
  const e = ui.editEx;
  const isS = e.type === 'strength';
  return `
    <h1>${e._new ? 'Neu' : 'Ändern'}</h1>
    <div class="card">
      <label>Name</label>
      <input data-edit="name" value="${esc(e.name)}">
      ${isS ? `
        <label>Muskelgruppen (die erste angehakte gilt als Hauptmuskel für XP)</label>
        <div class="checks">${Object.entries(MUSCLES).map(([m, n]) => `<label><input type="checkbox" data-editmuscle="${m}" ${e.muscles.includes(m) ? 'checked' : ''}> ${n}</label>`).join('')}</div>
        <div class="row">
          <div class="grow"><label>Sätze</label><input type="number" inputmode="numeric" data-edit="sets" value="${e.sets}"></div>
          <div class="grow"><label>Wdh. von</label><input type="number" inputmode="numeric" data-edit="repMin" value="${e.repMin}"></div>
          <div class="grow"><label>bis</label><input type="number" inputmode="numeric" data-edit="repMax" value="${e.repMax}"></div>
        </div>
        <div class="row">
          <div class="grow"><label>Startgewicht kg</label><input type="number" inputmode="decimal" step="0.5" data-edit="weight" value="${e.weight}"></div>
          <div class="grow"><label>Kleinster Schritt kg</label><input type="number" inputmode="decimal" step="0.25" data-edit="step" value="${e.step}"></div>
        </div>
        <label>Dungeon</label>
        <select data-edit="dungeon">
          <option value="A" ${e.dungeon === 'A' ? 'selected' : ''}>Kraft A</option>
          <option value="B" ${e.dungeon === 'B' ? 'selected' : ''}>Kraft B</option>
          <option value="" ${!e.dungeon ? 'selected' : ''}>Nicht eingeplant</option>
        </select>
        <div class="checks" style="margin-top:12px"><label><input type="checkbox" data-edit="compound" ${e.compound ? 'checked' : ''}> Große Beinübung (Steigerung 5 % statt 2,5 %)</label></div>
      ` : `
        <label>Standard-Dauer (Min.)</label>
        <input type="number" inputmode="numeric" data-edit="minutes" value="${e.minutes}">
      `}
    </div>
    <button class="primary big" data-action="saveex">Speichern</button>
    <div class="row" style="margin-top:8px">
      <button class="grow" data-action="cancelex">Abbrechen</button>
      ${e._new ? '' : '<button class="grow danger" data-action="deleteex">Entfernen</button>'}
    </div>`;
}

function viewCamp() {
  const wk = weekStart(today());
  const weighedThisWeek = state.weighIns.some((w) => weekStart(w.date) === wk);
  const rows = [...state.weighIns].reverse().slice(0, 12).map((w) =>
    `<tr><td>${fmtDate(w.date)}</td><td>${fmtKg(w.weight)} kg</td><td>${w.fat != null ? fmtKg(w.fat) + ' %' : '–'}</td><td>${w.muscle != null ? fmtKg(w.muscle) + ' kg' : '–'}</td></tr>`).join('');
  return `
    <h1>Lager</h1>
    <h2>Wiegen</h2>
    <div class="card">
      <p class="small">Einmal pro Woche, morgens nüchtern. Belohnt wird das Eintragen (+30 Disziplin), nie das Ergebnis.</p>
      <div class="row">
        <div class="grow"><label>Gewicht kg</label><input id="w-weight" type="number" inputmode="decimal" step="0.1"></div>
        <div class="grow"><label>Körperfett %</label><input id="w-fat" type="number" inputmode="decimal" step="0.1" placeholder="optional"></div>
        <div class="grow"><label>Muskeln kg</label><input id="w-muscle" type="number" inputmode="decimal" step="0.1" placeholder="optional"></div>
      </div>
      <button class="primary full" style="margin-top:10px" data-action="weigh">Eintragen${weighedThisWeek ? ' (diese Woche schon belohnt)' : ' (+30 Disziplin)'}</button>
      ${rows ? `<table class="mini" style="margin-top:10px"><tr><th>Tag</th><th>Gewicht</th><th>Fett</th><th>Muskeln</th></tr>${rows}</table>
      <p class="muted small">Fett und Muskeln einer Heimwaage schwanken mit dem Wasserhaushalt. Achte nur auf den Trend.</p>` : ''}
    </div>
    <h2>Einstellungen</h2>
    <div class="card">
      <label>Maximalpuls (für die Herzfrequenz-Zonen)</label>
      <input type="number" inputmode="numeric" value="${state.settings.maxHr}" data-action="maxhr">
      <p class="muted small">Unter 70 % = locker, 70–80 % = mittel, über 80 % = hart.</p>
    </div>
    <h2>Daten</h2>
    <div class="card">
      <p class="small">Deine Daten liegen nur auf diesem Gerät. Sichere sie ab und zu.</p>
      <button class="full" data-action="csv">Trainingsdaten als CSV exportieren</button>
      <button class="full" style="margin-top:8px" data-action="backup">Komplette Sicherung herunterladen</button>
      <label>Sicherung wiederherstellen</label>
      <input type="file" accept="application/json,.json" data-action="restore">
      <button class="full danger" style="margin-top:16px" data-action="reset">Alles zurücksetzen</button>
    </div>
    <p class="muted small center">Die App gibt Trainingsvorschläge, keine medizinische Beratung. Bei anhaltenden Schmerzen: ärztlich abklären.</p>`;
}

/* ------------------------------------------------------------------ */
/* Render and events                                                  */
/* ------------------------------------------------------------------ */

function render() {
  const views = { board: viewBoard, run: viewRun, result: viewResult, hero: viewHero, arsenal: viewArsenal, camp: viewCamp };
  document.getElementById('app').innerHTML = (views[ui.view] || viewBoard)();
  const tabs = document.getElementById('tabs');
  tabs.classList.toggle('hidden', ui.view === 'run');
  for (const b of tabs.querySelectorAll('button')) b.classList.toggle('active', b.dataset.tab === ui.view);
}

function download(name, text, type) {
  const blob = new Blob([text], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function exportCsv() {
  const rows = [['datum', 'dungeon', 'art', 'geraet', 'satz', 'gewicht_kg', 'wiederholungen', 'rir', 'minuten', 'km', 'puls', 'anstrengung', 'zone', 'xp_run']];
  for (const r of state.runs) {
    const plan = state.plans[r.plan]?.name || r.plan;
    r.sets.forEach((s, i) => rows.push([r.date, plan, 'kraft', exById(s.exId)?.name || s.exId, i + 1, s.weight, s.reps, s.rir, '', '', '', '', '', r.result.xp]));
    r.cardio.forEach((c) => rows.push([r.date, plan, 'cardio', exById(c.exId)?.name || c.exId, '', '', '', '', c.minutes, c.km ?? '', c.mode === 'hr' ? c.hr : '', c.mode === 'effort' ? c.effort : '', c.zone, r.result.xp]));
  }
  for (const w of state.weighIns) rows.push([w.date, '', 'wiegen', '', '', w.weight, '', '', '', '', '', '', '', w.xp || 0]);
  const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(';')).join('\n');
  download(`aschenjagd-${today()}.csv`, '\ufeff' + csv, 'text/csv');
}

const actions = {
  tab(el) { ui.view = el.dataset.tab; ui.editEx = null; render(); window.scrollTo(0, 0); },
  start(el) { startRun(el.dataset.plan); window.scrollTo(0, 0); },
  adj(el) {
    const d = state.active.draft;
    const f = el.dataset.field;
    const delta = Number(el.dataset.delta);
    const min = { weight: 0, reps: 1, minutes: 1, hr: 60 }[f];
    d[f] = Math.max(min, Math.round((d[f] + delta) * 100) / 100);
    save(); render();
  },
  rir(el) { state.active.draft.rir = Number(el.dataset.v); save(); render(); },
  effort(el) { state.active.draft.effort = Number(el.dataset.v); save(); render(); },
  mode(el) { state.active.draft.mode = el.dataset.v; save(); render(); },
  logset() { logSet(); },
  logcardio() { logCardio(); },
  skipex() { advanceExercise(); save(); render(); },
  tocardio() { state.active.stage = 'cardio'; prepareDraft(); save(); render(); },
  undo() {
    const run = state.active;
    const s = run.sets.pop();
    if (s && run.stage === 'strength') {
      const idx = run.order.indexOf(s.exId);
      if (idx >= 0) run.exIndex = idx;
    }
    if (run.stage !== 'strength' && s) { run.stage = 'strength'; run.exIndex = Math.max(0, run.order.indexOf(s.exId)); run.cardio = []; }
    prepareDraft(); save(); render();
  },
  finish() { finishRun(); window.scrollTo(0, 0); },
  abort() {
    if (!confirm('Run abbrechen? Die Einträge dieses Runs werden nicht gespeichert.')) return;
    state.active = null; save(); ui.view = 'board'; render();
  },
  equip(el) {
    const it = allItems().find((i) => i.id === el.dataset.id);
    if (it) { state.equipped[it.slot] = it.id; save(); render(); }
  },
  delrun(el) {
    if (!confirm('Diesen Run aus der Chronik löschen? Seine XP und Beute verschwinden ebenfalls.')) return;
    const run = state.runs.find((r) => r.id === el.dataset.id);
    state.runs = state.runs.filter((r) => r.id !== el.dataset.id);
    for (const it of run?.result.loot || []) for (const k in state.equipped) if (state.equipped[k] === it.id) delete state.equipped[k];
    save(); render();
  },
  editex(el) { ui.editEx = JSON.parse(JSON.stringify(exById(el.dataset.id))); render(); },
  newex(el) {
    ui.editEx = el.dataset.type === 'strength'
      ? { _new: true, id: uid(), name: '', type: 'strength', muscles: [], repMin: 8, repMax: 12, sets: 3, step: 2.5, compound: false, weight: 20, dungeon: '' }
      : { _new: true, id: uid(), name: '', type: 'cardio', minutes: 20 };
    render();
  },
  cancelex() { ui.editEx = null; render(); },
  saveex() {
    const e = ui.editEx;
    const root = document.getElementById('app');
    for (const inp of root.querySelectorAll('[data-edit]')) {
      const k = inp.dataset.edit;
      if (inp.type === 'checkbox') e[k] = inp.checked;
      else if (inp.type === 'number') e[k] = Number(inp.value);
      else e[k] = inp.value.trim();
    }
    if (e.type === 'strength') {
      const checked = [...root.querySelectorAll('[data-editmuscle]')].filter((c) => c.checked).map((c) => c.dataset.editmuscle);
      // keep previous order for muscles that stay, append new ones
      e.muscles = [...e.muscles.filter((m) => checked.includes(m)), ...checked.filter((m) => !e.muscles.includes(m))];
      if (!e.muscles.length) { toast('Wähle mindestens eine Muskelgruppe.'); return; }
      if (e.repMin > e.repMax) { toast('„Wdh. von“ muss kleiner sein als „bis“.'); return; }
    }
    if (!e.name) { toast('Gib einen Namen ein.'); return; }
    const isNew = e._new;
    delete e._new;
    if (isNew) state.exercises.push(e);
    else state.exercises = state.exercises.map((x) => (x.id === e.id ? e : x));
    ui.editEx = null; save(); render();
  },
  deleteex() {
    if (!confirm('Diese Übung aus dem Arsenal entfernen? Alte Einträge bleiben in der Chronik.')) return;
    const id = ui.editEx.id;
    if (Object.values(state.plans).some((p) => p.cardio === id)) { toast('Dieses Gerät ist als Cardio für einen Dungeon eingeplant. Wähle dort zuerst ein anderes.'); return; }
    state.exercises = state.exercises.filter((x) => x.id !== id);
    delete state.fates[id];
    ui.editEx = null; save(); render();
  },
  weigh() {
    const num = (id) => { const v = document.getElementById(id).value; return v === '' ? null : Number(v); };
    const weight = num('w-weight');
    if (!weight) { toast('Gib dein Gewicht ein.'); return; }
    const wk = weekStart(today());
    const rewarded = state.weighIns.some((w) => weekStart(w.date) === wk && w.xp);
    state.weighIns.push({ date: today(), weight, fat: num('w-fat'), muscle: num('w-muscle'), xp: rewarded ? 0 : 30 });
    save(); render();
    toast(rewarded ? 'Eingetragen.' : 'Eingetragen. +30 Disziplin');
  },
  csv() { exportCsv(); },
  backup() { download(`aschenjagd-sicherung-${today()}.json`, JSON.stringify(state, null, 1), 'application/json'); },
  reset() {
    if (!confirm('Wirklich alles löschen? Das kann nicht rückgängig gemacht werden.')) return;
    if (!confirm('Ganz sicher? Lade vorher eine Sicherung herunter, falls du sie behalten willst.')) return;
    localStorage.removeItem(STORAGE_KEY);
    state = defaultState(); ui.view = 'board'; render();
  },
};

document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-action]');
  if (!el || el.tagName === 'SELECT' || el.tagName === 'INPUT') return;
  const fn = actions[el.dataset.action];
  if (fn) fn(el);
});

document.addEventListener('change', (ev) => {
  const el = ev.target;
  const a = el.dataset.action;
  if (a === 'cardioex') { state.active.draft.exId = el.value; save(); }
  else if (a === 'km') { state.active.draft.km = el.value; save(); }
  else if (a === 'maxhr') { state.settings.maxHr = Math.max(120, Number(el.value) || 190); save(); toast('Gespeichert.'); }
  else if (a === 'plancardio') { state.plans[el.dataset.plan].cardio = el.value; save(); }
  else if (a === 'planmin') { state.plans[el.dataset.plan].minutes = Math.max(0, Number(el.value) || 0); save(); }
  else if (a === 'restore' && el.files[0]) {
    el.files[0].text().then((txt) => {
      try {
        const data = JSON.parse(txt);
        if (!data.exercises || !data.runs) throw new Error('not a backup');
        if (!confirm('Sicherung laden? Die aktuellen Daten werden ersetzt.')) return;
        state = Object.assign(defaultState(), data);
        save(); ui.view = 'board'; render(); toast('Sicherung geladen.');
      } catch (e) { toast('Das ist keine gültige Sicherung.'); }
    });
  }
});

render();

// Offline support
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

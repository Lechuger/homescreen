// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: deep-gray; icon-glyph: plus-square;
/* ==========================================================================
   hs-counter.js  //  CART HITS + PEN BLINKERS
   - Medium widget: left half logs a HIT, right half logs a BLINKER.
   - Small widget: shows both totals; tap opens the menu.
   - Shortcuts / Control Center: run with parameter "hit" or "blink".
     Turn "Run In App" OFF in the Shortcuts action and nothing opens.
   Data: hs-data/counter.json  ->  { entries: [{ k: 'hit'|'blink', t: ms }] }
   ========================================================================== */

const L = importModule('hs-lib');
const { T } = L;

const FILE = 'counter.json';
const KINDS = {
  hit:   { label: 'CART HIT',    short: 'HIT',   color: 'gold' },
  blink: { label: 'PEN BLINKER', short: 'BLINK', color: 'red' },
};

/* ---------- data ---------- */
async function load() { return await L.readJSON(FILE, { entries: [] }); }

function totals(entries, kind) {
  const now = new Date();
  const out = { day: 0, month: 0, year: 0, all: 0, last: 0 };
  for (const e of entries) {
    if (e.k !== kind) continue;
    const d = new Date(e.t);
    out.all++;
    if (e.t > out.last) out.last = e.t;
    if (d.getFullYear() !== now.getFullYear()) continue;
    out.year++;
    if (d.getMonth() !== now.getMonth()) continue;
    out.month++;
    if (d.getDate() === now.getDate()) out.day++;
  }
  return out;
}

async function log(kind) {
  const data = await load();
  data.entries.push({ k: kind, t: Date.now() });
  L.writeJSON(FILE, data);
  return totals(data.entries, kind);
}

async function undoLast() {
  const data = await load();
  const gone = data.entries.pop();
  L.writeJSON(FILE, data);
  return gone;
}

/* ---------- widget ---------- */
function column(parent, kind, t, big) {
  const k = KINDS[kind];
  const c = L.col(parent, 1);
  c.url = L.runURL(Script.name(), { add: kind });
  L.text(c, '■ ' + k.label, { size: T.size.hud, color: k.color, lines: 1 });
  L.text(c, t.day, { font: T.font.display(big ? T.size.huge : T.size.big), color: 'ink', lines: 1 });
  L.text(c, 'TODAY', { size: T.size.hud, color: 'dim' });
  c.addSpacer(4);
  L.text(c, `MO ${t.month}  YR ${t.year}`, { size: T.size.hud + 1, color: 'ink', lines: 1 });
  L.text(c, 'LAST ' + L.ago(t.last), { size: T.size.hud, color: 'dim', lines: 1 });
  return c;
}

async function buildWidget(family) {
  const data = await load();
  const hit = totals(data.entries, 'hit');
  const blink = totals(data.entries, 'blink');
  const w = L.newWidget();
  const now = new Date();

  if (family === 'small') {
    w.url = L.runURL(Script.name());
    L.header(w, 'LOG', L.MON[now.getMonth()] + ' ' + now.getDate(), 'gold');
    w.addSpacer();
    for (const [kind, t] of [['hit', hit], ['blink', blink]]) {
      const r = L.row(w, 6);
      L.text(r, KINDS[kind].short, { size: T.size.body, color: KINDS[kind].color });
      r.addSpacer();
      L.text(r, t.day, { font: T.font.display(T.size.big - 6), color: 'ink' });
      L.text(w, `MO ${t.month} · YR ${t.year}`, { size: T.size.hud, color: 'dim', align: 'right' });
      w.addSpacer(4);
    }
    return w;
  }

  L.header(w, `LOG // ${L.dayKey(now)}`, 'TAP A SIDE TO +1', 'gold');
  w.addSpacer(8);
  const r = L.row(w, 0);
  r.topAlignContent();
  column(r, 'hit', hit, family === 'large');
  r.addSpacer();
  const divider = r.addStack();
  divider.size = new Size(1, 86);
  divider.backgroundColor = L.C('line');
  r.addSpacer();
  column(r, 'blink', blink, family === 'large');
  w.addSpacer();
  w.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);
  return w;
}

/* ---------- in-app menu ---------- */
async function history() {
  const data = await load();
  const lines = data.entries.slice(-60).reverse().map((e) => {
    const d = new Date(e.t);
    return `${L.dayKey(d)} ${L.hhmm(d)}  ${KINDS[e.k] ? KINDS[e.k].short : e.k}`;
  });
  await QuickLook.present(lines.join('\n') || 'No entries yet.', true);
}

async function exportCSV() {
  const data = await load();
  const csv = 'kind,timestamp_iso\n' + data.entries.map((e) => `${e.k},${new Date(e.t).toISOString()}`).join('\n');
  const p = L.path('counter-export.csv');
  L.fm.writeString(p, csv);
  await ShareSheet.present([p]);
}

async function menu() {
  const i = await L.ask('HIT / BLINK', null,
    ['+1 Cart hit', '+1 Pen blinker', 'Undo last', 'History', 'Export CSV', 'Preview widget'], 'Close');
  if (i === 0 || i === 1) await confirmLog(i === 0 ? 'hit' : 'blink', true);
  else if (i === 2) { const g = await undoLast(); await L.ask('Undone', g ? `${KINDS[g.k].short} at ${L.hhmm(new Date(g.t))}` : 'Nothing to undo.'); }
  else if (i === 3) await history();
  else if (i === 4) await exportCSV();
  else if (i === 5) await (await buildWidget('medium')).presentMedium();
}

async function confirmLog(kind, fromMenu) {
  const t = await log(kind);
  const k = KINDS[kind];
  const i = await L.ask(`${k.short} #${t.day} today`, `Month ${t.month} · Year ${t.year}`, ['Done'], 'Undo');
  if (i === -1) await undoLast();
}

/* ---------- entry point ---------- */
const q = args.queryParameters || {};
let sp = args.shortcutParameter;
if (sp && typeof sp === 'object') sp = sp.kind;
const kind = String(sp || q.add || '').toLowerCase();

try {
  if (KINDS[kind] && sp) {
    // From Shortcuts / Control Center: log silently, hand back a short line.
    const t = await log(kind);
    Script.setShortcutOutput(`${KINDS[kind].short} logged. ${t.day} today, ${t.month} this month.`);
  } else if (KINDS[kind]) {
    // From a widget tap: the app opened, so confirm with Undo.
    await confirmLog(kind);
  } else if (config.runsInWidget) {
    await L.present(await buildWidget(config.widgetFamily));
  } else {
    await menu();
  }
} catch (e) {
  if (config.runsInWidget) Script.setWidget(L.errorWidget('LOG', e));
  else throw e;
}
Script.complete();

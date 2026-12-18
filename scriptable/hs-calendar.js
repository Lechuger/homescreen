// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: deep-gray; icon-glyph: calendar-alt;
/* ==========================================================================
   hs-calendar.js  //  sortable / filterable agenda.
   - Tap the FILTER label to cycle: ALL -> each calendar -> ALL.
   - Tap the SORT label to cycle: TIME <-> CAL (grouped by calendar).
   - Tap anywhere else to open Apple Calendar.
   - Widget Parameter pins a filter, e.g. "School" (exact calendar name).
   iOS opens Scriptable for a moment when you tap a label; that is the
   only way a Scriptable widget can change its own state.
   ========================================================================== */

const L = importModule('hs-lib');
const { T } = L;
const S = T.settings;

const SORTS = ['TIME', 'CAL'];
const ACCENTS = ['cyan', 'gold', 'purple', 'green', 'orange', 'red'];

async function getEvents() {
  const start = new Date();
  const end = new Date(start.getTime() + S.calendarDays * 86400000);
  const cals = (await Calendar.forEvents()).filter((c) => !S.calendarHide.includes(c.title));
  const events = await CalendarEvent.between(start, end, cals);
  return { cals, events };
}

async function buildWidget(family) {
  const state = await L.readJSON('calendar-state.json', { filter: 0, sort: 0 });
  const { cals, events } = await getEvents();
  const names = ['ALL', ...cals.map((c) => c.title)];
  const pinned = args.widgetParameter && names.find((n) => n.toLowerCase() === args.widgetParameter.trim().toLowerCase());
  const filter = pinned || names[state.filter % names.length] || 'ALL';
  const sort = SORTS[state.sort % SORTS.length];

  // Stable accent per calendar (by position), so colours never shift.
  const accent = (title) => ACCENTS[Math.max(0, cals.findIndex((c) => c.title === title)) % ACCENTS.length];

  let list = events.filter((e) => filter === 'ALL' || e.calendar.title === filter);
  if (sort === 'CAL') list.sort((a, b) => a.calendar.title.localeCompare(b.calendar.title) || a.startDate - b.startDate);
  else list.sort((a, b) => a.startDate - b.startDate);

  const max = family === 'large' ? 12 : family === 'small' ? 3 : 4;
  const w = L.newWidget(family === 'small' ? 12 : 14);
  w.url = 'calshow://';
  w.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);

  // Header: tappable FILTER and SORT labels.
  const h = L.row(w, 4);
  L.text(h, '■', { size: T.size.hud, color: 'cyan' });
  L.text(h, family === 'small' ? 'AGENDA' : `AGENDA // ${S.calendarDays}D //`, { size: T.size.hud, color: 'dim', lines: 1 });
  const f = h.addStack();
  if (!pinned) f.url = L.runURL(Script.name(), { cycle: 'filter' });
  L.text(f, filter.toUpperCase(), { size: T.size.hud, color: 'ink', lines: 1 });
  h.addSpacer();
  const xmas = L.MODE === 'holiday' ? L.daysUntilHoliday() : null;
  if (xmas !== null) L.text(h, xmas === 0 ? 'TODAY ' + L.BULLET : `T-${xmas}D  `, { size: T.size.hud, color: 'red' });
  if (family !== 'small') {
    const s = h.addStack();
    s.url = L.runURL(Script.name(), { cycle: 'sort' });
    L.text(s, 'BY ' + sort, { size: T.size.hud, color: 'cyan' });
  }
  w.addSpacer(8);

  if (!list.length) {
    L.text(w, 'NOTHING SCHEDULED.', { font: T.font.display(T.size.title), color: 'ink' });
    L.text(w, 'CLEAR CHANNEL.', { size: T.size.hud, color: 'dim' });
  }

  const now = Date.now();
  let lastGroup = '';
  for (const e of list.slice(0, max)) {
    const group = sort === 'CAL' ? e.calendar.title : L.dayKey(e.startDate);
    if (family !== 'small' && group !== lastGroup) {
      const label = sort === 'CAL' ? e.calendar.title.toUpperCase()
        : `${L.DOW[e.startDate.getDay()]} ${L.pad2(e.startDate.getDate())}`;
      L.text(w, label, { size: T.size.hud, color: 'dim' });
      lastGroup = group;
    }
    const r = L.row(w, 6);
    const live = e.startDate <= now && e.endDate > now;
    const when = live ? 'NOW  ' : e.isAllDay ? 'DAY  ' : L.hhmm(e.startDate);
    L.text(r, '■', { size: T.size.hud - 1, color: accent(e.calendar.title) });
    L.text(r, when, { size: T.size.hud + 1, color: live ? 'red' : e.isAllDay ? 'orange' : 'cyan' });
    L.text(r, e.title || '(untitled)', { size: T.size.body - 1, lines: 1 });
    w.addSpacer(2);
  }
  if (list.length > max) L.text(w, `+${list.length - max} MORE`, { size: T.size.hud, color: 'dim' });
  w.addSpacer();
  return w;
}

try {
  const q = args.queryParameters || {};
  if (q.cycle) {
    const state = await L.readJSON('calendar-state.json', { filter: 0, sort: 0 });
    state[q.cycle] = (state[q.cycle] || 0) + 1;
    L.writeJSON('calendar-state.json', state);
    // Show the result; the home screen widget catches up on its next refresh.
    await (await buildWidget('medium')).presentMedium();
  } else {
    await L.present(await buildWidget(config.widgetFamily || 'medium'));
  }
} catch (e) {
  if (config.runsInWidget) Script.setWidget(L.errorWidget('AGENDA', e));
  else throw e;
}
Script.complete();

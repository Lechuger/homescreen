// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: deep-gray; icon-glyph: film;
/* ==========================================================================
   hs-movies.js  //  Movie Tally stats on the Home Screen.
   Movie Tally keeps its data inside your Claude account, which a widget
   cannot reach. So the sync is one tap each way:
     1. Movie Tally -> menu -> Backup & options -> "Send to widget"
        (copies a small stats snapshot to the clipboard).
     2. Tap this widget. Scriptable reads the clipboard, saves the
        snapshot, then opens Movie Tally if settings.links.movieTally is set.
   Data: hs-data/movietally.json
   ========================================================================== */

const L = importModule('hs-lib');
const { T } = L;

async function importClipboard() {
  const raw = Pasteboard.pasteString();
  if (!raw || !raw.includes('movie-tally-widget')) return null;
  try {
    const o = JSON.parse(raw);
    if (o.app !== 'movie-tally-widget' || !Array.isArray(o.movies)) return null;
    L.writeJSON('movietally.json', o);
    return o;
  } catch (e) { return null; }
}

function hm(mins) {
  const h = Math.floor(mins / 60), m = Math.round(mins % 60);
  return h ? `${h}H ${L.pad2(m)}M` : `${m}M`;
}

async function buildWidget(family) {
  const d = await L.readJSON('movietally.json', null);
  const w = L.newWidget();
  w.url = L.runURL(Script.name());

  if (!d) {
    L.header(w, 'MOVIE TALLY', 'NO SYNC', 'gold');
    w.addSpacer();
    L.text(w, 'AWAITING SIGNAL.', { font: T.font.display(T.size.title) });
    L.text(w, 'MOVIE TALLY > BACKUP > SEND TO WIDGET, THEN TAP HERE.', { size: T.size.hud, color: 'dim', lines: 3 });
    return w;
  }

  const age = Date.now() - d.at;
  const ageColor = age > 3 * 86400000 ? 'orange' : 'dim';
  const ms = [...d.movies].sort((a, b) => b.count - a.count);

  if (family === 'small') {
    L.header(w, 'TALLY', '', 'gold');
    w.addSpacer();
    L.text(w, d.total, { font: T.font.display(T.size.huge), color: 'gold', lines: 1 });
    L.text(w, 'WATCHES', { size: T.size.hud, color: 'dim' });
    w.addSpacer(4);
    if (ms[0]) L.text(w, '#1 ' + ms[0].name.toUpperCase(), { size: T.size.hud + 1, lines: 1 });
    L.text(w, `STREAK ${d.streak}D · ${L.ago(d.at)}`, { size: T.size.hud, color: ageColor, lines: 1 });
    return w;
  }

  const hr = L.row(w, 4);
  L.text(hr, '■', { size: T.size.hud, color: 'gold' });
  L.text(hr, `MOVIE TALLY // ${ms.length} TITLES`, { size: T.size.hud, color: 'dim' });
  hr.addSpacer();
  L.text(hr, 'SYNC ' + L.ago(d.at), { size: T.size.hud, color: ageColor });
  w.addSpacer(8);

  const max = family === 'large' ? 10 : 4;
  for (const m of ms.slice(0, max)) {
    const r = L.row(w, 6);
    L.text(r, '■', { size: T.size.hud - 1, color: m.acc || 'gold' });
    L.text(r, m.name.toUpperCase(), { size: T.size.body - 1, lines: 1 });
    if (m.today) L.text(r, `+${m.today} TODAY`, { size: T.size.hud, color: 'green' });
    r.addSpacer();
    L.text(r, m.count, { font: T.font.display(T.size.title), color: 'gold' });
    w.addSpacer(2);
  }
  w.addSpacer();
  L.rule(w);
  w.addSpacer(4);
  const f = L.row(w, 10);
  L.text(f, `TOTAL ${d.total}`, { size: T.size.hud + 1 });
  L.text(f, hm(d.mins), { size: T.size.hud + 1, color: 'dim' });
  f.addSpacer();
  L.text(f, `STREAK ${d.streak}D`, { size: T.size.hud + 1, color: 'orange' });
  return w;
}

try {
  if (config.runsInWidget) {
    Script.setWidget(await buildWidget(config.widgetFamily));
  } else {
    const got = await importClipboard();
    const link = T.settings.links.movieTally;
    if (got) {
      const i = await L.ask('Synced', `${got.movies.length} movies · ${got.total} watches`, link ? ['Open Movie Tally', 'Done'] : ['Done']);
      if (link && i === 0) Safari.open(link);
    } else if (link) {
      Safari.open(link);
    } else {
      await (await buildWidget('medium')).presentMedium();
    }
  }
} catch (e) {
  if (config.runsInWidget) Script.setWidget(L.errorWidget('TALLY', e));
  else throw e;
}
Script.complete();

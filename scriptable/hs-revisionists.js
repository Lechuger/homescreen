// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: deep-gray; icon-glyph: dice-d20;
/* ==========================================================================
   hs-revisionists.js  //  REVISIONIST.NET campaign status.
   - Latest patches from the player + DM repos (GitHub, public, no key).
   - Optional session countdown: set Widget Parameter to a date,
     e.g. 2026-12-20  ->  "NEXT JUMP T-2D".
   - Link chips: PLAYER / SHEET / WIKI / DM.
   ========================================================================== */

const L = importModule('hs-lib');
const { T } = L;
const LINKS = T.settings.links;

async function getCommits() {
  try {
    const all = [];
    for (const repo of T.settings.repos) {
      const req = new Request(`https://api.github.com/repos/${repo}/commits?per_page=4`);
      req.headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'scriptable-widget' };
      const list = await req.loadJSON();
      if (!Array.isArray(list)) continue;
      for (const c of list) {
        all.push({
          repo: repo.endsWith('-dm') ? 'DM' : 'PLAYER',
          msg: c.commit.message.split('\n')[0],
          t: new Date(c.commit.committer.date).getTime(),
        });
      }
    }
    if (!all.length) throw new Error('no commits');
    all.sort((a, b) => b.t - a.t);
    const d = { at: Date.now(), commits: all.slice(0, 6) };
    L.writeJSON('revisionists.json', d);
    return d;
  } catch (e) {
    const d = await L.readJSON('revisionists.json', null);
    if (d) return { ...d, stale: true };
    throw e;
  }
}

function countdown() {
  const p = (args.widgetParameter || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}/.test(p)) return null;
  const target = new Date(p + 'T00:00:00');
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const days = Math.round((target - today) / 86400000);
  if (days < 0) return null;
  return days === 0 ? 'NEXT JUMP: TODAY' : `NEXT JUMP T-${days}D`;
}

function chip(parent, label, url, color) {
  const s = parent.addStack();
  s.url = url;
  s.setPadding(3, 6, 3, 6);
  s.borderWidth = 1;
  s.borderColor = L.C(color);
  L.text(s, label, { size: T.size.hud, color });
}

async function buildWidget(family) {
  const d = await getCommits();
  const w = L.newWidget();
  w.url = LINKS.revisionists;
  w.refreshAfterDate = new Date(Date.now() + 60 * 60 * 1000);
  const latest = d.commits[0];
  const cd = countdown();

  if (family === 'small') {
    L.header(w, 'REVISIONIST.NET', '', 'purple');
    w.addSpacer();
    L.text(w, 'THE', { size: T.size.hud, color: 'dim' });
    L.text(w, 'REVISIONISTS', { font: T.font.display(T.size.title + 2), lines: 1 });
    w.addSpacer(4);
    L.text(w, cd || 'LAST PATCH ' + L.ago(latest.t), { size: T.size.hud + 1, color: cd ? 'red' : 'orange', lines: 1 });
    L.text(w, 'HALDEN BAY · 2003', { size: T.size.hud, color: 'green' });
    return w;
  }

  const h = L.row(w, 4);
  L.text(h, '■', { size: T.size.hud, color: 'purple' });
  L.text(h, 'REVISIONIST.NET // CAMPAIGN STATUS', { size: T.size.hud, color: 'dim', lines: 1 });
  h.addSpacer();
  L.text(h, '2003', { size: T.size.hud, color: 'green' });
  w.addSpacer(6);

  const s = L.row(w, 8);
  L.text(s, 'LAST PATCH', { size: T.size.hud, color: 'dim' });
  L.text(s, L.ago(latest.t) + (d.stale ? ' · STALE' : ''), { size: T.size.hud + 1, color: 'orange' });
  if (cd) { s.addSpacer(); L.text(s, cd, { size: T.size.hud + 1, color: 'red' }); }
  w.addSpacer(2);

  const show = family === 'large' ? d.commits : d.commits.slice(0, 1);
  for (const c of show) {
    L.text(w, `${c.repo === 'DM' ? '[DM] ' : ''}${c.msg}`, { size: T.size.body - 1, lines: family === 'large' ? 2 : 2 });
    if (family === 'large') { L.text(w, L.ago(c.t), { size: T.size.hud, color: 'dim' }); w.addSpacer(4); }
  }
  w.addSpacer();
  const chips = L.row(w, 6);
  chip(chips, 'PLAYER', LINKS.revisionists, 'cyan');
  chip(chips, 'SHEET', LINKS.revisionistsSheet, 'purple');
  chip(chips, 'WIKI', LINKS.revisionistsWiki, 'gold');
  chip(chips, 'DM', LINKS.revisionistsDM, 'red');
  return w;
}

try {
  await L.present(await buildWidget(config.widgetFamily || 'medium'));
} catch (e) {
  if (config.runsInWidget) Script.setWidget(L.errorWidget('REVISIONISTS', e));
  else throw e;
}
Script.complete();

// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: deep-gray; icon-glyph: toolbox;
/* ==========================================================================
   hs-lib.js  //  shared helpers for every hs-* widget.
   Storage, the HUD header, text helpers and run-URLs live here,
   so each widget file stays short.
   ========================================================================== */

const T = importModule('hs-theme');
const C = (name) => new Color(T.color[name] || name);

/* ---------- storage: <Scriptable folder>/hs-data/ ---------- */
// Use the same storage (iCloud or local) that holds the scripts.
const fm = module.filename.includes('Mobile Documents') ? FileManager.iCloud() : FileManager.local();
const ROOT = fm.joinPath(module.filename.replace(/\/[^/]+$/, ''), 'hs-data');
if (!fm.fileExists(ROOT)) fm.createDirectory(ROOT, true);

function path(...parts) { return fm.joinPath(ROOT, parts.join('/')); }

/* ---------- holiday mode: hs-data/mode.json { mode: 'holiday' | 'normal' } ---------- */
// Fallback palette, in case an older hs-theme.js (kept by the installer) has none.
const HOLIDAY_DEFAULT = {
  color: { ink: '#FFF8EE', dim: '#8E877B', faint: '#3A3630', line: '#1E1C19', red: '#E5383B', cyan: '#CFEFFF',
           gold: '#F2C14E', green: '#2A9D5C', purple: '#E5383B', orange: '#F2C14E' },
  bullet: '✱', countdownTo: '12-25',
};
function readMode() {
  try {
    const p = path('mode.json');
    if (!fm.fileExists(p)) return 'normal';
    if (fm.isFileStoredIniCloud && fm.isFileStoredIniCloud(p) && !fm.isFileDownloaded(p)) return 'normal';
    return JSON.parse(fm.readString(p)).mode === 'holiday' ? 'holiday' : 'normal';
  } catch (e) { return 'normal'; }
}
const MODE = readMode();
const HOLIDAY = T.holiday || HOLIDAY_DEFAULT;
const BULLET = MODE === 'holiday' ? HOLIDAY.bullet : '■';
// Apply the palette in place, so T.color is right everywhere it's read.
if (MODE === 'holiday') T.color = { ...T.color, ...HOLIDAY.color };

async function ensureLocal(p) {
  // iCloud may hold only a placeholder; pull the real file first.
  if (fm.fileExists(p) && fm.isFileStoredIniCloud && fm.isFileStoredIniCloud(p) && !fm.isFileDownloaded(p)) {
    await fm.downloadFileFromiCloud(p);
  }
}

async function readJSON(name, fallback) {
  const p = path(name);
  try {
    if (!fm.fileExists(p)) return fallback;
    await ensureLocal(p);
    return JSON.parse(fm.readString(p));
  } catch (e) { return fallback; }
}

function writeJSON(name, obj) { fm.writeString(path(name), JSON.stringify(obj)); }

/* ---------- widget building ---------- */
function newWidget(pad = 14) {
  const w = new ListWidget();
  w.backgroundColor = C('bg');
  w.setPadding(pad, pad, pad, pad);
  return w;
}

// Add text with theme defaults. opts: { font, color, size, lines, scale, align }
function text(parent, str, opts = {}) {
  // Every HUD bullet goes through here, so holiday mode can swap it.
  const t = parent.addText(String(str).replace(/^■/, BULLET));
  t.font = opts.font || T.font.mono(opts.size || T.size.body);
  t.textColor = C(opts.color || 'ink');
  if (opts.lines) t.lineLimit = opts.lines;
  t.minimumScaleFactor = opts.scale || 0.6;
  if (opts.align === 'right') t.rightAlignText();
  if (opts.align === 'center') t.centerAlignText();
  return t;
}

function row(parent, spacing = 4) {
  const s = parent.addStack();
  s.layoutHorizontally();
  s.centerAlignContent();
  s.spacing = spacing;
  return s;
}

function col(parent, spacing = 2) {
  const s = parent.addStack();
  s.layoutVertically();
  s.spacing = spacing;
  return s;
}

// The HUD header from the video: "■ LABEL // SUB ........ RIGHT"
function header(parent, label, right, accent = 'cyan') {
  const r = row(parent, 4);
  text(r, '■', { size: T.size.hud, color: accent });
  text(r, label, { size: T.size.hud, color: 'dim', lines: 1 });
  r.addSpacer();
  if (right) text(r, right, { size: T.size.hud, color: 'dim', lines: 1 });
  return r;
}

// A thin horizontal rule.
function rule(parent, colorName = 'line') {
  const s = parent.addStack();
  s.size = new Size(0, 1);
  s.backgroundColor = C(colorName);
  return s;
}

/* ---------- run-URLs: tap a widget area to run a script ---------- */
function runURL(script, params = {}) {
  const q = Object.entries(params).map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&');
  return `scriptable:///run/${encodeURIComponent(script)}${q ? '?' + q : ''}`;
}

/* ---------- small formatters ---------- */
const pad2 = (n) => String(n).padStart(2, '0');
const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const DOW = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

function hhmm(d) { return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`; }

function ago(t) {
  if (!t) return 'NEVER';
  const s = (Date.now() - t) / 1000;
  if (s < 60) return 'NOW';
  if (s < 3600) return Math.floor(s / 60) + 'M AGO';
  if (s < 86400) return Math.floor(s / 3600) + 'H AGO';
  return Math.floor(s / 86400) + 'D AGO';
}

/* ---------- show the widget, or a preview when run in the app ---------- */
async function present(w, fallbackFamily = 'medium') {
  if (config.runsInWidget) { Script.setWidget(w); return; }
  const fam = config.widgetFamily || fallbackFamily;
  if (fam === 'small') await w.presentSmall();
  else if (fam === 'large') await w.presentLarge();
  else await w.presentMedium();
}

// A quick alert with buttons. Returns the index of the tapped button.
async function ask(title, message, buttons = ['OK'], cancel) {
  const a = new Alert();
  a.title = title;
  if (message) a.message = message;
  buttons.forEach((b) => a.addAction(b));
  if (cancel) a.addCancelAction(cancel);
  return await a.presentSheet();
}

// Error widget, so a failure still looks on-theme.
function errorWidget(label, err) {
  const w = newWidget();
  header(w, label, 'ERR', 'red');
  w.addSpacer();
  text(w, 'SIGNAL LOST', { font: T.font.display(T.size.title), color: 'red' });
  text(w, String(err && err.message || err).slice(0, 90), { size: T.size.hud, color: 'dim', lines: 3 });
  return w;
}

// Days until the holiday date (e.g. 12-25), or null once it has passed this year.
function daysUntilHoliday() {
  const [m, d] = HOLIDAY.countdownTo.split('-').map(Number);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const target = new Date(today.getFullYear(), m - 1, d);
  const n = Math.round((target - today) / 86400000);
  return n >= 0 ? n : null;
}

module.exports = {
  T, C, fm, ROOT, path, MODE, BULLET, HOLIDAY, daysUntilHoliday, ensureLocal, readJSON, writeJSON,
  newWidget, text, row, col, header, rule, runURL,
  pad2, dayKey, DOW, MON, hhmm, ago, present, ask, errorWidget,
};

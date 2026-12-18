// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: deep-gray; icon-glyph: snowflake;
/* ==========================================================================
   hs-holiday.js  //  the holiday button.
   Flips every hs-* widget between the normal theme and the holiday
   theme (colours + bullet live in hs-theme.js -> holiday).
   - From Shortcuts ("HS Holiday", Run In App OFF): toggles silently and
     returns "holiday" or "normal", which the shortcut uses to set the
     matching wallpaper. Parameter "on" / "off" forces a mode.
   - As a small widget: shows the current mode; tap toggles it.
   - Run in the app: toggles and shows a preview.
   Also caches both wallpapers in hs-data/ so the shortcut works offline.
   ========================================================================== */

const L = importModule('hs-lib');
const { T } = L;
const fm = L.fm;

const WALLS = { holiday: 'wallpaper-holiday.png', normal: 'wallpaper.png' };

async function cacheWallpapers() {
  const base = (T.settings && T.settings.siteBase) || 'https://lechuger.github.io/homescreen';
  for (const file of Object.values(WALLS)) {
    const p = L.path(file);
    if (fm.fileExists(p)) continue;
    try { fm.writeImage(p, await new Request(`${base}/${file}`).loadImage()); } catch (e) {}
  }
}

function setMode(mode) {
  L.writeJSON('mode.json', { mode, at: Date.now() });
  return mode;
}

function nextMode(want) {
  const w = String(want || 'toggle').toLowerCase();
  if (w === 'on' || w === 'holiday') return 'holiday';
  if (w === 'off' || w === 'normal') return 'normal';
  return L.MODE === 'holiday' ? 'normal' : 'holiday';
}

// Small widget: the button itself. It reads the mode at build time.
function buildWidget() {
  const on = L.MODE === 'holiday';
  const w = L.newWidget();
  w.url = L.runURL(Script.name(), { toggle: 1 });
  L.header(w, 'HOLIDAY', on ? 'ON' : 'OFF', on ? 'red' : 'dim');
  w.addSpacer();
  L.text(w, on ? '✱' : '■', { font: T.font.display(T.size.huge), color: on ? 'red' : 'faint' });
  w.addSpacer(4);
  L.text(w, on ? 'SEASON MODE.' : 'STANDARD.', { font: T.font.display(T.size.title), lines: 1 });
  const n = L.daysUntilHoliday();
  L.text(w, on && n !== null ? `T-${n}D · TAP TO END` : 'TAP TO SWITCH', { size: T.size.hud, color: on ? 'green' : 'dim', lines: 1 });
  return w;
}

try {
  const sp = args.shortcutParameter;
  const q = args.queryParameters || {};
  if (config.runsInWidget) {
    Script.setWidget(buildWidget());
  } else if (sp !== undefined && sp !== null) {
    // Shortcuts: no UI. Hand back the new mode for the wallpaper step.
    const mode = setMode(nextMode(typeof sp === 'object' ? sp.mode : sp));
    await cacheWallpapers();
    Script.setShortcutOutput(mode);
  } else {
    const mode = setMode(nextMode(q.mode));
    await cacheWallpapers();
    await L.ask(mode === 'holiday' ? '✱ Holiday mode on' : 'Holiday mode off',
      'Widgets switch on their next refresh. Use the "HS Holiday" shortcut to change the wallpaper too.', ['OK']);
  }
} catch (e) {
  if (config.runsInWidget) Script.setWidget(L.errorWidget('HOLIDAY', e));
  else throw e;
}
Script.complete();

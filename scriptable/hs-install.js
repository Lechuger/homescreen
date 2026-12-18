// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: deep-gray; icon-glyph: download;
/* ==========================================================================
   hs-install.js  //  one paste installs (or updates) every hs-* script.
   Paste this into a new Scriptable script, name it "hs-install", run it.
   Run it again any time to pull the latest versions from GitHub.
   Your data in hs-data/ is never touched.
   ========================================================================== */

const REPO = 'Lechuger/homescreen';
const BRANCH = 'main';
const FILES = [
  'hs-theme', 'hs-lib', 'hs-chesscore',
  'hs-calendar', 'hs-weather', 'hs-photos', 'hs-movies',
  'hs-chess', 'hs-counter', 'hs-revisionists', 'hs-holiday', 'hs-install',
];
// Keep your own edits to the theme: it is only written the first time.
const KEEP_IF_PRESENT = ['hs-theme'];

const fm = module.filename.includes('Mobile Documents') ? FileManager.iCloud() : FileManager.local();
const dir = module.filename.replace(/\/[^/]+$/, '');
const done = [], kept = [], failed = [];

for (const name of FILES) {
  const target = fm.joinPath(dir, name + '.js');
  if (KEEP_IF_PRESENT.includes(name) && fm.fileExists(target)) { kept.push(name); continue; }
  try {
    const url = `https://raw.githubusercontent.com/${REPO}/${BRANCH}/scriptable/${name}.js?t=${Date.now()}`;
    const req = new Request(url);
    const code = await req.loadString();
    if (req.response.statusCode !== 200 || !code.includes('Scriptable')) throw new Error('HTTP ' + req.response.statusCode);
    fm.writeString(target, code);
    done.push(name);
  } catch (e) { failed.push(`${name} (${e.message})`); }
}

const a = new Alert();
a.title = failed.length ? 'Installed with errors' : 'Installed';
a.message = `Updated: ${done.length}\n`
  + (kept.length ? `Kept your copy: ${kept.join(', ')}\n` : '')
  + (failed.length ? `Failed: ${failed.join(', ')}` : '');
a.addAction('OK');
await a.presentAlert();
Script.complete();

// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: deep-gray; icon-glyph: images;
/* ==========================================================================
   hs-photos.js  //  album cycler with a thin border + mono caption.
   Widgets cannot read your Photos library, so albums are copied into
   hs-data/photos/<ALBUM NAME>/ . Two ways to fill them:
     1. Run this script in Scriptable -> "Add photos to an album".
     2. The "HS Add Album" shortcut (bulk, see shortcuts/README.md).
   Widget Parameter: an album name, or blank for every album.
   A new photo shows every settings.photoMinutes (30) minutes.
   ========================================================================== */

const L = importModule('hs-lib');
const { T } = L;
const fm = L.fm;
const DIR = L.path('photos');
if (!fm.fileExists(DIR)) fm.createDirectory(DIR, true);

const isImg = (n) => /\.(jpe?g|png|heic)$/i.test(n);

function albums() {
  return fm.listContents(DIR).filter((n) => fm.isDirectory(fm.joinPath(DIR, n))).sort();
}

function photosIn(album) {
  const d = fm.joinPath(DIR, album);
  return fm.listContents(d).filter(isImg).sort().map((n) => ({ album, file: fm.joinPath(d, n) }));
}

/* ---------- image helpers ---------- */
// Scale an image down so the widget never runs out of memory.
function shrink(img, maxSide = 1200) {
  const { width: w, height: h } = img.size;
  const k = Math.min(1, maxSide / Math.max(w, h));
  if (k === 1) return img;
  const ctx = new DrawContext();
  ctx.size = new Size(Math.round(w * k), Math.round(h * k));
  ctx.respectScreenScale = false;
  ctx.drawImageInRect(img, new Rect(0, 0, ctx.size.width, ctx.size.height));
  return ctx.getImage();
}

// Crop to fill a box (like CSS object-fit: cover).
function cover(img, W, H) {
  const { width: w, height: h } = img.size;
  const k = Math.max(W / w, H / h);
  const ctx = new DrawContext();
  ctx.size = new Size(W, H);
  ctx.respectScreenScale = false;
  ctx.drawImageInRect(img, new Rect((W - w * k) / 2, (H - h * k) / 2, w * k, h * k));
  return ctx.getImage();
}

// Full widget art: black field, inset photo, 1px border, caption strip.
function compose(img, family, caption, index) {
  const pts = { small: [170, 170], medium: [364, 170], large: [364, 382] }[family] || [170, 170];
  const K = 3; // draw at 3x for sharpness
  const W = pts[0] * K, H = pts[1] * K;
  const inset = 8 * K, capH = 22 * K;
  const pw = W - inset * 2, ph = H - inset * 2 - capH;

  const ctx = new DrawContext();
  ctx.size = new Size(W, H);
  ctx.respectScreenScale = false;
  ctx.opaque = true;
  ctx.setFillColor(L.C('bg'));
  ctx.fillRect(new Rect(0, 0, W, H));
  ctx.drawImageInRect(cover(img, pw, ph), new Rect(inset, inset, pw, ph));
  ctx.setStrokeColor(L.C('faint'));
  ctx.setLineWidth(K);
  ctx.strokeRect(new Rect(inset, inset, pw, ph));

  ctx.setFont(T.font.mono(9 * K));
  ctx.setTextColor(L.C('cyan'));
  ctx.drawText(L.BULLET, new Point(inset, H - capH + 5 * K));
  ctx.setTextColor(L.C('dim'));
  ctx.drawText(caption, new Point(inset + 12 * K, H - capH + 5 * K));
  ctx.setTextAlignedRight();
  ctx.drawTextInRect(index, new Rect(inset, H - capH + 5 * K, pw, 12 * K));
  return ctx.getImage();
}

/* ---------- widget ---------- */
async function buildWidget(family) {
  const want = (args.widgetParameter || '').trim();
  const list = albums().filter((a) => !want || a.toLowerCase() === want.toLowerCase()).flatMap(photosIn);
  const w = L.newWidget(0);
  w.url = 'photos-redirect://';

  if (!list.length) {
    w.setPadding(14, 14, 14, 14);
    L.header(w, 'PHOTO', 'EMPTY', 'cyan');
    w.addSpacer();
    L.text(w, 'NO ALBUMS YET.', { font: T.font.display(T.size.title) });
    L.text(w, 'RUN hs-photos IN SCRIPTABLE TO ADD ONE.', { size: T.size.hud, color: 'dim', lines: 3 });
    w.url = L.runURL(Script.name());
    return w;
  }

  const mins = T.settings.photoMinutes;
  const slot = Math.floor(Date.now() / (mins * 60000));
  const pick = list[slot % list.length];
  await L.ensureLocal(pick.file);
  const img = fm.readImage(pick.file);
  const i = list.filter((p) => p.album === pick.album).indexOf(pick) + 1;
  const n = list.filter((p) => p.album === pick.album).length;
  w.backgroundImage = compose(img, family, pick.album.toUpperCase(), `${L.pad2(i)} / ${L.pad2(n)}`);
  w.refreshAfterDate = new Date((slot + 1) * mins * 60000);
  return w;
}

/* ---------- in-app album manager ---------- */
async function chooseAlbum(allowNew) {
  const names = albums();
  const a = new Alert();
  a.title = 'Which album?';
  names.forEach((n) => a.addAction(`${n}  (${photosIn(n).length})`));
  if (allowNew) a.addAction('+ New album');
  a.addCancelAction('Cancel');
  const i = await a.presentSheet();
  if (i === -1) return null;
  if (i < names.length) return names[i];
  const p = new Alert();
  p.title = 'New album name';
  p.addTextField('e.g. Summer 2026');
  p.addAction('Create');
  p.addCancelAction('Cancel');
  if ((await p.presentAlert()) === -1) return null;
  const name = p.textFieldValue(0).trim().replace(/[\/:]/g, '-');
  if (!name) return null;
  fm.createDirectory(fm.joinPath(DIR, name), true);
  return name;
}

async function addPhotos() {
  const album = await chooseAlbum(true);
  if (!album) return;
  let added = 0;
  while (true) {
    let img;
    try { img = await Photos.fromLibrary(); } catch (e) { break; } // cancelled
    const name = `${Date.now()}.jpg`;
    fm.write(fm.joinPath(DIR, album, name), Data.fromJPEG(shrink(img)));
    added++;
    if ((await L.ask(`Added ${added} to ${album}`, null, ['Add another'], 'Done')) === -1) break;
  }
}

async function removeAlbum() {
  const album = await chooseAlbum(false);
  if (!album) return;
  if ((await L.ask(`Delete "${album}"?`, 'Only the widget copies are removed. Your Photos library is not touched.', ['Delete'], 'Cancel')) === 0) {
    fm.remove(fm.joinPath(DIR, album));
  }
}

try {
  if (config.runsInWidget) {
    Script.setWidget(await buildWidget(config.widgetFamily));
  } else {
    const i = await L.ask('PHOTO ALBUMS', `${albums().length} album(s) on the widget`,
      ['Add photos to an album', 'Delete an album', 'Preview small', 'Preview medium'], 'Close');
    if (i === 0) await addPhotos();
    else if (i === 1) await removeAlbum();
    else if (i === 2) await (await buildWidget('small')).presentSmall();
    else if (i === 3) await (await buildWidget('medium')).presentMedium();
  }
} catch (e) {
  if (config.runsInWidget) Script.setWidget(L.errorWidget('PHOTO', e));
  else throw e;
}
Script.complete();

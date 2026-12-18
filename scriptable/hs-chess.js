// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: deep-gray; icon-glyph: chess-knight;
/* ==========================================================================
   hs-chess.js  //  daily puzzle board, drawn with Firstmove's own engine.
   - Board: Lichess daily puzzle (free API, no key), replayed through
     hs-chesscore.js (Firstmove core.js) to get the position.
   - Small: board + side to move. Tap = solve on Lichess.
   - Medium: adds rating, themes and two links (Lichess / Firstmove coach).
   Your Firstmove game history lives inside Claude, so it can't show here.
   ========================================================================== */

const L = importModule('hs-lib');
const FM = importModule('hs-chesscore');
const { T } = L;
const LINKS = T.settings.links;

// Board colours: graphite squares with a cold blue tint (Firstmove's blue board, at night).
const BOARD = L.MODE === 'holiday'
  ? { light: '#2B2925', dark: '#0F1A14', white: '#FFF8EE', black: '#E5383B', last: '#F2C14E' } // pine + holly
  : { light: '#2A2C33', dark: '#14161D', white: '#FAFAFA', black: '#00CFFF', last: '#FFB300' };
// Solid glyphs for both sides; \uFE0E stops iOS from drawing emoji.
const GLYPH = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };

async function getPuzzle() {
  const today = L.dayKey();
  const cached = await L.readJSON('chess.json', null);
  if (cached && cached.day === today) return cached;
  try {
    const req = new Request('https://lichess.org/api/puzzle/daily');
    req.headers = { Accept: 'application/json' };
    const j = await req.loadJSON();
    const g = FM.parseGame(j.game.pgn);
    const last = g.hist[g.hist.length - 1];
    const p = {
      day: today,
      id: j.puzzle.id,
      rating: j.puzzle.rating,
      themes: (j.puzzle.themes || []).slice(0, 3),
      moves: (j.puzzle.solution || []).length,
      fen: g.fen(),
      last: last ? [last.m.from, last.m.to] : [],
    };
    L.writeJSON('chess.json', p);
    return p;
  } catch (e) {
    if (cached) return { ...cached, stale: true };
    throw e;
  }
}

// Draw the board as an image. Solver's side sits at the bottom.
function drawBoard(fen, last, px) {
  const pos = new FM.Pos(fen);
  const flip = pos.turn === 'b';
  const sq = px / 8;
  const ctx = new DrawContext();
  ctx.size = new Size(px, px);
  ctx.respectScreenScale = false;
  ctx.opaque = true;
  ctx.setFont(Font.systemFont(sq * 0.78));
  ctx.setTextAlignedCenter();

  for (let i = 0; i < 64; i++) {
    const f = i & 7, r = i >> 3;
    const x = (flip ? 7 - f : f) * sq;
    const y = (flip ? r : 7 - r) * sq;
    ctx.setFillColor(new Color((f + r) % 2 ? BOARD.light : BOARD.dark));
    ctx.fillRect(new Rect(x, y, sq, sq));
    if (last.includes(i)) {
      ctx.setFillColor(new Color(BOARD.last, 0.28));
      ctx.fillRect(new Rect(x, y, sq, sq));
    }
    const p = pos.b[i];
    if (p) {
      ctx.setTextColor(new Color(p < 'a' ? BOARD.white : BOARD.black));
      ctx.drawTextInRect(GLYPH[p.toLowerCase()] + '\uFE0E', new Rect(x, y + sq * 0.02, sq, sq));
    }
  }
  return { img: ctx.getImage(), turn: pos.turn };
}

async function buildWidget(family) {
  const p = await getPuzzle();
  const w = L.newWidget(12);
  w.url = LINKS.lichessDaily;
  const side = new FM.Pos(p.fen).turn === 'w' ? 'WHITE' : 'BLACK';

  if (family === 'small') {
    L.header(w, `DAILY // ${p.rating}`, '', 'cyan');
    w.addSpacer(4);
    const r = L.row(w, 0);
    r.addSpacer();
    const b = r.addImage(drawBoard(p.fen, p.last, 360).img);
    b.imageSize = new Size(108, 108);
    r.addSpacer();
    w.addSpacer(4);
    L.text(w, `${side} TO MOVE`, { size: T.size.hud, color: side === 'WHITE' ? 'ink' : 'cyan', align: 'center' });
    return w;
  }

  const r = L.row(w, 12);
  const b = r.addImage(drawBoard(p.fen, p.last, 420).img);
  b.imageSize = new Size(132, 132);
  const c = L.col(r, 3);
  L.header(c, 'DAILY PUZZLE', p.stale ? 'STALE' : '', 'cyan');
  c.addSpacer(2);
  L.text(c, `${side} TO MOVE`, { font: T.font.display(T.size.title), lines: 1 });
  const s = L.row(c, 6);
  L.text(s, 'RATING', { size: T.size.hud, color: 'dim' });
  L.text(s, p.rating, { size: T.size.body, color: 'gold' });
  L.text(s, `· ${Math.ceil(p.moves / 2)} MOVES`, { size: T.size.hud, color: 'dim' });
  L.text(c, p.themes.join(' / ').replace(/([A-Z]|\d+)/g, ' $1').toUpperCase(), { size: T.size.hud, color: 'dim', lines: 2 });
  c.addSpacer();
  const a = c.addStack(); a.url = LINKS.lichessDaily;
  L.text(a, 'SOLVE ON LICHESS →', { size: T.size.hud + 1, color: 'cyan' });
  const f = c.addStack(); f.url = LINKS.firstmove;
  L.text(f, 'FIRSTMOVE COACH →', { size: T.size.hud + 1, color: 'purple' });
  w.refreshAfterDate = new Date(Date.now() + 3 * 3600 * 1000);
  return w;
}

try {
  await L.present(await buildWidget(config.widgetFamily || 'medium'));
} catch (e) {
  if (config.runsInWidget) Script.setWidget(L.errorWidget('CHESS', e));
  else throw e;
}
Script.complete();

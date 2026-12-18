// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: deep-gray; icon-glyph: palette;
/* ==========================================================================
   hs-theme.js  //  ONE place to tweak every widget.
   Colors were sampled straight from the "Revisionists" explainer video.
   Every hs-*.js widget reads this file through importModule('hs-theme').
   ========================================================================== */

const color = {
  bg:     '#000000', // OLED black, blends into the wallpaper
  ink:    '#FAFAFA', // primary text (video's off-white)
  dim:    '#8A8A8E', // small HUD labels
  faint:  '#3A3A3C', // separators, empty states
  line:   '#1C1C1E', // hairline borders

  red:    '#FF4248', // alerts, "WANTED", heat, storms
  cyan:   '#00CFFF', // links, live status, times
  gold:   '#FFB300', // counts, money, scores
  green:  '#14AE5D', // good / positive / "2003"
  purple: '#AB64FB', // D&D, rules
  orange: '#FF7100', // time, streaks, all-day
};

// The six-colour stripe from the video's end card, in order.
const stripe = ['red', 'cyan', 'purple', 'gold', 'green', 'orange'];

// Fonts. "display" = the video's heavy grotesk headlines.
// "mono" = the HUD text ("BEAT 044 / 181").
const font = {
  display: (size) => Font.heavySystemFont(size),
  mono:    (size) => Font.boldMonospacedSystemFont(size),
  monoReg: (size) => Font.regularMonospacedSystemFont(size),
};

// Text sizes used across widgets, so everything lines up.
const size = { hud: 9, body: 12, title: 15, big: 34, huge: 46 };

/* ---------- holiday mode (toggled by hs-holiday.js) ----------
   Same layout, still black. Only these colours and the bullet change.
   Every widget's accent maps onto a small winter set: holly red,
   pine green, candle gold, frost, warm candle-white. */
const holiday = {
  color: {
    ink:    '#FFF8EE', // warm candle-white
    dim:    '#8E877B',
    faint:  '#3A3630',
    line:   '#1E1C19',
    red:    '#E5383B', // holly
    cyan:   '#CFEFFF', // frost (links, times)
    gold:   '#F2C14E', // candle gold
    green:  '#2A9D5C', // pine
    purple: '#E5383B', // D&D goes holly red
    orange: '#F2C14E', // streaks go gold
  },
  bullet: '✱', // replaces ■ in every HUD header
  countdownTo: '12-25', // calendar header counts down to this date (MM-DD)
};

/* ---------- personal settings ---------- */
const settings = {
  // The install site; hs-holiday.js downloads the wallpapers from here.
  siteBase: 'https://lechuger.github.io/homescreen',

  // Weather: used when Location is off or fails.
  weatherFallback: { name: 'FRESNO', lat: 36.7378, lon: -119.7871 },
  units: { temp: 'fahrenheit', wind: 'mph' },

  // Calendar: how many days ahead. Filters are built from your calendars.
  calendarDays: 7,
  // Hide calendars by exact name, e.g. ['Birthdays', 'US Holidays'].
  calendarHide: ['Birthdays'],

  // Photo widget: minutes between photos.
  photoMinutes: 30,

  // Links the widgets open.
  links: {
    revisionists: 'https://lechuger.github.io/revisionists/index.html',
    revisionistsSheet: 'https://lechuger.github.io/revisionists/Character%20Sheet.html',
    revisionistsWiki: 'https://lechuger.github.io/revisionists/Wiki.html',
    revisionistsDM: 'https://lechuger.github.io/revisionists-dm/index.html',
    firstmove: 'https://claude.ai/artifact/UjN61QQ931AyS62ZwN5pCM',
    lichessDaily: 'https://lichess.org/training/daily',
    // Paste your Movie Tally link here to open it after a sync.
    movieTally: '',
  },

  // GitHub repos the D&D widget watches (public, no key needed).
  repos: ['Lechuger/revisionists', 'Lechuger/revisionists-dm'],
};

module.exports = { color, stripe, font, size, settings, holiday };

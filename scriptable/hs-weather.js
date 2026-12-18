// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: deep-gray; icon-glyph: cloud;
/* ==========================================================================
   hs-weather.js  //  text-only weather readout.
   Data: Open-Meteo (free, no API key). Falls back to the city in
   hs-theme.js (Fresno) when Location is off. Caches the last good reading.
   Small: temp + condition + H/L + status.  Medium adds a detail column.
   ========================================================================== */

const L = importModule('hs-lib');
const { T } = L;
const S = T.settings;

// WMO weather codes -> short HUD words.
function condition(code) {
  if (code === 0) return 'CLEAR';
  if (code <= 2) return 'PARTLY CLOUDY';
  if (code === 3) return 'OVERCAST';
  if (code <= 48) return 'FOG';
  if (code <= 57) return 'DRIZZLE';
  if (code <= 67) return 'RAIN';
  if (code <= 77) return 'SNOW';
  if (code <= 82) return 'SHOWERS';
  if (code <= 86) return 'SNOW SHOWERS';
  return 'THUNDERSTORM';
}

// The one coloured status line. First match wins.
function status(d) {
  if (d.code >= 95) return { text: 'STORM WARNING', color: 'red' };
  if (d.temp >= 100) return { text: 'HEAT ' + Math.round(d.temp) + '°', color: 'red' };
  if (d.rain >= 50) return { text: `RAIN ${d.rain}%`, color: 'cyan' };
  if (d.wind >= 25) return { text: `WIND ${Math.round(d.wind)} MPH`, color: 'orange' };
  if (d.temp <= 32) return { text: 'FREEZE', color: 'cyan' };
  return { text: 'ALL CLEAR', color: 'green' };
}

async function locate() {
  try {
    Location.setAccuracyToThreeKilometers();
    const loc = await Location.current();
    let name = '';
    try {
      const g = await Location.reverseGeocode(loc.latitude, loc.longitude);
      name = (g[0] && (g[0].locality || g[0].subAdministrativeArea)) || '';
    } catch (e) {}
    return { lat: loc.latitude, lon: loc.longitude, name: (name || 'HERE').toUpperCase() };
  } catch (e) {
    return { ...S.weatherFallback };
  }
}

async function fetchWeather() {
  const where = await locate();
  const url = 'https://api.open-meteo.com/v1/forecast'
    + `?latitude=${where.lat}&longitude=${where.lon}`
    + '&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m'
    + '&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code,sunset'
    + `&temperature_unit=${S.units.temp}&wind_speed_unit=${S.units.wind}&timezone=auto&forecast_days=2`;
  const j = await new Request(url).loadJSON();
  const d = {
    name: where.name,
    temp: j.current.temperature_2m,
    feels: j.current.apparent_temperature,
    code: j.current.weather_code,
    wind: j.current.wind_speed_10m,
    hi: j.daily.temperature_2m_max[0],
    lo: j.daily.temperature_2m_min[0],
    rain: j.daily.precipitation_probability_max[0] || 0,
    sunset: j.daily.sunset[0],
    tmrw: { hi: j.daily.temperature_2m_max[1], lo: j.daily.temperature_2m_min[1], code: j.daily.weather_code[1] },
    at: Date.now(),
  };
  L.writeJSON('weather.json', d);
  return d;
}

async function getData() {
  try { return { d: await fetchWeather(), stale: false }; }
  catch (e) {
    const d = await L.readJSON('weather.json', null);
    if (!d) throw e;
    return { d, stale: true };
  }
}

const deg = (n) => Math.round(n) + '°';

async function buildWidget(family) {
  const { d, stale } = await getData();
  const st = status(d);
  const w = L.newWidget();
  w.url = 'weather://';
  w.refreshAfterDate = new Date(Date.now() + 30 * 60 * 1000);

  L.header(w, d.name, stale ? 'STALE' : L.hhmm(new Date(d.at)), 'cyan');
  w.addSpacer();

  const main = L.row(w, 12);
  main.bottomAlignContent();
  const left = L.col(main, 0);
  L.text(left, deg(d.temp), { font: T.font.display(T.size.huge), lines: 1 });
  L.text(left, condition(d.code), { size: T.size.body - 1, lines: 1 });
  L.text(left, `H ${deg(d.hi)}  L ${deg(d.lo)}`, { size: T.size.hud + 1, color: 'dim', lines: 1 });

  if (family !== 'small') {
    main.addSpacer();
    const right = L.col(main, 3);
    const line = (k, v) => { const r = L.row(right, 6); L.text(r, k, { size: T.size.hud, color: 'dim' }); r.addSpacer(); L.text(r, v, { size: T.size.hud + 1 }); };
    line('FEELS', deg(d.feels));
    line('WIND', Math.round(d.wind) + ' MPH');
    line('RAIN', d.rain + '%');
    line('SUNSET', L.hhmm(new Date(d.sunset)));
    line('TMRW', `${deg(d.tmrw.hi)}/${deg(d.tmrw.lo)} ${condition(d.tmrw.code).split(' ')[0]}`);
    right.size = new Size(150, 0);
  }

  w.addSpacer(6);
  L.text(w, '● ' + st.text, { size: T.size.hud + 1, color: st.color, lines: 1 });
  return w;
}

try {
  await L.present(await buildWidget(config.widgetFamily || 'small'), 'small');
} catch (e) {
  if (config.runsInWidget) Script.setWidget(L.errorWidget('WEATHER', e));
  else throw e;
}
Script.complete();

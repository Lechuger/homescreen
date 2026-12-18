# HOMESCREEN

```
■ HOMESCREEN // BLACK + TEXT                         01 / 03
```

A black-and-text iPhone Home Screen with colours sampled from the
*Revisionists* explainer video. It has three pages, custom icons,
Scriptable widgets and an original arcade game (Paradox Run) that works offline.

Install site: **https://lechuger.github.io/homescreen/** (open it in Safari on the phone).

## What's in here

| Path | What it is |
|---|---|
| `apps.json` | Every app: code, folder, how it opens. Edit this, then run the build. |
| `tools/build.py` | Makes the icons, the icon profile and the scheme test page. |
| `scriptable/hs-theme.js` | **One file for every colour, font and setting.** |
| `scriptable/hs-*.js` | Widgets: calendar, weather, photos, movies, chess, counter, revisionists, holiday toggle |
| `scriptable/hs-install.js` | Paste once in Scriptable; installs and updates the rest. |
| `shortcuts/README.md` | Recipes for the shortcuts that drive logging, app launching and photo sync. |
| `movie-tally/Movie_Tally.html` | Movie Tally with a new **Send to widget** button. |
| `docs/` | The install site (GitHub Pages): profile, icons, test page, `run/` (Paradox Run) |

![All Home Screen icons](docs/icon-preview.png)

## Token sheet

| Token | Hex | Job |
|---|---|---|
| bg | `#000000` | OLED black |
| ink | `#FAFAFA` | text |
| dim | `#8A8A8E` | HUD labels |
| red | `#FF4248` | alerts |
| cyan | `#00CFFF` | links, live |
| gold | `#FFB300` | counts |
| green | `#14AE5D` | good, 2003 |
| purple | `#AB64FB` | D&D |
| orange | `#FF7100` | time, streaks |

Headlines use heavy grotesk (SF Pro Heavy in widgets, Inter Tight Black on icons).
HUD text uses monospace (SF Mono / JetBrains Mono).

## Layout

```
PAGE 1 — HOME                PAGE 2 — LOGS               PAGE 3 — ARCADE & D&D
┌───────────────────────┐   ┌───────────────────────┐   ┌───────────────────────┐
│ hs-calendar  (medium) │   │ hs-counter  (medium)  │   │ hs-revisionists (med) │
├───────────┬───────────┤   ├───────────────────────┤   ├─────┬─────┬─────┬─────┤
│hs-weather │ hs-photos │   │ hs-movies   (medium)  │   │run  │ rev │ dm  │chess│
│  (small)  │  (small)  │   ├───────────┬───────────┤   ├─────┼─────┼─────┼─────┤
├─────┬─────┼─────┬─────┤   │ hs-chess  │ hs-photos │   │steam│ ps  │tally│     │
│money│media│socl │tools│   │  (small)  │ (album 2) │   └─────┴─────┴─────┴─────┘
│schl │cam  │crono│holi │   └───────────┴───────────┘
└─────┴─────┴─────┴─────┘
 DOCK: call (folder) · Messages · web
```

| Folder | Contents |
|---|---|
| money | wallet, cash app, amazon, chase |
| media | plex, youtube, spotify, disney+, audible |
| socl | tiktok, discord, reddit, bumble, hellotalk, letterboxd |
| tools | voice memos, clock, measure, magnifier, calculator, shortcuts, passwords, translate, weather, scriptable |
| schl | Canvas (real app, keeps its badge), zoom |
| cam | camera, photos, huji, capcut |
| call (dock) | Phone, FaceTime, Contacts (real apps) |

## Holiday mode

One tap switches to a minimal holiday version, and another tap switches back.
- **Widgets:** the same layout, still black. Accents become holly red, pine green, candle gold and frost. `■` bullets become `✱`. The calendar counts down to 12/25.
- **Chess board:** pine squares with holly-red pieces.
- **Wallpaper:** black with faint snow and a thin red/white stripe behind the dock (`docs/wallpaper-holiday.png`).
- **Icons:** stay as they are. iOS can't swap profile icons with one tap, and black and white already suits the season.

To set it up, build the `HS Holiday` shortcut (`shortcuts/README.md` §1b). Then tap the **holiday** snowflake icon, its Control Center button, or the `hs-holiday` widget.
Colours live in `hs-theme.js` under `holiday`.

## Install, in order

1. **Wallpaper.** On the install site tap **Black wallpaper**, save it to Photos. Settings → Wallpaper → Add New → set it on both screens.
2. **Icon style.** Long-press the Home Screen → Edit → Customize → **Tinted**, slider to white. This turns the real apps you keep (Messages, Canvas, Phone) monochrome.
3. **Scriptable.** Install it. On the install site tap **Copy installer**. In Scriptable: **+**, paste, name it `hs-install`, run ▶. Every `hs-*` script appears.
4. **Shortcuts.** Build the ones in `shortcuts/README.md`: `HS Open` (one shortcut opens 12 apps), the two log buttons, `HS Holiday` and `HS Add Album`.
5. **Test schemes.** Open `test.html` on the install site. Tap **open** on each row. Note any that do nothing.
6. **Icon profile.** Tap **Install icon profile** → Settings → Profile Downloaded → Install. 39 icons appear.
7. **Hide the originals.** For each app that now has a black icon: long-press the colourful original → Remove App → **Remove from Home Screen** (not Delete). It stays in the App Library.
8. **Folders.** Drag the new icons into folders named as in the table above.
9. **Widgets.** Long-press → Edit → Add Widget → Scriptable → pick the size → tap the widget → Script: `hs-…`, When Interacting: **Run Script**.
   - `hs-calendar` medium · `hs-weather` small · `hs-photos` small (Parameter: blank or an album name)
   - `hs-counter` medium · `hs-movies` medium · `hs-chess` small
   - `hs-revisionists` medium (Parameter: next session date like `2026-12-20`, optional)
10. **Photos.** Run `hs-photos` in Scriptable → Add photos to an album. Or run `HS Add Album`.
11. **Movie Tally.** Replace your Movie Tally with `movie-tally/Movie_Tally.html` (upload it to Claude in place of the old one). Then Menu → Backup & options → **Send to widget**, and tap the widget.
12. **Arcade.** Open the run icon once while online. After that Paradox Run works with no signal.

## iOS limits and the workaround for each

> **Why app icons go through `docs/go/`:** iOS opens profile icons in your *default browser*. When that's Chrome,
> app links like `spotify://` or `shortcuts://` fail with "site can't be reached". So each app icon opens the
> tiny launcher page as a full-screen web app, which runs outside Chrome, and the page hands the link to iOS.

| Limit | Workaround here |
|---|---|
| No API to arrange the Home Screen | Layout map above; done by hand once |
| Custom icons can't be set on real apps | Web clips from a profile, opening the app by URL scheme or a one-action shortcut |
| Web clips have no notification badges | Discord uses a clip anyway (your call); Messages and Canvas stay real and tinted |
| Scriptable widgets have no true buttons | Tap zones run the script (Scriptable opens for a moment); Control Center buttons log with nothing opening |
| Widgets can't read Photos albums | Albums are copied into `Scriptable/hs-data/photos/` |
| Movie Tally and Firstmove data live inside Claude | Movie Tally copies a snapshot to the clipboard; chess shows the Lichess daily puzzle and links to Firstmove |
| Widgets refresh on Apple's schedule | Totals can lag a few minutes after a Control Center log |

## Changing things later

- Colours, fonts, links, weather city: `scriptable/hs-theme.js` (and `COLOR` in `tools/build.py` for icons).
- Add or move an app: edit `apps.json`, run `python3 tools/build.py`, push, reinstall the profile.
- An app won't open from its icon: set its `"mode"` to `"shortcut"` (the `HS Open` shortcut handles it).
- Update widgets: run `hs-install` again (it keeps your `hs-theme.js`).

## Credits

- Paradox Run: an original one-button runner written for this repo (`docs/run/index.html`).
- Chess rules and notation: `hs-chesscore.js` is Firstmove's own `core.js`.
- Daily puzzle: [Lichess](https://lichess.org) open API. Weather: [Open-Meteo](https://open-meteo.com).
- Fonts used for icons: Inter Tight and JetBrains Mono (SIL Open Font License).

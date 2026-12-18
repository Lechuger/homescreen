# Shortcuts blueprints

Apple blocks importing unsigned `.shortcut` files, so build these by hand.
Each one is only a few actions. Names must match exactly.

## 1. `HS Log Hit` and `HS Log Blinker` (Control Center buttons)

Logs without opening any app.

1. New shortcut → add action **Scriptable → Run Script**.
2. Script: `hs-counter`. Parameter: `hit` (or `blink` for the blinker one).
3. Tap the action's arrow and turn **Run In App** OFF.
4. Name it `HS Log Hit` / `HS Log Blinker`.
5. Control Center → long-press → **Add a Control** → **Shortcut** → pick it. Do this twice.

Optional: put `HS Log Hit` on the Action button too (Settings → Action Button → Shortcut).

## 1b. `HS Holiday` (the holiday button)

One tap switches widgets **and** wallpaper to the holiday theme. Tap again to switch back.

1. **Scriptable → Run Script**: Script `hs-holiday`, Parameter `toggle`, **Run In App OFF**.
2. **If** (Shortcut Result) **is** `holiday`:
   - **Get File** → Ask Where to Save OFF → path `Scriptable/hs-data/wallpaper-holiday.png`
3. **Otherwise**:
   - **Get File** → path `Scriptable/hs-data/wallpaper.png`
4. **End If** → **Set Wallpaper Photo** (input: If Result) → Lock Screen and Home Screen → tap the arrow and turn **Show Preview OFF**.
5. Name it `HS Holiday`.

Where the button lives (pick any, they all run the same shortcut):
- the **holiday** icon (snowflake) from the icon profile, on page 1 next to cronometer
- Control Center → Add a Control → Shortcut → `HS Holiday`
- the `hs-holiday` small widget (shows ON/OFF; changes widgets only, not the wallpaper)

Notes:
- The first run downloads both wallpapers into `hs-data/`, so it needs signal once.
- **Set Wallpaper Photo** needs a wallpaper set up from a photo already. If it fails,
  set the black wallpaper once by hand (Settings → Wallpaper → Add New → Photos).
- Widgets switch on their next refresh, usually within a few minutes. Apple decides when.

## 2. `HS Open <App>` (one per app with no URL scheme)

The icon profile opens these apps through a shortcut. The list is in
`docs/shortcuts.txt`. Right now:

```
HS Open Chase       HS Open Bumble      HS Open HelloTalk
HS Open Measure     HS Open Magnifier   HS Open Passwords
HS Open Translate   HS Open Camera      HS Open Huji
HS Open Cronometer  HS Open Steam       HS Open PlayStation
```

Each one is a single action: **Open App → <app>**. Shortcuts shows a small
banner when one runs. That is the price for apps without a URL scheme.

## 3. `HS Add Album` (bulk photos for the photo widget)

For more than a few photos at a time. (For a few, run `hs-photos` in Scriptable instead.)

1. **Find Albums**. Leave the filters off.
2. **Choose from List** (input: Albums). Prompt: `Album for the widget`.
3. **Find Photos** where **Album is `Chosen Item`**. Sort: Random. Limit: 40.
4. **Repeat with Each** (input: Photos):
   1. **Resize Image** (Repeat Item) to width `1200`.
   2. **Convert Image** to JPEG.
   3. **Save File** → Ask Where to Save: OFF → path
      `Scriptable/hs-data/photos/<Chosen Item>/` → Overwrite If File Exists: ON.
5. **Show Notification**: `Album synced`.

Run it again any time to add another album or refresh one.

To refresh albums automatically: Automation → Time of Day → daily → Run
`HS Add Album`. (It asks which album, so for a hands-free version, replace
steps 1–2 with a **Text** action naming the album.)

The widget shows every album by default. Set its Widget Parameter to one
album name to lock it to that album.

#!/usr/bin/env python3
"""
build.py  //  apps.json  ->  icons + install profile + test page.

Outputs (all in docs/, which GitHub Pages serves):
  docs/icons/<code>.png          512px black-and-text icons
  docs/homescreen.mobileconfig   one profile with every Home Screen icon
  docs/shortcuts.txt             app names the single "HS Open" shortcut is asked to open
  docs/test.html                 tap-to-test list for every URL scheme
  docs/run/icon-*.png            Paradox Run web app icons

Usage:  python3 tools/build.py          (needs Pillow: pip install pillow)
Change colours here and in scriptable/hs-theme.js together.
"""
import base64, json, plistlib, uuid, html, sys
from pathlib import Path
from urllib.parse import quote
from PIL import Image, ImageDraw, ImageFont
from glyphs import GLYPHS, Pen

ROOT = Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs"
FONTS = ROOT / "tools" / "fonts"
sys.path.insert(0, str(ROOT / "tools"))

# Same tokens as hs-theme.js (sampled from the Revisionists video).
COLOR = {
    "bg": "#000000", "ink": "#FAFAFA", "dim": "#8A8A8E", "line": "#1C1C1E",
    "red": "#FF4248", "cyan": "#00CFFF", "gold": "#FFB300",
    "green": "#14AE5D", "purple": "#AB64FB", "orange": "#FF7100",
}
SIZE = 512


def font(name, size, weight):
    f = ImageFont.truetype(str(FONTS / name), size)
    f.set_variation_by_name(weight)
    return f


def make_icon(code, accent, idx, out, glyph=None):
    """Black tile, heavy white code OR a line glyph, accent bar + mono index (video HUD style)."""
    if glyph and glyph not in GLYPHS:
        raise SystemExit(f"unknown glyph '{glyph}' for {code}; see tools/glyphs.py")
    S = 4  # draw at 4x, then scale down for smooth edges
    img = Image.new("RGB", (SIZE * S, SIZE * S), COLOR["bg"])
    d = ImageDraw.Draw(img)
    if glyph:
        # Glyph sits top-left in a 228px box, where the letter codes sit.
        mono_g = glyph == "braces"
        sym = lambda units: font("JetBrainsMono.ttf" if mono_g else "InterTight.ttf",
                                 round(units * 2.28 * S), b"ExtraBold" if mono_g else b"Black")
        GLYPHS[glyph](Pen(d, 64, 84, 228, S, COLOR["ink"], COLOR["bg"], sym))
    else:
        # Shrink the code until it fits the safe area.
        size = 200 if len(code) <= 2 else 168
        while True:
            f = font("InterTight.ttf", size * S, b"Black")
            if d.textlength(code, font=f) <= (SIZE - 2 * 64) * S or size < 90:
                break
            size -= 6
        d.text((64 * S, 214 * S), code, font=f, fill=COLOR["ink"], anchor="ls")
    # Accent bar and index, bottom left.
    d.rectangle([64 * S, 366 * S, (64 + 84) * S, (366 + 22) * S], fill=COLOR[accent])
    mono = font("JetBrainsMono.ttf", 48 * S, b"Bold")
    d.text(((64 + 84 + 20) * S, 390 * S), idx, font=mono, fill=COLOR["dim"], anchor="ls")
    img.resize((SIZE, SIZE), Image.LANCZOS).save(out, optimize=True)
    return out


OPENER = "HS Open"  # ONE shortcut: Open App <Shortcut Input>


def app_name(app):
    """The app's name exactly as iOS shows it (override with "app_name" in apps.json)."""
    return app.get("app_name", app["name"])


def clip_url(app, base, prefix=None):
    mode = app.get("mode")
    if mode == "shortcut":
        # Every shortcut-mode icon runs the same shortcut and passes the app name as text.
        return f"shortcuts://run-shortcut?name={quote(OPENER)}&input=text&text={quote(app_name(app))}"
    return app["url"].replace("{base}", base)


def main():
    cfg = json.loads((ROOT / "apps.json").read_text())
    base, pid = cfg["base_url"].rstrip("/"), cfg["profile_id"]
    prefix = "HS Open "
    (DOCS / "icons").mkdir(parents=True, exist_ok=True)
    (DOCS / "run").mkdir(parents=True, exist_ok=True)

    payloads, rows, shortcuts = [], [], []
    for app in cfg["apps"]:
        folder = cfg["folders"][app["folder"]]
        png = make_icon(app["code"], folder["accent"], folder["idx"], DOCS / "icons" / f"{app['code']}.png", app.get("glyph"))
        label = app.get("label", app["name"].lower())
        if app.get("keep_real"):
            rows.append((app, label, None))
            continue
        url = raw_url = clip_url(app, base, prefix)
        launch = app.get("mode") in ("scheme", "shortcut")
        if launch:
            # App links go through docs/go/ as a full-screen web app, because iOS
            # opens profile icons in the default browser and Chrome can't open app links.
            url = f"{base}/go/#" + quote(url, safe="")
        if app.get("mode") == "shortcut":
            shortcuts.append(app_name(app))
        ident = f"{pid}.{app['code'].lower()}"
        payloads.append({
            "PayloadType": "com.apple.webClip.managed",
            "PayloadVersion": 1,
            "PayloadIdentifier": ident,
            "PayloadUUID": str(uuid.uuid5(uuid.NAMESPACE_URL, ident)).upper(),
            "PayloadDisplayName": f"{label} ({app['folder']})",
            "Label": label,
            "URL": url,
            "Icon": png.read_bytes(),
            "Precomposed": True,
            "IsRemovable": True,
            "FullScreen": True if launch else bool(app.get("fullscreen", False)),
            "IgnoreManifestScope": True,
        })
        rows.append((app, label, raw_url))

    profile = {
        "PayloadType": "Configuration",
        "PayloadVersion": 1,
        "PayloadIdentifier": pid,
        "PayloadUUID": str(uuid.uuid5(uuid.NAMESPACE_URL, pid)).upper(),
        "PayloadDisplayName": "HOMESCREEN // black + text icons",
        "PayloadDescription": "Adds black-and-text Home Screen icons. Remove this profile to remove them all.",
        "PayloadOrganization": "homescreen",
        "PayloadRemovalDisallowed": False,
        "PayloadContent": payloads,
    }
    with open(DOCS / "homescreen.mobileconfig", "wb") as fh:
        plistlib.dump(profile, fh)

    (DOCS / "shortcuts.txt").write_text(
        f'Build ONE shortcut named "{OPENER}" with one action: Open App -> Shortcut Input.\n'
        "These icons pass it the app names below (must match the Home Screen name):\n\n"
        + "\n".join(shortcuts) + "\n")

    # Paradox Run web app icons.
    for px in (180, 192, 512):
        make_icon("RUN", "purple", "09", DOCS / "run" / f"icon-{px}.png", "runner")
        Image.open(DOCS / "run" / f"icon-{px}.png").resize((px, px), Image.LANCZOS).save(DOCS / "run" / f"icon-{px}.png")

    # Tap-to-test page for URL schemes.
    items = []
    for app, label, url in rows:
        acc = COLOR[cfg["folders"][app["folder"]]["accent"]]
        if url is None:
            how, link = "KEEP REAL APP", ""
        elif app.get("mode") == "shortcut":
            how, link = "SHORTCUT", f'<a href="{html.escape(url)}">run</a>'
        else:
            how, link = app.get("mode", "").upper(), f'<a href="{html.escape(url)}">open</a>'
        items.append(
            f'<li><img src="icons/{app["code"]}.png" alt=""><span class="n">{html.escape(label)}</span>'
            f'<span class="f" style="color:{acc}">{app["folder"].upper()}</span>'
            f'<span class="m">{how}</span>{link}</li>')
    tpl = (ROOT / "tools" / "test.template.html").read_text()
    (DOCS / "test.html").write_text(tpl.replace("<!--ITEMS-->", "\n".join(items)))

    print(f"icons: {len(rows)}  clips: {len(payloads)}  apps opened via HS Open: {len(shortcuts)}")


if __name__ == "__main__":
    main()

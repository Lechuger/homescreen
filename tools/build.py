#!/usr/bin/env python3
"""
build.py  //  apps.json  ->  icons + install profile + test page.

Outputs (all in docs/, which GitHub Pages serves):
  docs/icons/<code>.png          512px black-and-text icons
  docs/homescreen.mobileconfig   one profile with every Home Screen icon
  docs/shortcuts.txt             names of the 'HS Open ...' shortcuts to make
  docs/test.html                 tap-to-test list for every URL scheme
  docs/dino/icon-*.png           Dino web app icons

Usage:  python3 tools/build.py          (needs Pillow: pip install pillow)
Change colours here and in scriptable/hs-theme.js together.
"""
import base64, json, plistlib, uuid, html
from pathlib import Path
from urllib.parse import quote
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs"
FONTS = ROOT / "tools" / "fonts"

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


def make_icon(code, accent, idx, out):
    """Black tile, heavy white code, accent bar + mono index (video HUD style)."""
    img = Image.new("RGB", (SIZE, SIZE), COLOR["bg"])
    d = ImageDraw.Draw(img)
    # Shrink the code until it fits the safe area.
    size = 200 if len(code) <= 2 else 168
    while True:
        f = font("InterTight.ttf", size, b"Black")
        if d.textlength(code, font=f) <= SIZE - 2 * 64 or size < 90:
            break
        size -= 6
    d.text((64, 214), code, font=f, fill=COLOR["ink"], anchor="ls")
    # Accent bar and index, bottom left.
    d.rectangle([64, 366, 64 + 84, 366 + 22], fill=COLOR[accent])
    mono = font("JetBrainsMono.ttf", 48, b"Bold")
    d.text((64 + 84 + 20, 390), idx, font=mono, fill=COLOR["dim"], anchor="ls")
    img.save(out, optimize=True)
    return out


def clip_url(app, base, prefix):
    mode = app.get("mode")
    if mode == "shortcut":
        return "shortcuts://run-shortcut?name=" + quote(prefix + app["name"])
    return app["url"].replace("{base}", base)


def main():
    cfg = json.loads((ROOT / "apps.json").read_text())
    base, pid = cfg["base_url"].rstrip("/"), cfg["profile_id"]
    prefix = "HS Open "
    (DOCS / "icons").mkdir(parents=True, exist_ok=True)
    (DOCS / "dino").mkdir(parents=True, exist_ok=True)

    payloads, rows, shortcuts = [], [], []
    for app in cfg["apps"]:
        folder = cfg["folders"][app["folder"]]
        png = make_icon(app["code"], folder["accent"], folder["idx"], DOCS / "icons" / f"{app['code']}.png")
        label = app.get("label", app["name"].lower())
        if app.get("keep_real"):
            rows.append((app, label, None))
            continue
        url = clip_url(app, base, prefix)
        if app.get("mode") == "shortcut":
            shortcuts.append(prefix + app["name"])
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
            "FullScreen": bool(app.get("fullscreen", False)),
            "IgnoreManifestScope": True,
        })
        rows.append((app, label, url))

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

    (DOCS / "shortcuts.txt").write_text("\n".join(shortcuts) + "\n")

    # Dino web app icons.
    for px in (180, 192, 512):
        make_icon("DNO", "purple", "09", DOCS / "dino" / f"icon-{px}.png")
        Image.open(DOCS / "dino" / f"icon-{px}.png").resize((px, px), Image.LANCZOS).save(DOCS / "dino" / f"icon-{px}.png")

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

    print(f"icons: {len(rows)}  clips: {len(payloads)}  shortcuts to make: {len(shortcuts)}")


if __name__ == "__main__":
    main()

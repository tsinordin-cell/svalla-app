#!/usr/bin/env python3
"""Ritar Svallas appikoner: Båt och text i färgen Havet (Tom 2026-12-14: "Kör på denna!").

Segelbåten är loggan B (Max 2026-11-21, samma form som public/favicon.svg och SvallaLogo.tsx),
texten är ordbilden SVALLA i Playfair Display (src/components/svallaOrdbild.ts), bakgrunden är
toppradens havstoning (#13202f -> #22384f -> #1e5c82). Faviconen ändras inte.
Kör från repots rot:  python3 scripts/ikoner/generera-appikoner.py   (kräver: pip install cairosvg pillow)
"""
import io, re
from pathlib import Path
import cairosvg
from PIL import Image

ORD = re.search(r"ORDBILD_LITEN\s*=\s*['`\"]([^'`\"]+)", Path('src/components/svallaOrdbild.ts').read_text()).group(1)
S = 1024
HAV = ('<defs><linearGradient id="h" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#13202f"/>'
       '<stop offset=".5" stop-color="#22384f"/><stop offset="1" stop-color="#1e5c82"/></linearGradient></defs>')
BAT = ('<line x1="9" y1="20" x2="9" y2="3" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>'
       '<path d="M9,4 L18,18 L9,18 Z" fill="#fff" opacity="0.9"/>'
       '<path d="M9,8 L1,17 L9,17 Z" fill="#fff" opacity="0.5"/>'
       '<path d="M2,20 Q6,17.5 9,20 Q12,17.5 17,20" stroke="#fff" stroke-width="1.2" fill="none" stroke-linecap="round" opacity="0.7"/>')


def innehall():
    s = S * 0.40 / 17.0               # båten 40 % bred, mitt (512, 372)
    t = S * 0.60 / 4050.0             # SVALLA 60 % bred, baslinje 812
    return (f'<g transform="translate({512-9.5*s:.2f},{372-11.5*s:.2f}) scale({s:.4f})">{BAT}</g>'
            f'<g transform="translate({512-2080*t:.2f},812) scale({t:.5f})"><path d="{ORD}" fill="#fff"/></g>')

# Innehållet går från y 150 (mastens topp) till 812 (textens baslinje), mitten y 481.
INNE_MITT_Y = 481


def svg(form='kvadrat', skala=1.0):
    """form: kvadrat (hel yta, systemet rundar), rundad (egen rundning), cirkel, ingen (bara innehåll)."""
    bg = {'kvadrat': '<rect width="1024" height="1024" fill="url(#h)"/>',
          'rundad': '<rect x="0" y="0" width="1024" height="1024" rx="229" fill="url(#h)"/>',
          'android': '<rect x="43" y="43" width="938" height="938" rx="123" fill="url(#h)"/>',
          'cirkel': '<circle cx="512" cy="512" r="512" fill="url(#h)"/>',
          'ingen': ''}[form]
    g = innehall() if skala > 0 else ''  # skala 0 = bara bakgrunden
    if 0 < skala != 1.0:  # krymp kring innehållets mitt och lägg den mitt i rutan (för maskerade ikoner)
        g = f'<g transform="translate(512,512) scale({skala}) translate(-512,-{INNE_MITT_Y})">{g}</g>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">{HAV}{bg}{g}</svg>'


def rita(n, ut, form='kvadrat', skala=1.0, utan_alfa=False):
    png = cairosvg.svg2png(bytestring=svg(form, skala).encode(), output_width=n, output_height=n)
    im = Image.open(io.BytesIO(png)).convert('RGB' if utan_alfa else 'RGBA')
    Path(ut).parent.mkdir(parents=True, exist_ok=True)
    im.save(ut, optimize=True)
    print('skrev', ut, im.size)


if __name__ == '__main__':
    # iPhone-hemskärmen: hel kvadrat, iOS rundar själv (apple-touch-icon vinner över manifestets ikoner).
    rita(180, 'public/apple-touch-icon.png', utan_alfa=True)
    # Manifest "any": egen rundning (Chrome på dator och Android utan mask visar bilden som den är).
    rita(192, 'public/icon-192.png', 'rundad')
    rita(512, 'public/icon-512.png', 'rundad')
    # Manifest "maskable": hel yta, innehållet inom den säkra cirkeln (radie 40 %).
    rita(192, 'public/icon-maskable-192.png', skala=0.80)
    rita(512, 'public/icon-maskable-512.png', skala=0.80)
    # iPhone-appen: 1024 utan genomskinlighet (App Store kräver det).
    rita(1024, 'ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png', utan_alfa=True)
    # Android-appen. Adaptiv ikon: bakgrund (havstoning) + förgrund (108 dp, säker cirkel 66 dp).
    res = 'android/app/src/main/res'
    for namn, dp in (('mdpi', 1), ('hdpi', 1.5), ('xhdpi', 2), ('xxhdpi', 3), ('xxxhdpi', 4)):
        rita(round(48 * dp), f'{res}/mipmap-{namn}/ic_launcher.png', 'android', 0.86)
        rita(round(48 * dp), f'{res}/mipmap-{namn}/ic_launcher_round.png', 'cirkel', 0.78)
        rita(round(108 * dp), f'{res}/mipmap-{namn}/ic_launcher_foreground.png', 'ingen', 0.58)
        rita(round(108 * dp), f'{res}/mipmap-{namn}/ic_launcher_background.png', 'kvadrat', 0)

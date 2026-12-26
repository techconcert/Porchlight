#!/usr/bin/env python3
"""Contact sheets of a folder of pictures. Usage: python3 e2e/contact-sheet.py <dir>
Reads <dir>/*.png, writes 3x4 sheets (460 px thumbnails, filename caption under each) to <dir>/sheets/."""
import sys, glob, os
from PIL import Image, ImageDraw, ImageFont

COLS, ROWS, TW, CAP, PAD = 3, 4, 460, 22, 6
root = sys.argv[1]
out = os.path.join(root, 'sheets')
os.makedirs(out, exist_ok=True)
for old in glob.glob(os.path.join(out, 'sheet-*.png')):
    os.remove(old)
files = sorted(glob.glob(os.path.join(root, '*.png')))
try:
    font = ImageFont.truetype('/System/Library/Fonts/Menlo.ttc', 12)
except Exception:
    font = ImageFont.load_default()
per = COLS * ROWS
for s in range(0, len(files), per):
    chunk = files[s:s + per]
    th = int(TW * 880 / 1400)
    sheet = Image.new('RGB', (COLS * (TW + PAD) + PAD, ROWS * (th + CAP + PAD) + PAD), (30, 30, 30))
    d = ImageDraw.Draw(sheet)
    for i, p in enumerate(chunk):
        im = Image.open(p).convert('RGB')
        im.thumbnail((TW, th), Image.LANCZOS)  # (keeps the shape: a phone's picture stays upright)
        x, y = PAD + (i % COLS) * (TW + PAD), PAD + (i // COLS) * (th + CAP + PAD)
        sheet.paste(im, (x, y))
        d.text((x + 2, y + th + 4), os.path.basename(p)[:-4], fill=(235, 235, 235), font=font)
    sheet.save(os.path.join(out, 'sheet-%02d.png' % (s // per + 1)))
print(len(files), 'images,', (len(files) + per - 1) // per, 'sheets ->', out)

#!/usr/bin/env python3
"""Contact sheet for one catalogue case. Usage: python3 -I e2e/r14-sheet.py <dir/> <case>
Reads <dir>/<case>-*.png (not the sheet), writes <dir>/_sheet-<case>.jpg: 4 columns of 480x270 thumbnails, file name under each."""
import sys, glob, os
from PIL import Image, ImageDraw, ImageFont

d, case = sys.argv[1], sys.argv[2]
files = [f for f in sorted(glob.glob(os.path.join(d, case + '-*.png')))]
# order: near, mid, far, plan, night
rank = lambda f: (('night' in f) * 10 + ('near' in f) * 0 + ('mid' in f) * 1 + ('far' in f) * 2 + ('plan' in f) * 3, f)
files.sort(key=rank)
COLS, TW, TH, CAP, PAD = 4, 480, 270, 18, 4
rows = (len(files) + COLS - 1) // COLS
sheet = Image.new('RGB', (COLS * (TW + PAD) + PAD, rows * (TH + CAP + PAD) + PAD), (30, 30, 30))
dr = ImageDraw.Draw(sheet)
font = ImageFont.load_default()
for i, p in enumerate(files):
    im = Image.open(p).convert('RGB').resize((TW, TH), Image.LANCZOS)
    x, y = PAD + (i % COLS) * (TW + PAD), PAD + (i // COLS) * (TH + CAP + PAD)
    sheet.paste(im, (x, y))
    dr.text((x + 2, y + TH + 3), os.path.basename(p)[:-4], fill=(235, 235, 235), font=font)
sheet.save(os.path.join(d, '_sheet-%s.jpg' % case), quality=88)

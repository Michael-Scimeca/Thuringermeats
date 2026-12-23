"""Cuts the pictures the video needs out of the site's own photos and charts.
Run from video/:  python3 tools/make_assets.py   (needs pillow, numpy, opencv-python-headless)"""
import cv2, numpy as np
from PIL import Image

SITE = "../public"

# Smoked sausage: lift the two links off the white paper by colour saturation.
im = cv2.imread(f"{SITE}/photos/smoked.jpg")
sat = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)[..., 1]
m = (sat > 95).astype(np.uint8) * 255
m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((25, 25), np.uint8))
n, lab, st, _ = cv2.connectedComponentsWithStats(m)
keep = [i for i in range(1, n) if st[i, 4] > 40000]
m = np.isin(lab, keep).astype(np.uint8) * 255
cnt, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
m = cv2.drawContours(np.zeros_like(m), cnt, -1, 255, -1)
m = cv2.erode(m, np.ones((5, 5), np.uint8))
m = cv2.GaussianBlur(m, (7, 7), 0)
x, y, w, h = cv2.boundingRect(m)
cv2.imwrite("public/smoked.png", np.dstack([im, m])[y:y + h, x:x + w])

# Beef chart: remove the labels and pointer lines the video replaces, keep the engraving.
ch = cv2.imread(f"{SITE}/identity/board-07-cut-chart-beef.jpg")
mask = np.zeros(ch.shape[:2], np.uint8)
for a, b, c, d in [(431, 418, 495, 446), (419, 503, 495, 530), (517, 503, 575, 530), (533, 408, 567, 434),
                   (602, 408, 647, 434), (663, 402, 735, 430), (749, 430, 814, 456), (603, 503, 664, 530)]:
    mask[b:d, a:c] = 255
for p, q in [((283, 263), (464, 397)), ((497, 306), (544, 394)), ((665, 306), (623, 394)), ((890, 272), (699, 392)),
             ((278, 608), (412, 525)), ((670, 520), (870, 613))]:
    cv2.line(mask, p, q, 255, 6)
    for e in (p, q):
        cv2.circle(mask, e, 6, 255, -1)
ch = cv2.inpaint(ch, mask, 4, cv2.INPAINT_TELEA)

def ink(crop, out, scale=3):
    """Line art on transparent: darkness becomes alpha, tinted midnight."""
    g = cv2.cvtColor(crop, cv2.COLOR_BGR2GRAY)
    g = cv2.resize(g, None, fx=scale, fy=scale, interpolation=cv2.INTER_CUBIC).astype(np.float32)
    g = g + 0.8 * (g - cv2.GaussianBlur(g, (0, 0), 3))
    a = np.clip((222 - g) / 150, 0, 1)
    rgb = np.zeros((*a.shape, 4), np.uint8)
    rgb[..., :3] = (0x2A, 0x16, 0x14)  # BGR of #14162A
    rgb[..., 3] = (a * 255).astype(np.uint8)
    cv2.imwrite(out, rgb)

PAPER = [int(v) for v in np.median(ch[330:400, 860:900].reshape(-1, 3), 0)]
cv2.rectangle(ch, (225, 575), (300, 722), PAPER, -1)   # neighbouring brisket drawing
cv2.rectangle(ch, (848, 600), (890, 680), PAPER, -1)   # neighbouring skirt steak drawing
ink(ch[318:722, 225:885], "public/steer.png")
bg = cv2.imread(f"{SITE}/identity/board-16-guide-burgers-dinners.jpg")
ink(bg[212:385, 95:335], "public/patty.png", 4)

# Cleaver, turned so the cutting edge is level.
c = Image.open(f"{SITE}/transitions/solingen-cleaver.png").rotate(-37.3, expand=True, resample=Image.BICUBIC)
c = c.crop(c.getchannel("A").point(lambda v: 255 if v > 40 else 0).getbbox())
c.resize((1500, round(c.height * 1500 / c.width)), Image.LANCZOS).save("public/cleaver.png")

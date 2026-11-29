#!/usr/bin/env python3
"""Gera as roupas de inverno em pixel-art: corpo_casaco.png (camiseta -> casaco) e gorro.png (com pompom)."""
import cv2, numpy as np

body = cv2.imread('boneco_corpo.png', cv2.IMREAD_UNCHANGED)
h, w = body.shape[:2]
rgb = body[..., :3].astype(np.float32)          # BGR
a = body[..., 3]
COAT = np.array([46, 87, 228], np.float32)      # BGR do laranja-avermelhado
OUT = np.array([8, 10, 20], np.float32)         # contorno quase preto
lum = rgb.mean(axis=2)
yy, xx = np.mgrid[0:h, 0:w]
skin = (rgb[..., 2] - rgb[..., 0] > 55) & (rgb[..., 2] > 150)
shirt = (a > 0) & (yy >= 318) & (yy <= 800) & (~skin) & (lum < 90)
out = rgb.copy()
shade = np.clip(0.74 + (lum - 14) * 0.011, 0.6, 1.25)
out[shirt] = COAT[None, :] * shade[shirt][:, None]
dist = cv2.distanceTransform((a > 0).astype(np.uint8), cv2.DIST_L2, 3)
edge_px = shirt & (lum < 16) & (dist <= 10)
inner_dark = shirt & (lum < 16) & (dist > 10)
out[inner_dark] = COAT[None, :] * 0.58
out[edge_px] = OUT

def poly_mask(pts):
    m = np.zeros((h, w), np.uint8); cv2.fillPoly(m, [np.array(pts, np.int32)], 255); return m > 0

# gomos de casaco acolchoado (faixas curvas escuras com brilho em cima)
for y0 in (440, 560, 680):
    for x in range(100, 388):
        yc = int(y0 + 7 * np.sin((x - 100) / 288 * np.pi))
        out[yc:yc + 7, x] = np.where(shirt[yc:yc + 7, x][:, None], out[yc:yc + 7, x] * 0.55, out[yc:yc + 7, x])
        out[yc - 5:yc, x] = np.where(shirt[yc - 5:yc, x][:, None], np.clip(out[yc - 5:yc, x] * 1.18, 0, 255), out[yc - 5:yc, x])
# barra elastica na cintura
out[770:792, 100:388] = np.where(shirt[770:792, 100:388][..., None], out[770:792, 100:388] * 0.78, out[770:792, 100:388])
# ziper central
zx = 243
out[340:792, zx - 2:zx + 2] = np.where(shirt[340:792, zx - 2:zx + 2][..., None], np.array([232, 230, 226], np.float32), out[340:792, zx - 2:zx + 2])
for y in range(346, 790, 14):
    out[y:y + 5, zx - 2:zx + 2] = np.where(shirt[y:y + 5, zx - 2:zx + 2][..., None], np.array([120, 120, 125], np.float32), out[y:y + 5, zx - 2:zx + 2])
out[352:376, zx - 7:zx + 7] = np.array([60, 60, 66], np.float32)           # puxador
# gola alta ao redor do pescoco
collar = np.zeros((h, w), np.uint8)
cv2.ellipse(collar, (215, 326), (118, 44), 0, 0, 360, 255, -1)
hole = np.zeros((h, w), np.uint8); cv2.ellipse(hole, (215, 306), (66, 31), 0, 0, 360, 255, -1)
ring = (collar > 0) & (hole == 0) & (yy >= 296)
edge = cv2.dilate(ring.astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
newa = a.copy()
sel_edge = edge & (~ring) & (yy >= 296) & (hole == 0)
out[sel_edge & (a > 0)] = OUT
out[ring] = COAT[None, :] * 0.86
cv2.ellipse(out, (215, 322), (92, 36), 0, 10, 170, (COAT * 0.60).tolist(), 4)     # costuras curvas da gola
cv2.ellipse(out, (215, 318), (78, 30), 0, 20, 160, (np.clip(COAT * 1.2, 0, 255)).tolist(), 3)
newa[ring | (sel_edge & (a == 0))] = 255
res = np.dstack([np.clip(out, 0, 255).astype(np.uint8), newa])
cv2.imwrite('corpo_casaco.png', res)

# ------------------------------------------------ gorro (celula de 8 px, canto sup. esq. em (80,-45))
CELL = 8; X0, Y0 = 80, -48; WB, HB = 38, 22
g = np.zeros((HB, WB, 4), np.uint8)
def cell_mask(fn):
    m = np.zeros((HB, WB), bool)
    for by in range(HB):
        for bx in range(WB):
            m[by, bx] = fn(X0 + bx * CELL + CELL / 2, Y0 + by * CELL + CELL / 2)
    return m
dome = cell_mask(lambda x, y: ((x - 213) / 114) ** 2 + ((y - 40) / 64) ** 2 <= 1 and y <= 64)
cuff = cell_mask(lambda x, y: 98 <= x <= 330 and 58 <= y <= 100)
pom = cell_mask(lambda x, y: (x - 213) ** 2 + (y + 28) ** 2 <= 27 ** 2)
sil = dome | cuff | pom
edge = cv2.dilate(sil.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool) & ~sil
MUST = (52, 184, 245)      # mostarda (BGR)
MUSTD = (24, 140, 212)
CREAM = (215, 240, 250)
for by in range(HB):
    for bx in range(WB):
        x = X0 + bx * CELL + 4; y = Y0 + by * CELL + 4
        if edge[by, bx]: g[by, bx] = (14, 10, 12, 255); continue
        if pom[by, bx]: g[by, bx] = ((250, 250, 252, 255) if (bx + by) % 3 else (222, 226, 236, 255)); continue
        if cuff[by, bx]:
            c = MUSTD if (bx % 3 == 0) else (36, 160, 228); g[by, bx] = (*c, 255); continue
        if dome[by, bx]:
            base = np.array(MUST, np.float32) * (0.82 if x > 255 else (1.08 if x < 160 else 1.0))
            if 8 <= (y - Y0) / CELL <= 9.5 and ((y - Y0) // CELL) in (8, 9): base = np.array(CREAM, np.float32)   # listra clara
            g[by, bx] = (*np.clip(base, 0, 255).astype(np.uint8), 255)
gorro = cv2.resize(g, (WB * CELL, HB * CELL), interpolation=cv2.INTER_NEAREST)
cv2.imwrite('gorro.png', gorro)
print("casaco e gorro gerados | gorro", gorro.shape, "em", (X0, Y0))
# previa
bg = np.full((h, w, 3), (205, 205, 205), np.uint8)
def over(base, ov, x, y):
    H, W = ov.shape[:2]; y0, x0 = max(0, y), max(0, x); y1, x1 = min(base.shape[0], y + H), min(base.shape[1], x + W)
    sub = ov[y0 - y:y1 - y, x0 - x:x1 - x]; al = sub[..., 3:4] / 255.; base[y0:y1, x0:x1] = (sub[..., :3] * al + base[y0:y1, x0:x1] * (1 - al)).astype(np.uint8)
canvas = np.full((h + 80, w, 3), (205, 205, 205), np.uint8)
over(canvas, res, 0, 80); over(canvas, gorro, X0, Y0 + 80)
cv2.imwrite('prev_roupa.png', cv2.resize(canvas[0:900], None, fx=.9, fy=.9, interpolation=cv2.INTER_NEAREST))

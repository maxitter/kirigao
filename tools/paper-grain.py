# -*- coding: utf-8 -*-
"""
役割: 似顔絵の紙1枚ごとに貼る「紙の質感」の画像を作る開発用の道具（色紙の細かい繊維。白と濃い茶の粒を、うすい不透明度で持つ PNG）。
  並べて使うので、くり返しが目に付く大きなむらは入れない。
使い方: python3 tools/paper-grain.py assets/paper-grain.png [一辺の画素（既定 512）] [強さ（既定 1.0）]
  並べても継ぎ目が出ない。
  同じ引数なら毎回同じ画像になる（乱数の種を固定）。
"""
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

out = sys.argv[1]
N = int(sys.argv[2]) if len(sys.argv) > 2 else 512
power = float(sys.argv[3]) if len(sys.argv) > 3 else 1.0
rng = np.random.default_rng(11)


def blur(a, radius):
    """3×3 に並べてからぼかし、まん中を切り出す（並べても継ぎ目が出ない）"""
    lo, hi = a.min(), a.max()
    im = Image.fromarray(np.tile(((a - lo) / (hi - lo) * 255).astype('uint8'), (3, 3)))
    b = np.asarray(im.filter(ImageFilter.GaussianBlur(radius))).astype(float)[N : 2 * N, N : 2 * N] / 255
    return (b - b.mean()) / (b.std() + 1e-9)


def fibers(count, lo, hi, width):
    """短い繊維。明るい線と暗い線を半々に引く"""
    im = Image.new('L', (N, N), 128)
    d = ImageDraw.Draw(im)
    for _ in range(count):
        x, y = rng.uniform(0, N, 2)
        ang = rng.uniform(0, np.pi)
        ln = rng.uniform(lo, hi)
        bend = rng.uniform(-0.5, 0.5)
        pts = []
        for t in np.linspace(0, 1, 6):
            a = ang + bend * (t - 0.5)
            pts.append((x + np.cos(a) * ln * (t - 0.5), y + np.sin(a) * ln * (t - 0.5)))
        tone = int(rng.choice([40, 216]))
        # はしをまたぐ繊維は、反対側にも描く（継ぎ目を出さない）
        for ox in (-N, 0, N):
            for oy in (-N, 0, N):
                d.line([(px + ox, py + oy) for px, py in pts], fill=tone, width=width)
    return blur(np.asarray(im).astype(float), 0.6)


fine = blur(rng.normal(0, 1, (N, N)), 0.7)
mid = blur(rng.normal(0, 1, (N, N)), 2.2)
mottle = blur(rng.normal(0, 1, (N, N)), 18)
v = 0.62 * fine + 0.16 * mid + 0.05 * mottle + 0.62 * fibers(N * 7, 5, 16, 1)
v = v / v.std()

alpha = np.clip(np.abs(v) * 0.046 * power, 0, 0.26)
rgba = np.zeros((N, N, 4), dtype=np.uint8)
light = v > 0
rgba[..., 0] = np.where(light, 255, 42)
rgba[..., 1] = np.where(light, 250, 26)
rgba[..., 2] = np.where(light, 240, 16)
rgba[..., 3] = (alpha * 255).astype(np.uint8)
# 色は2つだけなので、濃さの段を減らして軽くする（見た目は同じ）
Image.fromarray(rgba, 'RGBA').quantize(48, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(out, optimize=True)
print(out, N, 'mean alpha', round(float(alpha.mean()), 4))

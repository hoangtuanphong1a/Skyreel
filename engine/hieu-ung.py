"""Thêm tiếng động (gió lướt khi máy quay bay, tiếng bật khi chữ hiện) vào tieng.wav, theo mục "sfx" trong spec.json.

Chạy sau am-thanh.py: python hieu-ung.py <thư mục mẫu>. Âm thanh tự tổng hợp, không dùng file của ai.
sfx: [{"t": "len-0.9", "kind": "gio"|"bat"|"tram"|"rung"|"nuoc"|"bot"|"may"|"chuong", "dur": 1.4, "vol": 0.3}]
"""
import json, re, sys
from pathlib import Path
import numpy as np, soundfile as sf

d = Path(sys.argv[1]); spec = json.loads((d / "spec.json").read_text("utf8")); y, SR = sf.read(d / "tieng.wav", dtype="float32", always_2d=True)
rng = np.random.default_rng(4)


def sec(v):
    if not isinstance(v, str): return v
    a, b, c = re.match(r"([a-z]+)(?:\.(\d+))?([+-][\d.]+)?$", v).groups(); s = next(x for x in spec["sections"] if x["id"] == a)
    return (s["lines"][int(b) - 1]["from"] if b else s["start"]) + float(c or 0)


def make(kind, dur):
    n = int(dur * SR); t = np.arange(n) / SR
    if kind == "gio":  # tiếng ồn lọc dải, tần số lên rồi xuống
        f = np.fft.rfft(rng.standard_normal(n)); out = np.zeros(n); fr = np.fft.rfftfreq(n, 1 / SR); x = t / dur
        for c, p in ((350, .25), (800, .45), (1700, .55), (3200, .6)):
            out += np.fft.irfft(f * np.exp(-((np.log(np.maximum(fr, 1) / c)) / .35) ** 2), n) * np.exp(-((x - p) / .2) ** 2) * (600 / c) ** .3
        return out / np.abs(out).max() * np.sin(np.pi * x) ** .7
    if kind == "bat":
        return np.sin(2 * np.pi * (520 * t + 260 * t * t)) * np.exp(-t * 26) * np.minimum(1, t * 900)
    edge = np.clip(np.minimum(t, dur - t) / min(.25, dur / 3), 0, 1)
    if kind == "rung":  # máy bàn chải sóng âm rung đều
        return sum(np.sin(2 * np.pi * 265 * k * t + k) / k ** 1.3 for k in (1, 2, 3, 4)) * .4 * (1 + .12 * np.sin(2 * np.pi * 21 * t)) * edge
    if kind == "nuoc":  # vòi nước
        f = np.fft.rfft(rng.standard_normal(n)); fr = np.maximum(np.fft.rfftfreq(n, 1 / SR), 1); o = np.fft.irfft(f * np.exp(-((np.log(fr / 1500)) / 1.0) ** 2), n)
        g = np.interp(t, np.arange(0, dur + .05, .05), .75 + .25 * rng.random(len(np.arange(0, dur + .05, .05)))); return o / np.abs(o).max() * g * edge
    if kind == "bot":  # bọt lách tách
        o = np.zeros(n)
        for _ in range(int(dur * 16)):
            i = int(rng.random() * max(1, n - SR // 12)); q = np.arange(SR // 14) / SR; f0 = rng.uniform(700, 1900); o[i:i + len(q)] += (np.sin(2 * np.pi * (f0 * q + f0 * 5 * q * q)) * np.exp(-q * 85) * rng.uniform(.3, 1))[:n - i]
        return o / np.abs(o).max() * edge
    if kind == "may":  # máy xúc nổ trầm ở xa, có tiếng đất đá
        f = np.fft.rfft(rng.standard_normal(n)); fr = np.maximum(np.fft.rfftfreq(n, 1 / SR), 1); o = np.fft.irfft(f * np.exp(-((np.log(fr / 170)) / .8) ** 2), n); o /= np.abs(o).max(); p = 27 * t + .4 * np.sin(2 * np.pi * .7 * t)
        return (o * (.55 + .45 * np.maximum(0, np.sin(2 * np.pi * p))) + .35 * np.sin(2 * np.pi * 2 * p) + .2 * np.sin(2 * np.pi * 3 * p)) * .7 * edge
    if kind == "chuong":  # tiếng ting trong, ấm
        return sum(np.sin(2 * np.pi * f * t) * np.exp(-t * d) * a for f, d, a in ((1318.5, 5, .5), (1975.5, 6, .3), (2637, 9, .15))) * np.minimum(1, t * 600)
    return np.sin(2 * np.pi * (46 * t + 5 * (1 - np.exp(-t * 9)))) * np.exp(-t * 3.2) * np.minimum(1, t * 200)


for e in spec.get("sfx", []):
    w = make(e["kind"], e.get("dur", {"gio": 1.4, "bat": .25, "tram": 1.2, "rung": 2, "nuoc": 2, "bot": 1, "may": 2.5, "chuong": 1.2}[e["kind"]])).astype("float32") * e.get("vol", .2); i = max(0, int(sec(e["t"]) * SR)); m = min(len(w), len(y) - i)
    if m > 0: y[i:i + m] += w[:m, None]
pk = np.abs(y).max()
if pk > .89: y = np.tanh(y / .89 * .95) * .89
sf.write(d / "tieng.wav", y, SR); print("đã thêm", len(spec.get("sfx", [])), "tiếng động")

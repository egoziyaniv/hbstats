import numpy as np, soundfile as sf
import sys
y, sr = sf.read(sys.argv[1] if len(sys.argv) > 1 else "seedA.wav"); y = y if y.ndim == 1 else y.mean(1)
t0 = 0.75; bar = 60 / 125 * 4
def seg(b0, b1): return y[int(round((t0 + b0 * bar) * sr)):int(round((t0 + b1 * bar) * sr))]
parts = [seg(0, 6), seg(0, 14), seg(0, 6)]
xf = int(0.04 * sr); out = parts[0].copy()
for p in parts[1:]:
    fo = np.cos(np.linspace(0, np.pi / 2, xf)); fi = np.sin(np.linspace(0, np.pi / 2, xf))
    out = np.concatenate([out[:-xf], out[-xf:] * fo + p[:xf] * fi, p[xf:]])
n = int(45.2 * sr); out = out[:n]
fade = int(2.0 * sr); out[-fade:] *= np.linspace(1, 0, fade)
out *= 0.89 / np.abs(out).max()
sf.write(sys.argv[2] if len(sys.argv) > 2 else "bgm.wav", np.stack([out, out], 1), sr)
print(len(out) / sr, "s")

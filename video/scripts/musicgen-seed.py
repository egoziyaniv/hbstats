import math, sys
import numpy as np, soundfile as sf, torch
from transformers import MusicgenForConditionalGeneration, AutoProcessor
prompt = sys.argv[1]; out = sys.argv[2]; seed_s = 29.5
torch.manual_seed(int(sys.argv[3]) if len(sys.argv) > 3 else 7)
dev = "mps" if torch.backends.mps.is_available() else "cpu"
proc = AutoProcessor.from_pretrained("facebook/musicgen-small")
model = MusicgenForConditionalGeneration.from_pretrained("facebook/musicgen-small").to(dev).eval()
sr = int(model.config.audio_encoder.sampling_rate)
inp = proc(text=[prompt], padding=True, return_tensors="pt").to(dev)
with torch.no_grad():
    a = model.generate(**inp, max_new_tokens=int(seed_s * 50), do_sample=True, guidance_scale=3.5)
seed = a[0, 0].float().cpu().numpy()
seed = seed * (0.89 / max(1e-6, np.abs(seed).max()))
sf.write(out, seed, sr)
print("wrote", out, seed.shape[0] / sr, "s on", dev, flush=True)

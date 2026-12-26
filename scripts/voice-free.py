"""Draft voice-over with Kokoro (free, offline). Usage: voice.py episode.json
Writes voice.wav, script.txt (paste this into ElevenLabs) and bounds.json (true line starts, used by align.py)."""
import sys, json, os, re, numpy as np, soundfile as sf
ep = json.load(open(sys.argv[1])); M = os.environ.get("BLOCKY_MODELS", os.path.expanduser("~/.blocky-models"))
clean = lambda s: s.replace("*", "")
open("script.txt", "w").write("\n".join(clean(l["text"]) for l in ep["lines"]) + "\n")
if "--script-only" in sys.argv: sys.exit()
from kokoro_onnx import Kokoro
k = Kokoro(f"{M}/kokoro-v1.0.onnx", f"{M}/voices-v1.0.bin")
out = [np.zeros(3600)]; bounds = []; n = 3600; sr = 24000
for l in ep["lines"]:
    v, sp = ep["voices"].get(l.get("who", "N"), ep["voices"]["N"])
    lang = "en-gb" if v[0] == "b" else "en-us"
    if "+" in v: v = sum(float(x.split("*")[0])*k.get_voice_style(x.split("*")[1]) for x in v.split("+"))      # blend: "0.55*am_puck+0.45*am_liam"
    a, sr = k.create(clean(l["text"]), voice=v, speed=sp*l.get("speed", 1), lang=lang)
    nz = np.where(np.abs(a) > .01)[0]; a = a[max(0, nz[0]-500):nz[-1]+1000]; a = a/np.abs(a).max()*.85
    gap = np.zeros(int(sr*(ep.get("gap", .2) + l.get("pause", 0)*ep.get("pause_scale", 1))))
    bounds.append([n/sr, (n+len(a))/sr]); out += [a, gap]; n += len(a)+len(gap)
sf.write("dry.wav", np.concatenate(out), sr)
import subprocess                                     # close, crisp social-media narration
subprocess.run(["ffmpeg","-v","error","-y","-i","dry.wav","-af","highpass=f=85,equalizer=f=220:t=q:w=1:g=-2,equalizer=f=3200:t=q:w=1:g=3,highshelf=f=8000:g=2,acompressor=threshold=-20dB:ratio=3.5:attack=4:release=80:makeup=5,alimiter=limit=.92","-ar",str(sr),"voice.wav"], check=True)
json.dump(bounds, open("bounds.json", "w"))
print("voice.wav", round(n/sr, 1), "s,", len(ep["lines"]), "lines")

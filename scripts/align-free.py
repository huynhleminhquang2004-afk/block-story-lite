"""Time every word. Usage: align.py episode.json voice.(wav|mp3)
Hears the audio, matches it to the known script, writes timing.json and voice24.wav."""
import sys, json, os, re, subprocess, difflib, numpy as np, soundfile as sf, sherpa_onnx
ep = json.load(open(sys.argv[1])); src = sys.argv[2]
D = os.environ.get("BLOCKY_MODELS", os.path.expanduser("~/.blocky-models")) + "/sherpa-onnx-zipformer-small-en-2023-06-26"
subprocess.run(["ffmpeg","-v","error","-y","-i",src,"-ac","1","-ar","24000","voice24.wav"], check=True)
subprocess.run(["ffmpeg","-v","error","-y","-i",src,"-ac","1","-ar","16000","voice16.wav"], check=True)
a, sr = sf.read("voice16.wav", dtype="float32"); dur = len(a)/sr
rec = sherpa_onnx.OfflineRecognizer.from_transducer(encoder=f"{D}/encoder-epoch-99-avg-1.onnx", decoder=f"{D}/decoder-epoch-99-avg-1.onnx",
      joiner=f"{D}/joiner-epoch-99-avg-1.onnx", tokens=f"{D}/tokens.txt", num_threads=2)
hop = 160; rms = np.sqrt(np.convolve(a**2, np.ones(800)/800, "same"))[::hop]
heard = []; p = 0.0
while p < dur - .2:                                   # ~15 s chunks, cut at the quietest point
    q = min(dur, p+15)
    if q < dur: i0, i1 = int((q-5)*100), int(q*100); q = (i0 + int(np.argmin(rms[i0:i1])))/100
    st = rec.create_stream(); st.accept_waveform(sr, np.concatenate([a[int(p*sr):int(q*sr)], np.zeros(sr//2, "float32")])); rec.decode_stream(st)
    for tok, t in zip(st.result.tokens, st.result.timestamps):
        if tok.startswith((" ", "\u2581")) or not heard: heard.append(["", p+t])
        heard[-1][0] += re.sub(r"[^A-Z]", "", tok.upper())
    p = q
heard = [h for h in heard if h[0]]
words = []                                            # known script words
for li, l in enumerate(ep["lines"]):
    for w in l["text"].split(): words.append(dict(li=li, w=w, key=re.sub(r"[^A-Z]", "", w.upper()), t=None))
sm = difflib.SequenceMatcher(None, [w["key"] for w in words], [h[0] for h in heard], autojunk=False)
for i, j, n in sm.get_matching_blocks():
    for x in range(n): words[i+x]["t"] = heard[j+x][1] + .14      # this recogniser stamps words a little early
for x, y in zip(words, words[1:]):                    # a word far before the rest of its phrase was matched to the wrong place
    if x["li"] == y["li"] and x["t"] is not None and y["t"] is not None and y["t"]-x["t"] > 1.1 and x["w"][-1] not in ".,?!*": x["t"] = None
hit = sum(w["t"] is not None for w in words)/len(words)
bounds = json.load(open("bounds.json")) if os.path.basename(src) == "voice.wav" and os.path.exists("bounds.json") else None
if bounds:                                            # draft voice: line edges are exact
    for li, (b0, b1) in enumerate(bounds):
        ws = [w for w in words if w["li"] == li]
        for w in ws:
            if w["t"] is not None and not b0-.1 <= w["t"] <= b1: w["t"] = None
        ws[0]["t"] = b0+.02
if not bounds:                                        # outside voice: a line whose first word was not heard starts after a pause
    quiet = rms < max(.004, .06*np.percentile(rms, 95)); firsts = [next(i for i, w in enumerate(words) if w["li"] == li) for li in range(len(ep["lines"]))]
    heard_i = {i for i, w in enumerate(words) if w["t"] is not None}
    for f in firsts:
        if f in heard_i: continue
        p_ = max((i for i in heard_i if i < f), default=-1); n_ = min((i for i in heard_i if i > f), default=len(words))
        t0 = words[p_]["t"] if p_ >= 0 else 0.0; t1 = words[n_]["t"] if n_ < len(words) else dur
        cand = [k for k in firsts if p_ < k <= n_]; runs = []; run = 0
        for i in range(int(t0*100), min(len(quiet), int(t1*100)+15)):
            if quiet[i]: run += 1
            else:
                if run >= 6: runs.append((run, i))
                run = 0
        runs = sorted(sorted(runs, reverse=True)[:len(cand)], key=lambda r: r[1])
        if len(runs) == len(cand): words[f]["t"] = runs[cand.index(f)][1]/100
anchors = [(-1, 0.0)] + [(i, w["t"]) for i, w in enumerate(words) if w["t"] is not None] + [(len(words), dur)]
for (i0, t0), (i1, t1) in zip(anchors, anchors[1:]):  # spread unheard words by length
    ln = [len(words[k]["key"])+2 for k in range(max(i0, 0), i1)]; tot = sum(ln) or 1; c = 0
    for k in range(max(i0, 0), i1):
        if words[k]["t"] is None: words[k]["t"] = t0+(t1-t0)*c/tot
        c += ln[k-max(i0, 0)]
for x, y in zip(words, words[1:]): y['t'] = max(y['t'], x['t']+.04)      # keep strict order
b, sr2 = sf.read("voice24.wav"); h = sr2//30; pk = np.abs(b).max() or 1
env = [round(float(np.sqrt(np.mean((b[i:i+h]/pk)**2))), 3) for i in range(0, len(b), h)]
starts = [min(w["t"] for w in words if w["li"] == li) for li in range(len(ep["lines"]))]
end = dur + ep.get("tail", 1.0); L = []
for li, l in enumerate(ep["lines"]):
    ws = [w for w in words if w["li"] == li]; nx = starts[li+1] if li+1 < len(starts) else end
    L.append(dict(who=l.get("who", "N"), t=round(starts[li], 3), end=round(nx, 3), words=[[w["w"], round(w["t"], 3)] for w in ws]))
json.dump(dict(total=end, env=env, lines=L), open("timing.json", "w"))
bad = [li+1 for li, l in enumerate(L) if l["end"]-l["t"] < .3 or any(b[1] < a[1] for a, b in zip(l["words"], l["words"][1:]))]
print(f"{len(words)} words, {hit:.0%} heard directly, {end:.1f} s", "| CHECK LINES " + str(bad) if bad else "| order ok")
if hit < .7: print("WARNING: the audio does not match the script well. Was the script changed when it was recorded?")

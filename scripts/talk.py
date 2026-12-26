"""talk.py: from words to a timed voice, free and offline. Run it in the short's folder.
  ./py talk.py                 reads episode.json with the free voice (Kokoro)
  ./py talk.py my-voice.wav    uses your own recording of the same words instead (any audio file)
Writes remotion/src/timeline.json (the second every word is said: cue() reads it) and out/mix.wav (-14 LUFS, for finish.sh).
music: put a file you have the rights to in music/ and add --music music/song.mp3 (it plays quietly under the voice)."""
import argparse, json, os, re, subprocess, sys
ap = argparse.ArgumentParser(); ap.add_argument('take', nargs='?'); ap.add_argument('--music'); A = ap.parse_args()
H = os.path.dirname(os.path.abspath(__file__)); os.makedirs('work', exist_ok=True); os.makedirs('out', exist_ok=True)
def run(*a): subprocess.run(a, check=True, cwd='work')
ep = os.path.abspath('episode.json')
if A.take:
    src = os.path.abspath(A.take)
    if os.path.exists('work/bounds.json'): os.remove('work/bounds.json')      # those belong to the free voice
else:
    run(sys.executable, f'{H}/voice-free.py', ep); src = 'voice.wav'
run(sys.executable, f'{H}/align-free.py', ep, src)
T = json.load(open('work/timing.json')); parts = []
for n, l in enumerate(T['lines']):
    t = [w[1] for w in l['words']] + [l['end']]
    parts.append(dict(n=n + 1, start=round(l['t'], 3), dur=round(l['end'] - l['t'], 3),
        words=[dict(w=re.sub(r"[^a-z0-9']", '', w[0].lower()), t=w[0].strip('"*'), s=round(t[i], 3), e=round(t[i + 1], 3)) for i, w in enumerate(l['words'])]))
json.dump(dict(fps=30, end=round(T['total'], 3), estimated=False, parts=parts), open('remotion/src/timeline.json', 'w'))
end, loud = T['total'], 'loudnorm=I=-14:TP=-1.5:LRA=9'
f = ['-i', 'work/voice24.wav'] + (['-stream_loop', '-1', '-i', A.music] if A.music else [])
g = (f'[1:a]volume=0.10,atrim=0:{end},afade=t=out:st={end - 1.2}:d=1.2[m];[0:a]apad=whole_dur={end}[v];[v][m]amix=2:normalize=0,{loud}[o]' if A.music else f'[0:a]apad=whole_dur={end},{loud}[o]')
subprocess.run(['ffmpeg', '-v', 'error', '-y', *f, '-filter_complex', g, '-map', '[o]', '-t', str(end), '-ar', '48000', '-ac', '2', 'out/mix.wav'], check=True)
print(f'{end:.1f} s, {sum(len(p["words"]) for p in parts)} words timed')

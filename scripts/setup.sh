#!/bin/bash
# block-story-lite setup.
#   setup.sh check             what is installed and what is missing (changes nothing)
#   setup.sh install           installs what is missing: Node, ffmpeg, Python packages, Remotion + three.js, its browser and the CC0 sky and texture kit
#   setup.sh free              no paid account and no Poly Haven download: free offline voice and word timing, skies and surfaces drawn by code
#   setup.sh new 001-my-story five-more-minutes   a new short that starts as the free example (use this with setup.sh free)
#   setup.sh new 001-my-story  a new short in the workspace, ready to work in (it starts as the demo, Pinky Promise)
#   setup.sh demo              the demo as a project, rendered as a contact sheet of stills (proves the install works)
#   setup.sh doctor            check, then a one-frame 3D test render (finds a broken GPU setting or a stale cache)
# Shared installs live in ~/.blockstory-lite (Python venv and the Remotion kit, installed once for every short).
# Shorts live in $BLOCKSTORY_LITE_HOME (default ~/block-story-lite-videos), one folder each.
set -e
SKILL="$(cd "$(dirname "$0")/.." && pwd)"
HOME_DIR="${BLOCKSTORY_LITE_HOME:-$HOME/block-story-lite-videos}"
SHARED="${BLOCKSTORY_LITE_SHARED:-$HOME/.blockstory-lite}"
VENV="$SHARED/venv"; KIT="$SHARED/kit"
ok() { printf "  \033[32mOK\033[0m       %s\n" "$1"; }
no() { printf "  \033[31mMISSING\033[0m  %s\n" "$1"; MISSING=1; }
have() { command -v "$1" >/dev/null 2>&1; }
OS="$(uname -s)"

pybin() {
  for p in python3.12 python3.11 python3.10 python3.13 python3; do
    if have $p && $p -c 'import sys; exit(0 if (3,9) <= sys.version_info[:2] <= (3,13) else 1)' 2>/dev/null; then echo $p; return; fi
  done
}

check() {
  MISSING=0
  echo "block-story-lite check ($OS)"
  if have node && [ "$(node -p 'process.versions.node.split(".")[0]')" -ge 20 ]; then ok "node $(node -v)"; else no "node 20 or newer"; fi
  have npm && ok "npm $(npm -v)" || no "npm"
  have ffmpeg && ok "ffmpeg" || no "ffmpeg"
  have ffprobe && ok "ffprobe" || no "ffprobe (comes with ffmpeg)"
  PY=$(pybin); [ -n "$PY" ] && ok "python $($PY -V 2>&1 | cut -d' ' -f2)" || no "python 3.9 to 3.13"
  if [ -x "$VENV/bin/python" ] && "$VENV/bin/python" -c "import numpy, faster_whisper" 2>/dev/null; then ok "python packages (numpy, faster-whisper)"; else no "python packages in $VENV"; fi
  [ -d "$KIT/node_modules/remotion" ] && ok "remotion $(node -p "require('$KIT/node_modules/remotion/package.json').version")" || no "remotion in $KIT"
  [ -d "$KIT/node_modules/three" ] && ok "three.js $(node -p "require('$KIT/node_modules/three/package.json').version")" || no "three.js in $KIT"
  ls -d "$KIT"/node_modules/.remotion/chrome-headless-shell >/dev/null 2>&1 && ok "render browser" || no "render browser (remotion browser ensure)"
  [ -f "$SHARED/assets/hdri/kloofendal_48d_partly_cloudy_puresky.hdr" ] && [ -f "$SHARED/assets/tex/leafy_grass/diff.jpg" ] && ok "skies and surfaces (Poly Haven, CC0)" || no "skies and surfaces in $SHARED/assets (fetch.py kit)"
  echo "  workspace: $HOME_DIR"
  [ "$MISSING" = 0 ] && echo "Everything is ready." || echo "Run: setup.sh install"
}

install() {
  mkdir -p "$SHARED"
  if [ "$OS" = Darwin ]; then
    if ! have brew; then
      echo "Homebrew is needed to install Node, ffmpeg and Python on a Mac. It asks for your Mac password, so run it yourself:"
      echo '  /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"'
      echo "then run setup.sh install again."; exit 1
    fi
    have node && [ "$(node -p 'process.versions.node.split(".")[0]')" -ge 20 ] || brew install node
    have ffmpeg || brew install ffmpeg
    [ -n "$(pybin)" ] || brew install python@3.12
  else
    NEED=""
    have node && [ "$(node -p 'process.versions.node.split(".")[0]')" -ge 20 ] || NEED="$NEED nodejs npm"
    have ffmpeg || NEED="$NEED ffmpeg"
    [ -n "$(pybin)" ] || NEED="$NEED python3 python3-venv"
    if [ -n "$NEED" ]; then
      echo "Install these with your package manager (needs your password), then run setup.sh install again:"
      echo "  sudo apt-get update && sudo apt-get install -y$NEED   (Node must be 20 or newer: https://nodejs.org)"; exit 1
    fi
  fi
  PY=$(pybin)
  if ! [ -x "$VENV/bin/python" ]; then echo "creating the Python environment in $VENV"; $PY -m venv "$VENV"; fi
  "$VENV/bin/python" -m pip install -q --upgrade pip
  "$VENV/bin/python" -m pip install -q numpy faster-whisper
  mkdir -p "$KIT"; cp "$SKILL/templates/remotion/package.json" "$KIT/package.json"
  echo "installing Remotion and three.js (a few minutes the first time)"
  (cd "$KIT" && npm install --no-fund --no-audit --loglevel=error)
  (cd "$KIT" && npx --yes remotion browser ensure >/dev/null 2>&1 || true)
  echo "downloading the free skies and surfaces from Poly Haven (about 45 MB, once)"
  BLOCKSTORY_LITE_SHARED="$SHARED" "$VENV/bin/python" "$SKILL/scripts/fetch.py" kit >/dev/null
  check
}

free() {   # needs only npm, pip and GitHub: also works in a cloud workspace without a graphics chip
  have ffmpeg && have node || { echo "ffmpeg and Node 20+ are needed first (setup.sh check)"; exit 1; }
  mkdir -p "$SHARED/assets" "$KIT"
  [ -d "$KIT/node_modules/three" ] || { cp "$SKILL/templates/remotion/package.json" "$KIT/package.json"; echo "installing Remotion and three.js"; (cd "$KIT" && npm install --no-fund --no-audit --loglevel=error); }
  [ -x "$VENV/bin/python" ] || "$(pybin)" -m venv "$VENV"
  "$VENV/bin/python" -c "import numpy, cv2, soundfile, sherpa_onnx, kokoro_onnx" 2>/dev/null || { echo "installing the Python packages"; "$VENV/bin/python" -m pip install -q numpy opencv-python-headless soundfile sherpa-onnx kokoro-onnx; }
  [ -f "$SHARED/assets/hdri/lythwood_room.hdr" ] || { echo "drawing the skies and surfaces"; "$VENV/bin/python" "$SKILL/scripts/make-assets.py"; }
  M="${BLOCKY_MODELS:-$HOME/.blocky-models}"; mkdir -p "$M"; A=sherpa-onnx-zipformer-small-en-2023-06-26; G=https://github.com
  [ -d "$M/$A" ] || { echo "downloading the word timing model"; curl -fsSL -o "$M/a.tar.bz2" $G/k2-fsa/sherpa-onnx/releases/download/asr-models/$A.tar.bz2; tar xjf "$M/a.tar.bz2" -C "$M"; rm "$M/a.tar.bz2"; }
  for f in kokoro-v1.0.onnx voices-v1.0.bin; do [ -f "$M/$f" ] || { echo "downloading the free voice ($f)"; curl -fsSL -o "$M/$f.part" $G/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/$f && mv "$M/$f.part" "$M/$f"; }; done
  BR=$(command -v google-chrome || command -v chromium || command -v chromium-browser || true)
  if [ "$OS" = Linux ] && [ -n "$BR" ]; then echo "Before rendering run: export BROWSER=$BR GL=swangle"; else (cd "$KIT" && npx --yes remotion browser ensure); fi
  echo "Free setup is ready."
}

new() {
  NAME="$1"; [ -n "$NAME" ] || { echo "usage: setup.sh new 001-short-story"; exit 1; }
  D="$HOME_DIR/$NAME"; [ -e "$D" ] && { echo "$D already exists"; exit 1; }
  [ -d "$KIT/node_modules/three" ] || { echo "The kit is not installed yet: run setup.sh install"; exit 1; }
  mkdir -p "$D"/{voice/raw,voice/orig,music,sfx,out}
  cp -R "$SKILL/templates/project/." "$D/"
  cp "$SKILL"/scripts/*.py "$SKILL"/scripts/finish.sh "$SKILL"/scripts/sheet.sh "$SKILL"/scripts/pace.sh "$D/"; rm -f "$D/fetch.py"
  mkdir -p "$D/remotion"; (cd "$SKILL/templates/remotion" && tar cf - --exclude node_modules --exclude out --exclude .remotion --exclude .cache --exclude package-lock.json .) | (cd "$D/remotion" && tar xf -)
  ln -s "$KIT/node_modules" "$D/remotion/node_modules"
  mkdir -p "$D/remotion/public/voice" "$D/remotion/out"; ln -s "$SHARED/assets" "$D/remotion/public/assets"
  printf '#!/bin/sh\nexec "%s" "$@"\n' "$VENV/bin/python" > "$D/py"; chmod +x "$D/py" "$D"/*.sh
  "$VENV/bin/python" - "$D" "$NAME" "$HOME_DIR/channel.json" <<'PY'
import json, sys, os
d, name, ch = sys.argv[1:4]
p = json.load(open(f'{d}/project.json')); p['slug'] = name
if os.path.exists(ch):
    c = json.load(open(ch))
    if c.get('voice'): p['voice'].update(c['voice'])
    if c.get('wpm'): p['wpm'] = c['wpm']
json.dump(p, open(f'{d}/project.json', 'w'), indent=1)
PY
  if [ -n "$2" ]; then
    X="$SKILL/examples/$2"; [ -d "$X" ] || { echo "no example $2"; exit 1; }
    cp "$X/episode.json" "$D/"; cp "$X/shots.tsx" "$X/timeline.json" "$D/remotion/src/"; cp "$X/script.md" "$D/"
  else (cd "$D" && ./py script2tts.py >/dev/null && ./py est-timeline.py >/dev/null); fi
  echo "$D"
}

demo() {
  D=$(new "${1:-000-demo}" | tail -1)
  cd "$D/remotion" && rm -rf node_modules/.cache
  node stills.mjs Video 0.4 out/demo $(seq 0.6 2 39) && cd .. && bash sheet.sh remotion/out/demo
  echo "demo ready: $D (contact sheet in remotion/out/demo/sheet-01.jpg; a moving preview: cd remotion && NOFLASH=1 node render.mjs 0.5)"
}

doctor() {
  check || true
  T="$SHARED/doctor"; rm -rf "$T"; D=$(BLOCKSTORY_LITE_HOME="$SHARED" new doctor | tail -1)
  cd "$D/remotion"
  if node stills.mjs Test 0.5 out/doc 0 2>&1 | grep -q '^stills 1'; then echo "3D render: OK"; else
    echo "3D render failed once; clearing the bundle cache and trying again"; rm -rf node_modules/.cache
    if node stills.mjs Test 0.5 out/doc 0 2>&1 | grep -q '^stills 1'; then echo "3D render: OK after clearing the cache"
    elif GL=swangle node stills.mjs Test 0.5 out/doc 0 2>&1 | grep -q '^stills 1'; then echo "3D render works only with software GL: export GL=swangle (slower)"
    else echo "3D render failed. Open the project in Remotion Studio (npx remotion studio) and read the browser console."; fi
  fi
  rm -rf "$D"
}

case "$1" in
  check) check ;; install) install ;; free) free ;; new) new "$2" "$3" ;; demo) demo "$2" ;; doctor) doctor ;;
  *) echo "usage: setup.sh check | install | free | new 001-story [five-more-minutes] | demo | doctor"; exit 1 ;;
esac

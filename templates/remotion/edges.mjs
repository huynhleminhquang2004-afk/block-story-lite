// node edges.mjs [scale] : the first and last moment of every shot, side by side, in out/edges/sheet.jpg. Run it after every change of
// voice or shots: a pose that ends too early, a face leaving the frame or a prop that vanishes shows here, not in evenly spaced stills.
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import { execFileSync } from 'child_process';
import { mkdirSync, rmSync } from 'fs';
import path from 'path';
const scale = +(process.argv[2] || 0.3), out = 'out/edges'; rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
const o = { serveUrl: await bundle({ entryPoint: path.resolve('src/index.ts') }), chromiumOptions: process.env.GL ? { gl: process.env.GL } : {}, browserExecutable: process.env.BROWSER, timeoutInMilliseconds: 180000 };
const composition = await selectComposition({ ...o, id: 'Video' }); const { cuts, end } = composition.props; let bad = 0;
cuts.forEach((c, i) => { const d = (cuts[i + 1] ?? end) - c; if (d < 0.45 || d > 2.6) { bad++; console.log(`shot ${i + 1}: ${d.toFixed(2)} s ${d < 0.45 ? '(too short to read)' : '(long: split it or add a second action)'}`); } });
for (let i = 0; i < cuts.length; i++) for (const [k, t] of [['a', cuts[i] + 0.08], ['b', (cuts[i + 1] ?? end) - 0.1]])
  await renderStill({ ...o, composition, frame: Math.min(composition.durationInFrames - 1, Math.round(t * 30)), output: `${out}/${String(i + 1).padStart(2, '0')}${k}.jpg`, imageFormat: 'jpeg', jpegQuality: 90, scale });
execFileSync('ffmpeg', ['-v', 'error', '-y', '-pattern_type', 'glob', '-i', `${out}/*.jpg`, '-vf', `scale=216:-1,tile=8x4:padding=4`, `${out}/sheet%d.jpg`]);
console.log(cuts.length, 'shots,', bad, 'to look at ->', `${out}/sheet.jpg`);

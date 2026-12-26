// Five More Minutes: 15 shots, each one cut on a spoken word (cue(part, 'word')). A shot gets the absolute time t.
// Copy this file for your own story: change the cast, the sets and the words, keep the rhythm.
import React from 'react';
import { paint, rnd } from './engine/assets';
import { Block, Expr, Look, Pose, POSE, SKIN } from './engine/block';
import { Pop } from './engine/overlay';
import { Bed, Board, Box, Clock, Cyl, Desk, Frame, Grass, House, Rug, Room, Street, Tree } from './engine/props';
import { MOODS, shot, V3, World } from './engine/stage';
import { blink, cue, END, kf, ps, talking } from './engine/time';

type S = React.FC<{ t: number }>;

// ---- the cast: SAMPLE people. Make your own before you publish ----------------------------------------------------------
const PJ = { top: 'tee', topColor: '#35b8a6', pattern: 'stripes', pattern2: '#e9fff9', pants: '#2b5f8f', sleeve: 0.45, shoes: '#f2f2f2' } as const;
const MILO: Look[] = [   // the same boy at 8, 28, 48 and 68
  { ...PJ, skin: SKIN.tan, hair: 'swoop', hairColor: '#5a2f1a', freckles: true, blush: true },
  { ...PJ, skin: SKIN.tan, hair: 'swoop', hairColor: '#5a2f1a', beard: 'stubble' },
  { ...PJ, skin: SKIN.tan, hair: 'short', hairColor: '#7d726b', beard: 'moustache', glasses: true },
  { ...PJ, skin: SKIN.tan, hair: 'balding', hairColor: '#f1f1ee', beard: 'full', glasses: true, brows: '#dcdcd8' },
];
const SIZE = [0.74, 1, 1.02, 0.94];
const MOM: Look = { skin: SKIN.tan, hair: 'bun', hairColor: '#5a2f1a', top: 'sweater', topColor: '#f08a3c', pattern: 'knit', pants: '#3b3f5c', eyes: 'lash' };
const TEACHER: Look = { skin: SKIN.dark, hair: 'bob', hairColor: '#1c1512', top: 'jacket', topColor: '#c23b57', inner: '#fff4e0', pants: '#2c2f40', eyes: 'lash', glasses: true };
const EVE: Look = { skin: SKIN.peach, hair: 'pony', hairColor: '#e0a13a', top: 'hoodie', topColor: '#7a5cf0', pants: '#33405e', eyes: 'lash', blush: true };
const EVE_OLD: Look = { ...EVE, hair: 'bun', hairColor: '#f1f1ee', glasses: true, blush: false };
const CLASS: [Look, Look][] = [
  [EVE, { ...EVE_OLD, beard: undefined }],
  [{ skin: SKIN.dark, hair: 'curly', hairColor: '#17120f', top: 'tee', topColor: '#ffc930', pants: '#2f4a7a', sleeve: 0.45 }, { skin: SKIN.dark, hair: 'balding', hairColor: '#f1f1ee', beard: 'full', top: 'tee', topColor: '#ffc930', pants: '#2f4a7a', sleeve: 0.45 }],
  [{ skin: SKIN.pale, hair: 'cap', hat: '#2f7de0', top: 'hoodie', topColor: '#e5484d', pants: '#3c4152' }, { skin: SKIN.pale, hair: 'cap', hat: '#2f7de0', hairColor: '#f1f1ee', beard: 'full', glasses: true, top: 'hoodie', topColor: '#e5484d', pants: '#3c4152' }],
  [{ skin: SKIN.brown, hair: 'long', hairColor: '#241712', top: 'overalls', topColor: '#3f74c9', inner: '#fbeef2', pants: '#3f74c9', eyes: 'lash' }, { skin: SKIN.brown, hair: 'long', hairColor: '#f1f1ee', top: 'overalls', topColor: '#3f74c9', inner: '#fbeef2', pants: '#3f74c9', eyes: 'lash', glasses: true }],
];

// ---- sets -----------------------------------------------------------------------------------------------------------------
const MORNING = { ...MOODS.inside, sunI: 2.1, fill: 0.75 };
const Bedroom: React.FC<{ t: number; ring?: number }> = ({ t, ring = 0 }) => <>
  <Room w={7} d={6} wall="#8ecdf0" floor="wood" windows={[]} /><Sunny p={[2.3, 1.75, -2.95]} /><Sunny p={[-2.3, 1.75, -2.95]} />
  <Bed at={[0, 0, -1.7]} color="#ff9d3c" /><Rug at={[0, 0.01, 0.5]} w={3.4} d={2.2} color="#ffd84a" />
  <Frame at={[-1.35, 2.0, -2.97]} w={0.8} h={0.6} seed={3} /><Frame at={[1.5, 2.1, -2.97]} w={0.6} h={0.7} color="#f2b84a" seed={5} />
  <Box s={[0.6, 0.62, 0.5]} p={[1.15, 0.31, -2.3]} m={paint('#f6f1e6', 0.6)} />
  <Alarm at={[1.15, 0.62, -2.25]} t={t} ring={ring} />
  {Array.from({ length: 9 }, (_, i) => { const r = rnd(i + 5); return <Box key={i} s={[0.16 + r() * 0.2, 0.14 + r() * 0.16, 0.16 + r() * 0.2]} p={[(i % 2 ? 1 : -1) * (1.6 + r() * 1.2), 0.1, -0.6 + r() * 2.2]} r={[0, r() * 90, 0]} m={paint(['#e5484d', '#ffc930', '#3f74c9', '#3fb566'][i % 4], 0.5)} />; })}
</>;
const Sunny: React.FC<{ p: V3 }> = ({ p }) => <group position={p}><Box s={[1.2, 1.3, 0.05]} p={[0, 0, 0]} m={paint('#fffbef', 0.5)} /><Box s={[1.04, 1.14, 0.06]} p={[0, 0, 0.01]} m={paint('#a9e2ff', 0.4, { emissive: '#9fdcff', ei: 0.55 })} /><Box s={[0.06, 1.14, 0.08]} p={[0, 0, 0.02]} m={paint('#fffbef', 0.5)} /><Box s={[1.04, 0.06, 0.08]} p={[0, 0, 0.02]} m={paint('#fffbef', 0.5)} /></group>;
// an alarm clock with two bells that jumps while it rings
const Alarm: React.FC<{ at: V3; t: number; ring: number; s?: number }> = ({ at, t, ring, s = 1 }) => <group position={[at[0] + Math.sin(t * 15) * 0.01 * ring, at[1] + 0.03 * ring * Math.abs(Math.sin(t * 8)), at[2]]} rotation={[0, 0, Math.sin(t * 14) * 0.13 * ring]} scale={s}>
  <Cyl r={0.2} h={0.12} p={[0, 0.24, 0]} rot={[90, 0, 0]} m={paint('#e5484d', 0.3)} seg={32} />
  <group scale={0.58} position={[0, 0.24, 0.065]}><Clock at={[0, 0, 0]} t={7} /></group>
  {[-1, 1].map((x) => <React.Fragment key={x}><Cyl r={0.075} h={0.06} p={[x * 0.13, 0.46, 0]} rot={[0, 0, -x * 30]} m={paint('#ffc930', 0.25, { metal: 0.5 })} /><Box s={[0.04, 0.1, 0.05]} p={[x * 0.12, 0.05, 0]} r={[0, 0, x * 24]} m={paint('#3a3a44', 0.5)} /></React.Fragment>)}
</group>;
const Classroom: React.FC<{ board?: string; back?: boolean }> = ({ board = 'MATH TEST' }) => <>
  <Room w={9} d={9} wall="#ffe3a3" floor="tiles" windows={[]} /><Board at={[0, 1.95, -4.42]} text={board} w={4.4} h={1.7} />
  <Clock at={[3.2, 2.7, -4.4]} t={3} />{[-3.3, 3.3].map((x, i) => <Frame key={x} at={[x, 1.7, -4.44]} w={0.8} h={0.7} seed={i + 7} color={i ? '#7a5cf0' : '#3fb566'} />)}
</>;
const Bus: React.FC<{ x: number }> = ({ x }) => { const y = paint('#ffbf1f', 0.35), k = paint('#22242c', 0.6); return <group position={[x, 0, 4]}>
  <Box s={[6.4, 1.9, 2]} p={[0, 1.65, 0]} m={y} round={0.2} /><Box s={[1.5, 1.05, 1.9]} p={[3.7, 1.15, 0]} m={y} round={0.2} />
  <Box s={[7.9, 0.12, 2.06]} p={[0.7, 1.2, 0]} m={k} />{[-2.4, -1.2, 0, 1.2, 2.4].map((q) => <Box key={q} s={[0.9, 0.72, 2.05]} p={[q, 2.02, 0]} m={paint('#bfe6ff', 0.15)} round={0.06} />)}
  {[-2, 3.1].map((q) => <Cyl key={q} r={0.52} h={2.12} p={[q, 0.52, 0]} rot={[90, 0, 0]} m={k} />)}<Box s={[0.08, 0.72, 1.7]} p={[3.2, 2.05, 0]} m={paint('#bfe6ff', 0.15)} round={0.05} /><Box s={[0.1, 0.36, 1.0]} p={[4.44, 1.05, 0]} m={k} />{[-0.72, 0.72].map((z) => <Box key={z} s={[0.1, 0.28, 0.32]} p={[4.46, 1.2, z]} m={paint('#fff7d0', 0.2, { emissive: '#fff2b0', ei: 1.2 })} />)}
</group>; };

// ---- Milo gets older on a word: a small squash, a jump in size and a ring of dust ----------------------------------------------
const Dust: React.FC<{ t: number; at: number; p: V3 }> = ({ t, at, p }) => { const u = (t - at) / 0.45; if (u < 0 || u > 1) return null;
  return <>{Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 6.28, r = 0.35 + u * 0.75; return <Box key={i} s={[0.2 * (1 - u), 0.2 * (1 - u), 0.2 * (1 - u)]} p={[p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r, p[2] + 0.1]} r={[0, 0, i * 40]} m={paint('#ffffff', 0.9)} />; })}</>; };
const Aging: React.FC<{ t: number; from: number; at: number; pose: (t: number) => Pose; before: Expr; after: Expr; p: V3; turn?: number; mouth?: number }> = ({ t, from, at, pose, before, after, p, turn = 0, mouth = 0 }) => {
  const old = t >= at, i = from + (old ? 1 : 0), s = kf(t, [[0, SIZE[from]], [at, SIZE[from + 1]]], 0.18) * (old ? 1 + 0.12 * Math.sin(Math.min(1, (t - at) / 0.3) * Math.PI) : 1);
  return <><Block look={MILO[i]} pose={pose(t)} face={{ e: old ? after : before, talk: mouth, blink: old ? blink(t, 2) : 0 }} at={p} turn={turn} scale={s} /><Dust t={t} at={at} p={[p[0], p[1] + 1.1 * s, p[2] + 0.4]} /></>;
};
const sit = (t: number): Pose => ({ ...POSE.sit(t), head: [0, 6, Math.sin(t * 1.4) * 5] });
const BEDSIDE: V3 = [0, 0.22, -0.72];

// ---- the shots ----------------------------------------------------------------------------------------------------------------
// 1 "In this world": Eve on the sunny street
const S01: S = ({ t }) => <World mood={MOODS.day} t={t} t0={0} cam={shot([0, 1.2, 0], 1.5, 16, -4, 48)} push={0.2}>
  <Town /><Block look={EVE} pose={POSE.shrug()} face={{ e: 'smirk', blink: blink(t, 1) }} at={[0, 0.16, 0]} turn={8} scale={0.78} /></World>;
const Town = () => <><Grass /><Street z={4} /><House at={[-6, 0, -6]} color="#9cc8ee" /><House at={[4, 0, -7]} color="#ffb7a5" roof="#46586a" door="#2f5a9a" /><Tree at={[-1.8, 0, -4]} seed={3} /><Tree at={[8.5, 0, -3]} seed={6} /></>;
// 2 "costs you twenty years": she ages on "twenty"
const S02: S = ({ t }) => { const at = cue(1, 'twenty'), old = t >= at; return <World mood={MOODS.day} t={t} t0={cue(1, 'five')} cam={shot([0, 1.34, 0], 3.5, -14, 2, 48)} push={0.2} shake={old && t < at + 0.25 ? 0.04 : 0}>
  <Town /><Block look={old ? EVE_OLD : EVE} pose={old ? POSE.shock() : POSE.talk(t)} face={{ e: old ? 'shock' : 'smile', talk: old ? 0 : talking(t, [1]) }} at={[0, 0.16, 0]} turn={-6} scale={kf(t, [[0, 0.78], [at, 0.96]], 0.18)} /><Dust t={t} at={at} p={[0, 1.2, 0.4]} /></World>; };
// 3 "Milo is eight"
const S03: S = ({ t }) => <World mood={MORNING} t={t} t0={ps(2)} cam={shot([0, 1.02, -0.7], 1.75, 14, 4, 46)} push={0.12}>
  <Bedroom t={t} /><Block look={MILO[0]} pose={sit(t)} face={{ e: 'sleepy' }} at={BEDSIDE} scale={SIZE[0]} /></World>;
// 4 "his alarm just rang": the clock jumps
const S04: S = ({ t }) => <World mood={MORNING} t={t} t0={cue(2, 'his')} cam={shot([1.15, 0.92, -2.25], 0.95, -16, 8, 42)} push={0.14} shake={0}><Bedroom t={t} ring={t > cue(2, 'alarm') ? 1 : 0} /></World>;
// 5 "Five more minutes." 28
const S05: S = ({ t }) => <World mood={MORNING} t={t} t0={ps(3)} cam={shot([0, 1.36, -0.7], 2.6, 8, 0, 46)} push={0.1}><Bedroom t={t} ring={1} /><Aging t={t} from={0} at={cue(3, 'minutes') + 0.14} pose={sit} before="sleepy" after="neutral" p={BEDSIDE} mouth={talking(t, [3])} /></World>;
// 6 "His mom knocked"
const S06: S = ({ t }) => <World mood={MORNING} t={t} t0={ps(4)} cam={shot([0.1, 1.42, 0], 1.7, 12, -4, 48)} push={0.16}>
  <Room w={6} d={5} wall="#8ecdf0" floor="wood" windows={[]} /><Box s={[1.3, 2.4, 0.1]} p={[-0.2, 1.2, -2.4]} m={paint('#fff6e6', 0.6)} />
  <Block look={MOM} pose={{ ...POSE.stand(t), ra: [118 + Math.max(0, Math.sin((t - ps(4)) * 22)) * 26, 4], la: [18, 24] }} face={{ e: 'angry', blink: blink(t) }} at={[0, 0, 0]} turn={6} /></World>;
// 7 "Five more minutes." 48
const S07: S = ({ t }) => <World mood={MORNING} t={t} t0={cue(4, 'five')} cam={shot([0, 1.48, -0.7], 2.3, 12, 2, 46)} push={0.16}><Bedroom t={t} /><Aging t={t} from={1} at={cue(4, 'minutes') + 0.14} pose={sit} before="sleepy" after="worried" p={BEDSIDE} mouth={talking(t, [4])} /></World>;
// 8 "The school bus honked"
const S08: S = ({ t }) => <World mood={MOODS.day} t={t} t0={ps(5)} cam={shot([2.6, 1.5, 4], 5.4, 58, 5, 50)} push={0.3} shake={t > cue(5, 'honked') ? 0.03 : 0}><Town /><Bus x={kf(t, [[0, -9], [ps(5) - 0.05, -1]], 0.6)} /></World>;
// 9 "Five more minutes." 68
const S09: S = ({ t }) => <World mood={MORNING} t={t} t0={cue(5, 'five')} cam={shot([0, 1.44, -0.7], 2.3, -12, 2, 46)} push={0.16}><Bedroom t={t} /><Aging t={t} from={2} at={cue(5, 'minutes') + 0.14} pose={sit} before="sleepy" after="shock" p={BEDSIDE} mouth={talking(t, [5])} /></World>;
// 10 "Milo got to class": an old man in pyjamas walks in between the kids
const Kids: React.FC<{ t: number; old?: boolean; e?: Expr; mouth?: number; up?: boolean }> = ({ t, old, e = 'smile', mouth = 0, up }) => <>{CLASS.map(([a, b], i) => { const x = [-0.62, 0.62, -0.56, 0.56][i], z = i < 2 ? -1.5 : 0.4;
  return <React.Fragment key={i}><Desk at={[x, 0, z + 0.62]} ry={180} /><Block look={old ? b : a} pose={up ? { ...POSE.cheer(t + i * 0.2) } : { ...POSE.sit(t + i), la: [48, 6], ra: [48, 6] }} face={{ e, talk: mouth, blink: blink(t, i) }} at={[x, up ? 0 : 0.12, z]} scale={old ? 0.86 : 0.74} /></React.Fragment>; })}</>;
const S10: S = ({ t }) => <World mood={MORNING} t={t} t0={ps(6)} cam={shot([0, 1.0, -1.6], 3.1, 10, 4, 48)} push={0.2}><Classroom /><Block look={MILO[3]} pose={{ ...POSE.walk(t * 0.8), lean: 10 }} face={{ e: 'worried', blink: blink(t) }} at={[-0.55 + (t - ps(6)) * 0.4, 0, -1.6]} turn={48} scale={SIZE[3]} />
  <Block look={CLASS[1][0]} pose={POSE.stand(t)} face={{ e: 'shock' }} at={[0.72, 0, -2.7]} turn={-24} scale={0.74} /></World>;
// 11 "a beard, a bad back": he strokes it, then the back goes
const S11: S = ({ t }) => { const b = cue(6, 'back'), k = kf(t, [[0, 0], [b, 1]], 0.12); return <World mood={MORNING} t={t} t0={cue(6, 'with')} cam={shot([0.1, 1.2, -1.2], 2.3, -10, 0, 46)} push={0.12} shake={t > b && t < b + 0.25 ? 0.03 : 0}><Classroom />
  <Block look={MILO[3]} pose={{ ...POSE.stand(t), lean: 24 * k, ra: k > 0.5 ? [-28, 16] : [-14, 30], la: k > 0.5 ? [34, 8] : [-14, 30], head: [0, -10 * k, 0] }} face={{ e: k > 0.5 ? 'cry' : 'proud', blink: blink(t) }} at={[0, 0, -1.2]} turn={k * 16} scale={SIZE[3]} /></World>; };
// 12 "and a math test"
const S12: S = ({ t }) => <World mood={MORNING} t={t} t0={cue(6, 'math')} cam={shot([0, 1.16, 0], 1.7, 4, 8, 46)} push={0.2}><Classroom /><Desk at={[0, 0, 0.62]} ry={180} />
  <Box s={[0.42, 0.01, 0.52]} p={[0, 0.765, 0.62]} r={[0, 6, 0]} m={paint('#ffffff', 0.9)} /><Box s={[0.2, 0.012, 0.03]} p={[0, 0.768, 0.46]} m={paint('#e5484d', 0.6)} />{[0, 1, 2].map((i) => <Box key={i} s={[0.3, 0.012, 0.015]} p={[0, 0.768, 0.56 + i * 0.08]} m={paint('#9aa3b5', 0.6)} />)}
  <Block look={MILO[3]} pose={{ ...POSE.sit(t), la: [52, 4], ra: [52, 4] }} face={{ e: 'scared', look: 0 }} at={[0, 0, 0]} scale={SIZE[3] * 0.92} /></World>;
// 13 "Then the teacher said, pencils down."
const S13: S = ({ t }) => <World mood={MORNING} t={t} t0={ps(7)} cam={shot([0, 1.48, -3], 1.65, -10, -5, 48)} push={0.14}><Classroom /><Block look={TEACHER} pose={{ ...POSE.stand(t), ra: [t > cue(7, 'pencils') ? 88 : 30, 6], la: [20, 26] }} face={{ e: 'angry', talk: talking(t, [7]) * (t > cue(7, 'pencils') - 0.05 ? 1 : 0), blink: blink(t, 3) }} at={[0, 0, -3]} /></World>;
// 14 "And the whole class yelled, five more minutes!"  15: everybody is old
const S14: S = ({ t }) => <World mood={MORNING} t={t} t0={ps(8)} cam={shot([0, 1.02, -0.2], 4.1, 0, 20, 46)} push={0.3}><Classroom /><Kids t={t} e={t > cue(8, 'yelled') ? 'shock' : 'worried'} mouth={t > cue(8, 'five') ? talking(t, [8]) : 0} /></World>;
const S15: S = ({ t }) => { const at = cue(8, 'minutes') + 0.16, old = t >= at; return <World mood={MORNING} t={t} t0={cue(8, 'more')} cam={shot([0, 1.12, -0.2], 3.9, 5, 19, 46)} push={0.1} shake={old && t < at + 0.3 ? 0.05 : 0}><Classroom /><Kids t={t} old={old} e={old ? 'shock' : 'happy'} mouth={old ? 0 : talking(t, [8])} />
  {[-0.62, 0.62, -0.56, 0.56].map((x, i) => <Dust key={i} t={t} at={at} p={[x, 1.0, (i < 2 ? -1.5 : 0.4) + 0.3]} />)}</World>; };

export const SHOTS: [S, number][] = [[S01, 0], [S02, cue(1, 'five')], [S03, ps(2) - 0.05], [S04, cue(2, 'his')], [S05, ps(3) - 0.05], [S06, ps(4) - 0.05], [S07, cue(4, 'five') - 0.05],
  [S08, ps(5) - 0.05], [S09, cue(5, 'five') - 0.05], [S10, ps(6) - 0.05], [S11, cue(6, 'with')], [S12, cue(6, 'and', 0)], [S13, ps(7) - 0.05], [S14, ps(8) - 0.05], [S15, cue(8, 'more')]];
export const Overlays = () => <>
  <Pop text="+20 YEARS" at={cue(1, 'twenty')} until={ps(2) - 0.05} y={0.13} />
  <Pop text="AGE 28" at={cue(3, 'minutes') + 0.14} until={ps(4) - 0.05} y={0.13} />
  <Pop text="AGE 48" at={cue(4, 'minutes') + 0.14} until={ps(5) - 0.05} y={0.13} />
  <Pop text="AGE 68" at={cue(5, 'minutes') + 0.14} until={ps(6) - 0.05} y={0.13} />
  <Pop text="+20 YEARS" at={cue(8, 'minutes') + 0.16} until={END} y={0.13} />
</>;

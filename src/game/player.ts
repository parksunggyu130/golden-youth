import { GRADES, POSITIONS, STATS, SUB_TRAITS, SURNAMES, SYLLABLES, TRAITS } from './data';
import type { Grade, PosKey, StatKey, TraitKey } from './data';

export interface Player {
  id: string;
  name: string;
  age: number;
  pos: PosKey;
  grade: Grade;
  pot: number; // 실제 잠재력 별 (1~5)
  known: number; // 공개된 별 수
  stats: Record<StatKey, number>;
  trait: TraitKey;
  sub: string;
  mood: number;
  trust: number;
  fat: number;
  inj: boolean;
  tac: number;
  hasPhoto: boolean; // 사진 자체는 저장 파일에 넣지 않는다. 폰의 앱 전용 폴더에만 있다.
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const randInt = (a: number, b: number) => Math.floor(rand(a, b + 1));
const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(Math.random() * xs.length)];
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

/** 등급 뽑기. odds는 퍼센트 (스카우트망 레벨에 따라 달라진다) */
export function rollGrade(odds = { d: 8, g: 17, s: 30 }): Grade {
  const r = Math.random() * 100;
  return r < odds.d ? 'd' : r < odds.d + odds.g ? 'g' : r < odds.d + odds.g + odds.s ? 's' : 'b';
}

export function makePlayer(opts: { grade?: Grade; pos?: PosKey } = {}): Player {
  const grade = opts.grade ?? rollGrade();
  const pos = opts.pos ?? pick(Object.keys(POSITIONS) as PosKey[]);
  const G = GRADES[grade];
  const pot = randInt(G.pot[0], G.pot[1]);
  let a = pick(SYLLABLES), b = pick(SYLLABLES);
  while (b === a) b = pick(SYLLABLES);
  const stats = {} as Record<StatKey, number>;
  STATS.forEach((k, i) => (stats[k] = clamp(Math.round(rand(G.base[0], G.base[1]) * POSITIONS[pos].w[i]), 20, 80)));
  return {
    id: newId(), name: pick(SURNAMES) + a + b, age: randInt(14, 16), pos, grade, pot, known: Math.max(1, pot - 2), stats,
    trait: pick(Object.keys(TRAITS) as TraitKey[]), sub: pick(SUB_TRAITS), mood: 60, trust: 40, fat: 30, inj: false, tac: 0, hasPhoto: false,
  };
}

export const ovr = (p: Player) => Math.round(STATS.reduce((s, k) => s + p.stats[k], 0) / STATS.length);

// 받침 있는 이름이면 "도윤이가", 없으면 "민서가"처럼 부른다
const hasJong = (w: string) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 !== 0; };
export const callName = (p: Player) => { const f = p.name.length === 3 ? p.name.slice(1) : p.name; return hasJong(f) ? f + '이' : f; };

// 사용자가 적은 이름은 화면에 그대로 나오므로 위험한 글자를 뺀다
export const cleanName = (s: string) => s.replace(/[<>&"'`\\]/g, '').trim().slice(0, 8);

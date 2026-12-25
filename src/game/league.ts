// 8팀 유스 리그. 홈·원정 두 번씩 14라운드.
import { LEAGUE_TEAMS } from './data';

export interface Team { id: string; name: string; str: number; p: number; w: number; d: number; l: number; gf: number; ga: number }
export interface Fixture { h: string; a: string; hs?: number; as?: number }
export const US = 'us';
export const ROUNDS = 14;

const rand = (a: number, b: number) => a + Math.random() * (b - a);

export function makeTeams(season: number, prev?: Team[]): Team[] {
  const base = (name: string, i: number) => prev?.find((t) => t.name === name)?.str ?? 39 + i * 2.2 + rand(-2, 2);
  const others = LEAGUE_TEAMS.map((name, i) => ({ id: 't' + i, name, str: Math.round(base(name, i) + (prev ? rand(1, 4) : 0) + (season - 1) * 0.8), p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0 }));
  return [{ id: US, name: '골든 유스', str: 0, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0 }, ...others];
}

// 원형 순환 방식으로 대진을 만든다
export function makeFixtures(ids: string[]): Fixture[][] {
  const t = [...ids].sort(() => Math.random() - 0.5);
  const n = t.length;
  const first: Fixture[][] = [];
  for (let r = 0; r < n - 1; r++) {
    const round: Fixture[] = [];
    for (let i = 0; i < n / 2; i++) {
      const a = t[i], b = t[n - 1 - i];
      round.push(r % 2 ? { h: a, a: b } : { h: b, a: a });
    }
    first.push(round);
    t.splice(1, 0, t.pop()!);
  }
  return [...first, ...first.map((rd) => rd.map((f) => ({ h: f.a, a: f.h })))];
}

// 포아송 분포로 골 수를 뽑는다
function goals(lambda: number) { let k = 0, p = 1; const L = Math.exp(-lambda); do { k++; p *= Math.random(); } while (p > L); return k - 1; }

export function simScore(sh: number, sa: number): [number, number] {
  const d = (sh - sa) / 12;
  return [goals(Math.max(0.3, 1.35 + d * 0.7 + 0.15)), goals(Math.max(0.3, 1.35 - d * 0.7))];
}

export function applyResult(teams: Team[], f: Fixture) {
  const h = teams.find((t) => t.id === f.h)!, a = teams.find((t) => t.id === f.a)!;
  const hs = f.hs!, as = f.as!;
  h.p++; a.p++; h.gf += hs; h.ga += as; a.gf += as; a.ga += hs;
  if (hs > as) { h.w++; a.l++; } else if (hs < as) { a.w++; h.l++; } else { h.d++; a.d++; }
}

export const pts = (t: Team) => t.w * 3 + t.d;
export const table = (teams: Team[]) => [...teams].sort((x, y) => pts(y) - pts(x) || (y.gf - y.ga) - (x.gf - x.ga) || y.gf - x.gf || x.name.localeCompare(y.name));
export const rankOf = (teams: Team[], id = US) => table(teams).findIndex((t) => t.id === id) + 1;

// 이적시장과 졸업생 프로 커리어. 화면과 저장은 store.ts가 맡고, 여기는 계산만 한다.
import { PRO_CLUBS, TIER_NAME } from './data';
import { newId, ovr } from './player';
import type { Player } from './player';
import type { Alumni, Offer } from '../storage/save';

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(Math.random() * xs.length)];
const round50 = (v: number) => Math.max(50, Math.round(v / 50) * 50);

/** 능력에 맞는 리그 단계 */
export const tierFor = (o: number) => (o >= 72 ? 3 : o >= 64 ? 2 : o >= 55 ? 1 : 0);

/** 선수 몸값. 종합 능력이 가장 크고, 숨은 잠재력과 나이도 본다 */
export function valueOf(p: { ovr: number; pot: number; age: number }) {
  const youth = p.age <= 16 ? 1.25 : p.age === 17 ? 1.1 : 1;
  return round50((Math.max(0, p.ovr - 38) ** 1.75 * 9 + p.pot * 250) * youth);
}
export const playerValue = (p: Player) => valueOf({ ovr: ovr(p), pot: p.pot, age: p.age });

function clubFor(tier: number, not?: string) {
  const xs = PRO_CLUBS.filter((c) => c.tier === tier && c.name !== not);
  return pick(xs.length ? xs : PRO_CLUBS);
}

/** 이번 주에 들어올 새 제안. 종합 50 이상이거나 16세 이상인 선수에게 온다 */
export function rollOffers(players: Player[], current: Offer[]): Offer[] {
  const out: Offer[] = [];
  if (current.length >= 3) return out;
  for (const p of players) {
    if (current.some((o) => o.pid === p.id) || out.length + current.length >= 3) continue;
    const o = ovr(p);
    if (o < 50 && p.age < 16) continue;
    const chance = 0.06 + Math.max(0, o - 48) * 0.012 + (p.age >= 17 ? 0.05 : 0);
    if (Math.random() > chance) continue;
    const tier = Math.min(3, tierFor(o + p.pot * 2));
    const c = clubFor(tier);
    out.push({ id: newId(), pid: p.id, club: c.name, tier: c.tier, fee: round50(playerValue(p) * rand(0.85, 1.25) * (1 + c.tier * 0.08)), left: 2 });
  }
  return out;
}

/** 졸업(19세)할 때 들어가는 첫 프로 구단과 육성 보상금 */
export function graduate(p: Player, season: number, hasPhoto: boolean): Alumni {
  const o = ovr(p);
  const tier = Math.max(0, tierFor(o) - 0);
  const c = clubFor(Math.min(tier, 2));
  const fee = round50(valueOf({ ovr: o, pot: p.pot, age: 19 }) * 0.35);
  return {
    id: p.id, name: p.name, ovr: o, grade: p.grade, season, pos: p.pos, club: c.name, fee, age: 19, pot: p.pot, tier: c.tier, peak: o, hasPhoto,
    log: [{ season, text: `졸업 후 ${c.name}(${TIER_NAME[c.tier]}) 입단`, coins: fee }],
  };
}

/** 이적시장에서 판 선수 */
export function soldPlayer(p: Player, off: Offer, season: number, hasPhoto: boolean): Alumni {
  const o = ovr(p);
  return {
    id: p.id, name: p.name, ovr: o, grade: p.grade, season, pos: p.pos, club: off.club, fee: off.fee, age: p.age, pot: p.pot, tier: off.tier, peak: o, hasPhoto, sold: true,
    log: [{ season, text: `${p.age}세에 ${off.club}(${TIER_NAME[off.tier]})로 이적`, coins: off.fee }],
  };
}

export const SELL_ON = 0.15; // 졸업생이 다시 이적하면 받는 몫

/** 시즌이 끝날 때 졸업생 한 명의 1년. 바뀐 졸업생과 소식, 셀온 수익을 돌려준다 */
export function careerYear(a0: Alumni, season: number): { a: Alumni; news?: string; coins: number } {
  const a: Alumni = { ...a0, log: [...(a0.log ?? [])] };
  if (!a.club) return { a, coins: 0 }; // 1단계 때 기록만 남은 졸업생
  const age = (a.age ?? 19) + 1;
  const pot = a.pot ?? 2;
  a.age = age;
  if (age >= 35) {
    if (!a.log!.some((l) => l.text.includes('은퇴'))) { a.log!.push({ season, text: `${age}세 현역 은퇴` }); return { a, news: `${a.name} 선수가 은퇴했어요`, coins: 0 }; }
    return { a, coins: 0 };
  }
  const grow = age <= 23 ? rand(0.5, 1.6) * pot : age <= 29 ? rand(-0.5, 1.2) : rand(-3, 0);
  a.ovr = Math.max(40, Math.min(92, Math.round(a.ovr + grow)));
  a.peak = Math.max(a.peak ?? a.ovr, a.ovr);
  let news: string | undefined;
  let coins = 0;
  const want = tierFor(a.ovr);
  const tier = a.tier ?? 0;
  if (want > tier && Math.random() < 0.6) {
    const c = clubFor(want, a.club);
    const fee = round50(valueOf({ ovr: a.ovr, pot, age }) * (1.6 + c.tier * 0.5));
    coins = round50(fee * SELL_ON);
    a.club = c.name; a.tier = c.tier;
    a.log!.push({ season, text: `${c.name}(${TIER_NAME[c.tier]})로 이적 · 셀온 수익`, coins });
    news = `${a.name} 선수가 ${c.name}로 이적! 셀온 +${coins.toLocaleString('ko-KR')}`;
  } else if (want < tier && age >= 30 && Math.random() < 0.5) {
    const c = clubFor(want, a.club);
    a.club = c.name; a.tier = c.tier;
    a.log!.push({ season, text: `${c.name}(${TIER_NAME[c.tier]})로 이적` });
  }
  if (!a.caps && a.ovr >= 70 && Math.random() < 0.7) {
    a.caps = true;
    a.log!.push({ season, text: '국가대표 첫 발탁!' });
    news = `${a.name} 선수 국가대표 발탁!`;
  }
  if (a.log!.length > 12) a.log = [a.log![0], ...a.log!.slice(-11)];
  return { a, news, coins };
}

/** 명예의 전당 순서: 국가대표 > 리그 단계 > 최고 능력 */
export const fameScore = (a: Alumni) => (a.caps ? 1000 : 0) + (a.tier ?? -1) * 100 + (a.peak ?? a.ovr);

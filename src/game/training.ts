// 주간 훈련 계산. 화면은 이 결과를 하루씩 보여 주기만 한다.
import { STATS, TRAIN, TRAITS } from './data';
import type { StatKey, TrainKey } from './data';
import type { Player } from './player';

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const ceilingOf = (p: Player) => 55 + p.pot * 8; // 잠재력별 능력치 한계

export function gainFor(p: Player, stat: StatKey, bonus = 0) {
  const T = TRAITS[p.trait];
  const room = clamp((ceilingOf(p) - p.stats[stat]) / 22, 0.15, 1);
  const moodK = 0.85 + p.mood / 330;
  return 1.25 * T.grow * (0.75 + p.pot * 0.1) * room * moodK * (1 + bonus);
}

export interface DayResult { gains: Record<string, Partial<Record<StatKey, number>>>; injured: string[]; total: number }

/** 5일 계획을 돌린 결과. 선수 배열을 복사해서 돌려준다. trainBonus는 훈련장 시설 효과 */
export function runWeek(players: Player[], plan: TrainKey[], trainBonus = 0, injuryK = 1): { players: Player[]; days: DayResult[] } {
  const ps = structuredClone(players);
  const days: DayResult[] = plan.map((o) => {
    const O = TRAIN[o];
    const day: DayResult = { gains: {}, injured: [], total: 0 };
    for (const p of ps) {
      const T = TRAITS[p.trait];
      if (p.inj) { p.fat = clamp(p.fat - 12, 0, 100); continue; }
      if (O.fat < 0) { p.fat = clamp(p.fat + O.fat, 0, 100); continue; }
      p.fat = clamp(Math.round(p.fat + O.fat * T.fat), 0, 100);
      if (O.stat) {
        const g = Math.floor(gainFor(p, O.stat, trainBonus) + Math.random());
        if (g > 0) { p.stats[O.stat] = clamp(p.stats[O.stat] + g, 0, 99); day.gains[p.id] = { [O.stat]: g }; day.total += g; }
      } else p.tac = Math.min(10, p.tac + 1);
      if (p.fat > 85 && Math.random() < 0.3 * injuryK) { p.inj = true; day.injured.push(p.id); }
    }
    return day;
  });
  return { players: ps, days };
}

/** 계획대로 했을 때 가장 높이 올라가는 피로도 (무작위 없이) */
export function peakFatigue(p: Player, plan: TrainKey[]) {
  let f = p.fat, peak = f;
  for (const o of plan) { const O = TRAIN[o]; f = clamp(O.fat < 0 ? f + O.fat : f + O.fat * TRAITS[p.trait].fat, 0, 100); peak = Math.max(peak, f); }
  return Math.round(peak);
}

export function randomStat(): StatKey { return STATS[Math.floor(Math.random() * STATS.length)]; }

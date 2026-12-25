// 앱 전체 상태. 작은 구독형 저장소.
import { useEffect, useState } from 'preact/hooks';
import { makePlayer, ovr, rollGrade } from './player';
import type { Player } from './player';
import { clearSave, readSave, writeSave } from '../storage/save';
import type { Alumni, MatchLog, SaveData } from '../storage/save';
import { deleteAllPhotos, deletePhoto, loadPhoto, savePhoto } from '../storage/photos';
import { FAC_MAX, facCost, FACILITIES, scoutOdds, SEASON_PRIZE, SQUAD_MAX } from './data';
import type { FacKey, Grade, PosKey, StatKey } from './data';
import { careerYear, graduate, rollOffers, soldPlayer } from './career';
import { ceilingOf } from './training';
import { applyResult, makeFixtures, makeTeams, rankOf, ROUNDS, simScore, US } from './league';
import type { Effect } from './events';
import { sfx } from './sfx';

export type Screen =
  | { name: 'home' }
  | { name: 'squad' }
  | { name: 'player'; id: string }
  | { name: 'settings' }
  | { name: 'week' }
  | { name: 'match' }
  | { name: 'league' }
  | { name: 'scout' }
  | { name: 'season' }
  | { name: 'club' }
  | { name: 'fame' }
  | { name: 'alumni'; id: string }
  | { name: 'drill' };

interface State {
  ready: boolean;
  save: SaveData | null;
  screen: Screen;
  photos: Record<string, string>; // 메모리에만 두는 사진 (앱 전용 폴더에서 읽어 옴)
  toast: string;
}

let state: State = { ready: false, save: null, screen: { name: 'home' }, photos: {}, toast: '' };
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const set = (patch: Partial<State>) => { state = { ...state, ...patch }; emit(); };

export function useStore(): State {
  const [, force] = useState(0);
  useEffect(() => { const f = () => force((n) => n + 1); subs.add(f); return () => { subs.delete(f); }; }, []);
  return state;
}
export const getState = () => state;

let saveTimer = 0;
function persist(now = false) {
  clearTimeout(saveTimer);
  if (now) { if (state.save) writeSave(state.save); return; }
  saveTimer = window.setTimeout(() => { if (state.save) writeSave(state.save); }, 300);
}
function updateSave(fn: (d: SaveData) => void, now = false) {
  if (!state.save) return;
  const d = structuredClone(state.save);
  fn(d);
  set({ save: d });
  persist(now);
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

function freshLeague(season: number, prev?: SaveData['teams']) {
  const teams = makeTeams(season, prev);
  return { teams, fixtures: makeFixtures(teams.map((t) => t.id)) };
}

function newGame(): SaveData {
  const squad: Player[] = [
    makePlayer({ pos: 'GK', grade: 'b' }),
    makePlayer({ pos: 'DF', grade: 's' }),
    makePlayer({ pos: 'MF', grade: 's' }),
    makePlayer({ pos: 'WG', grade: 'b' }),
    makePlayer({ pos: 'FW', grade: 'g' }),
  ];
  return {
    v: 2, coins: 1200, season: 1, week: 1, academyLv: 1, players: squad, alumni: [], settings: { sound: true, vibrate: true },
    ...freshLeague(1), stage: 'plan', scoutKey: 0, scoutCands: null, lastMatch: null, lastSeason: null, history: [],
    fac: { train: 1, med: 1, scout: 1, dorm: 1 }, offers: [], drillKey: 0, tutorial: false, sellOn: 0,
  };
}

// 1단계 저장 파일을 2단계 구조로 옮긴다. 선수와 사진 표시는 그대로 둔다.
function migrate(raw: any): SaveData | null {
  if (!raw || typeof raw !== 'object') return null;
  if (raw.v === 2) {
    // 2단계 1차 저장 파일에는 시설·이적 정보가 없다. 이미 플레이한 사람이라 처음 안내는 건너뛴다
    const d = raw as SaveData;
    d.fac ??= { train: 1, med: 1, scout: 1, dorm: 1 };
    d.offers ??= [];
    d.drillKey ??= 0;
    d.tutorial ??= true;
    d.sellOn ??= 0;
    return d;
  }
  if (raw.v === 1 && Array.isArray(raw.players)) {
    const base = newGame();
    const players: Player[] = [...raw.players];
    for (const p of base.players) if (players.length < 5 && !players.some((x) => x.pos === p.pos)) players.push(p);
    return { ...base, coins: raw.coins ?? 1200, players, alumni: raw.alumni ?? [], settings: raw.settings ?? { sound: true, vibrate: true }, tutorial: true };
  }
  return null;
}

export async function boot() {
  let d = migrate(await readSave());
  if (!d) d = newGame();
  await writeSave(d);
  const photos: Record<string, string> = {};
  const withPhoto: { id: string }[] = [...d.players.filter((p) => p.hasPhoto), ...d.alumni.filter((a) => a.hasPhoto)];
  await Promise.all(withPhoto.map(async (p) => { const url = await loadPhoto(p.id); if (url) photos[p.id] = url; }));
  set({ ready: true, save: d, photos });
}

export const go = (screen: Screen) => { set({ screen }); window.scrollTo(0, 0); };

let toastTimer = 0;
export function toast(msg: string) {
  set({ toast: msg });
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => set({ toast: '' }), 2200);
}

/* ---------- 리그 정보 ---------- */
export const weekKey = (d: SaveData) => d.season * 100 + d.week;
export function thisFixture(d: SaveData) {
  const f = d.fixtures[d.week - 1]?.find((x) => x.h === US || x.a === US);
  if (!f) return null;
  const oppId = f.h === US ? f.a : f.h;
  return { f, home: f.h === US, opp: d.teams.find((t) => t.id === oppId)! };
}
/** 우리 팀 전력: 다치지 않은 선수 중 상위 5명 평균 + 전술 이해 */
export function teamStrength(players: Player[]) {
  const fit = players.filter((p) => !p.inj).map(ovr).sort((a, b) => b - a).slice(0, 5);
  if (!fit.length) return 30;
  const tac = players.reduce((s, p) => s + p.tac, 0) / players.length;
  return Math.round(fit.reduce((s, v) => s + v, 0) / fit.length + tac * 0.4);
}

/* ---------- 주간 훈련 ---------- */
export function commitWeek(players: Player[], ev: { pid: string; e: Effect } | null) {
  updateSave((d) => {
    d.players = players;
    if (ev) {
      const p = d.players.find((x) => x.id === ev.pid);
      if (p) {
        const e = ev.e;
        p.mood = clamp(p.mood + (e.mood ?? 0), 0, 100);
        p.trust = clamp(p.trust + (e.trust ?? 0), 0, 100);
        p.fat = clamp(p.fat + (e.fat ?? 0), 0, 100);
        if (e.grow) { const ks: StatKey[] = ['속도', '슈팅', '패스', '드리블', '체력']; for (let i = 0; i < Math.abs(e.grow); i++) { const k = ks[Math.floor(Math.random() * 5)]; p.stats[k] = clamp(p.stats[k] + Math.sign(e.grow), 0, 99); } }
      }
      if (e_coins(ev.e)) d.coins = Math.max(0, d.coins + ev.e.coins!);
    }
    d.stage = 'match';
  }, true);
}
const e_coins = (e: Effect) => typeof e.coins === 'number' && e.coins !== 0;

/* ---------- 경기 ---------- */
export interface MatchResult { us: number; them: number; keyId: string; goals: number; assists: number }
export function finishMatch(r: MatchResult): MatchLog | null {
  const d0 = state.save;
  if (!d0) return null;
  const fx = thisFixture(d0);
  if (!fx) return null;
  let log: MatchLog | null = null;
  updateSave((d) => {
    const round = d.fixtures[d.week - 1];
    const ours = round.find((x) => x.h === US || x.a === US)!;
    ours.hs = ours.h === US ? r.us : r.them;
    ours.as = ours.h === US ? r.them : r.us;
    const ourStr = teamStrength(d.players);
    for (const f of round) {
      if (f !== ours) {
        const sh = d.teams.find((t) => t.id === f.h)!.str, sa = d.teams.find((t) => t.id === f.a)!.str;
        [f.hs, f.as] = simScore(sh, sa);
      }
      applyResult(d.teams, f);
    }
    d.teams.find((t) => t.id === US)!.str = ourStr;
    // 상대 팀도 시즌 동안 조금씩 강해진다
    for (const t of d.teams) if (t.id !== US) t.str = Math.round((t.str + Math.random() * 0.8) * 10) / 10;
    const win = r.us > r.them, draw = r.us === r.them;
    const coins = (win ? 300 : draw ? 150 : 80) + r.us * 40;
    d.coins += coins;
    const rating = Math.round(clamp(6 + r.goals * 1.3 + r.assists * 0.8 + (win ? 0.5 : draw ? 0 : -0.4) + Math.random() * 0.6, 3, 10) * 10) / 10;
    for (const p of d.players) {
      if (!p.inj) p.fat = clamp(p.fat + 12, 0, 100);
      p.mood = clamp(p.mood + (win ? 8 : draw ? 2 : -6), 0, 100);
      p.tac = Math.max(0, p.tac - 1);
    }
    const key = d.players.find((p) => p.id === r.keyId);
    if (key) {
      key.trust = clamp(key.trust + (rating >= 7.5 ? 8 : rating >= 6.5 ? 3 : -3), 0, 100);
      if (r.goals && key.known < key.pot) key.known++;
      const ks: StatKey[] = r.goals ? ['슈팅'] : r.assists ? ['패스'] : [];
      ks.forEach((k) => (key.stats[k] = clamp(key.stats[k] + 1, 0, 99)));
    }
    log = { round: d.week, opp: fx.opp.name, us: r.us, them: r.them, keyName: key?.name ?? '', goals: r.goals, assists: r.assists, rating, coins };
    d.lastMatch = log;
    d.stage = 'done';
  }, true);
  return log;
}

/** 다음 주로. 마지막 라운드였으면 시즌을 마무리하고 true를 돌려준다. */
export function advanceWeek(): boolean {
  let seasonEnded = false;
  updateSave((d) => {
    const m = facMods(d);
    for (const p of d.players) {
      p.fat = clamp(p.fat - m.rest, 0, 100);
      if (p.inj && Math.random() < m.heal) p.inj = false;
      p.mood = clamp(Math.round(p.mood + (60 - p.mood) * 0.15) + m.mood, 0, 100);
    }
    // 이적 제안은 2주 동안 유효하다
    d.offers = d.offers.filter((o) => --o.left > 0 && d.players.some((p) => p.id === o.pid));
    if (d.week < ROUNDS) { d.week++; d.stage = 'plan'; d.offers.push(...rollOffers(d.players, d.offers)); return; }
    // 시즌 종료
    seasonEnded = true;
    const rank = rankOf(d.teams);
    const prize = SEASON_PRIZE[rank - 1] ?? 300;
    d.coins += prize;
    d.history.push({ season: d.season, rank });
    // 먼저 기존 졸업생들의 한 해 (셀온 수익, 국가대표 소식)
    const news: string[] = [];
    let sellOn = 0;
    d.alumni = d.alumni.map((a) => { const r = careerYear(a, d.season); if (r.news) news.push(r.news); sellOn += r.coins; return r.a; });
    d.coins += sellOn;
    d.sellOn += sellOn;
    const graduates: { name: string; ovr: number; club?: string; fee?: number }[] = [];
    d.players = d.players.filter((p) => {
      p.age++;
      if (p.age >= 19) {
        // 졸업생은 명예의 전당으로 간다. 사진은 이 폰에 그대로 두고 명예의 전당 카드에 쓴다
        const a = graduate(p, d.season, p.hasPhoto);
        graduates.push({ name: p.name, ovr: ovr(p), club: a.club, fee: a.fee });
        d.coins += a.fee ?? 0;
        d.alumni.push(a);
        return false;
      }
      return true;
    });
    d.offers = [];
    const joined: string[] = [];
    const need: PosKey[] = ['GK', 'DF', 'MF', 'WG', 'FW'];
    while (d.players.length < 5) {
      const pos = need.find((x) => !d.players.some((p) => p.pos === x)) ?? 'MF';
      const np = makePlayer({ pos, grade: 'b' });
      np.age = 14;
      d.players.push(np);
      joined.push(np.name);
    }
    d.lastSeason = { season: d.season, rank, prize, graduates, joined, news, sellOn };
    d.season++;
    d.week = 1;
    d.stage = 'plan';
    Object.assign(d, freshLeague(d.season, d.teams));
  }, true);
  return seasonEnded;
}

/* ---------- 스카우트 ---------- */
export const SCOUT_COST = 500;
function scoutGrade(): Grade { return rollGrade(scoutOdds(state.save?.fac.scout ?? 1)); }
export function openScout(paid: boolean): boolean {
  const d = state.save;
  if (!d || d.scoutCands) return false;
  if (paid && d.coins < SCOUT_COST) { toast('코인이 부족해요'); return false; }
  if (!paid && d.scoutKey === weekKey(d)) return false;
  updateSave((s) => {
    const c = [0, 1, 2].map(() => makePlayer({ grade: scoutGrade() }));
    if (!c.some((p) => p.grade === 'g' || p.grade === 'd') && Math.random() < 0.35) c[Math.floor(Math.random() * 3)] = makePlayer({ grade: 'g' });
    s.scoutCands = c;
    if (paid) s.coins -= SCOUT_COST; else s.scoutKey = weekKey(s);
  }, true);
  return true;
}
export function recruit(i: number): boolean {
  const d = state.save;
  if (!d?.scoutCands) return false;
  if (d.players.length >= SQUAD_MAX) { toast(`선수단은 최대 ${SQUAD_MAX}명이에요`); return false; }
  const p = d.scoutCands[i];
  updateSave((s) => { s.players.push(p); s.scoutCands = null; }, true);
  return true;
}
export function passScout() { updateSave((s) => { s.scoutCands = null; }, true); }

/* ---------- 사진 ---------- */
export async function setPlayerPhoto(id: string, jpegDataUrl: string | null, name?: string) {
  if (jpegDataUrl) {
    await savePhoto(id, jpegDataUrl);
    set({ photos: { ...state.photos, [id]: jpegDataUrl } });
  }
  updateSave((d) => {
    const p = d.players.find((x) => x.id === id);
    if (!p) return;
    if (jpegDataUrl) p.hasPhoto = true;
    if (name) p.name = name;
  });
}

export async function removePlayerPhoto(id: string) {
  await deletePhoto(id);
  const photos = { ...state.photos };
  delete photos[id];
  set({ photos });
  updateSave((d) => { const p = d.players.find((x) => x.id === id); if (p) p.hasPhoto = false; });
}

export async function removeAllPhotos() {
  await deleteAllPhotos();
  set({ photos: {} });
  updateSave((d) => { d.players.forEach((p) => (p.hasPhoto = false)); d.alumni.forEach((a) => (a.hasPhoto = false)); });
}

export function setSetting(k: 'sound' | 'vibrate', v: boolean) {
  updateSave((d) => { d.settings[k] = v; });
  if (k === 'sound' && v) sfx.tap();
}

export async function resetGame() {
  await deleteAllPhotos();
  await clearSave();
  const d = newGame();
  await writeSave(d);
  set({ save: d, photos: {}, screen: { name: 'home' } });
}

/* ---------- 시설 ---------- */
/** 시설 레벨에 따른 효과 값 */
export function facMods(d: SaveData) {
  const f = d.fac;
  return {
    trainBonus: (f.train - 1) * 0.08,
    injuryK: 1 - (f.med - 1) * 0.15,
    heal: 0.6 + (f.med - 1) * 0.1,
    rest: 18 + (f.dorm - 1) * 5,
    mood: (f.dorm - 1) * 2,
  };
}
export function upgradeFac(k: FacKey): boolean {
  const d = state.save;
  if (!d) return false;
  const lv = d.fac[k];
  if (lv >= FAC_MAX) return false;
  const cost = facCost(lv);
  if (d.coins < cost) { toast('코인이 부족해요'); return false; }
  updateSave((s) => {
    s.coins -= cost;
    s.fac[k] = lv + 1;
    s.academyLv = Math.floor(Object.values(s.fac).reduce((a, b) => a + b, 0) / 4);
  }, true);
  toast(`${FACILITIES[k].name} ${lv + 1}레벨 완공!`);
  return true;
}

/* ---------- 이적시장 ---------- */
export const MIN_SQUAD = 5;
export function acceptOffer(id: string): boolean {
  const d = state.save;
  const off = d?.offers.find((o) => o.id === id);
  if (!d || !off) return false;
  const p = d.players.find((x) => x.id === off.pid);
  if (!p) return false;
  if (d.players.length <= MIN_SQUAD) { toast(`경기를 하려면 선수가 ${MIN_SQUAD}명은 있어야 해요`); return false; }
  updateSave((s) => {
    const a: Alumni = soldPlayer(p, off, s.season, p.hasPhoto);
    s.players = s.players.filter((x) => x.id !== p.id);
    s.alumni.push(a);
    s.coins += off.fee;
    s.offers = s.offers.filter((o) => o.pid !== p.id);
  }, true);
  return true;
}
export function rejectOffer(id: string) {
  updateSave((s) => {
    const o = s.offers.find((x) => x.id === id);
    s.offers = s.offers.filter((x) => x.id !== id);
    // 제안을 거절하면 선수는 남아 줘서 고마워한다
    const p = o && s.players.find((x) => x.id === o.pid);
    if (p) { p.trust = clamp(p.trust + 4, 0, 100); p.mood = clamp(p.mood + 3, 0, 100); }
  }, true);
}

/* ---------- 슈팅 특훈 ---------- */
export const drillDone = (d: SaveData) => d.drillKey === weekKey(d);
/** 특훈 결과. 골 수에 따라 슈팅이 오르고 조금 지친다. 오른 값을 돌려준다 */
export function finishDrill(pid: string, goals: number): number {
  let gain = 0;
  updateSave((d) => {
    const p = d.players.find((x) => x.id === pid);
    d.drillKey = weekKey(d);
    if (!p) return;
    gain = goals >= 5 ? 3 : goals >= 4 ? 2 : goals >= 2 ? 1 : 0;
    gain = Math.max(0, Math.min(gain, ceilingOf(p) - p.stats['슈팅']));
    p.stats['슈팅'] = clamp(p.stats['슈팅'] + gain, 0, 99);
    p.fat = clamp(p.fat + 8, 0, 100);
    if (goals >= 4) p.mood = clamp(p.mood + 5, 0, 100);
  }, true);
  return gain;
}

/* ---------- 처음 안내 ---------- */
export function setTutorial(done: boolean) { updateSave((d) => { d.tutorial = done; }, true); }

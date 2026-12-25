// 게임 진행 저장. 사진은 여기 들어가지 않는다 (photos.ts 참고).
import { Preferences } from '@capacitor/preferences';
import type { Player } from '../game/player';
import type { Grade, PosKey } from '../game/data';
import type { Fixture, Team } from '../game/league';

export interface Alumni { id: string; name: string; ovr: number; grade: Grade; season: number; pos?: PosKey; club?: string; fee?: number }
export interface Settings { sound: boolean; vibrate: boolean }
export type Stage = 'plan' | 'match' | 'done';
export interface MatchLog { round: number; opp: string; us: number; them: number; keyName: string; goals: number; assists: number; rating: number; coins: number }
export interface SeasonSummary { season: number; rank: number; prize: number; graduates: { name: string; ovr: number }[]; joined: string[] }
export interface SaveData {
  v: 2;
  coins: number;
  season: number;
  week: number; // 1~14 라운드
  academyLv: number;
  players: Player[];
  alumni: Alumni[];
  settings: Settings;
  teams: Team[];
  fixtures: Fixture[][];
  stage: Stage;
  scoutKey: number; // 무료 스카우트 보고서를 마지막으로 연 주 (시즌*100+주)
  scoutCands: Player[] | null; // 열어 둔 보고서 후보. 다시 켜도 바뀌지 않게 저장한다
  lastMatch: MatchLog | null;
  lastSeason: SeasonSummary | null;
  history: { season: number; rank: number }[];
}

const KEY = 'gy-save-v1';

/** 저장된 값을 그대로 돌려준다. 옛 버전 변환은 store.ts가 한다. */
export async function readSave(): Promise<any | null> {
  try {
    const { value } = await Preferences.get({ key: KEY });
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
}

export async function writeSave(d: SaveData): Promise<void> {
  await Preferences.set({ key: KEY, value: JSON.stringify(d) });
}

export async function clearSave(): Promise<void> {
  await Preferences.remove({ key: KEY });
}

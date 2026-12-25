// 게임 진행 저장. 사진은 여기 들어가지 않는다 (photos.ts 참고).
import { Preferences } from '@capacitor/preferences';
import type { Player } from '../game/player';
import type { Grade } from '../game/data';

export interface Alumni { id: string; name: string; ovr: number; grade: Grade; season: number }
export interface Settings { sound: boolean; vibrate: boolean }
export interface SaveData {
  v: 1;
  coins: number;
  season: number;
  week: number;
  academyLv: number;
  players: Player[];
  alumni: Alumni[];
  settings: Settings;
}

const KEY = 'gy-save-v1';

export async function readSave(): Promise<SaveData | null> {
  try {
    const { value } = await Preferences.get({ key: KEY });
    if (!value) return null;
    const d = JSON.parse(value) as SaveData;
    return d && d.v === 1 ? d : null;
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

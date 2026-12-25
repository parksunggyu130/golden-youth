// 앱 전체 상태. 작은 구독형 저장소.
import { useEffect, useState } from 'preact/hooks';
import { makePlayer } from './player';
import type { Player } from './player';
import { clearSave, readSave, writeSave } from '../storage/save';
import type { SaveData } from '../storage/save';
import { deleteAllPhotos, deletePhoto, loadPhoto, savePhoto } from '../storage/photos';

export type Screen =
  | { name: 'home' }
  | { name: 'squad' }
  | { name: 'player'; id: string }
  | { name: 'settings' }
  | { name: 'soon'; title: string };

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
function persist() {
  clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => { if (state.save) writeSave(state.save); }, 300);
}
function updateSave(fn: (d: SaveData) => void) {
  if (!state.save) return;
  const d = structuredClone(state.save);
  fn(d);
  set({ save: d });
  persist();
}

function newGame(): SaveData {
  const squad: Player[] = [
    makePlayer({ pos: 'GK', grade: 'b' }),
    makePlayer({ pos: 'DF', grade: 's' }),
    makePlayer({ pos: 'MF', grade: 's' }),
    makePlayer({ pos: 'WG', grade: 'b' }),
    makePlayer({ pos: 'FW', grade: 'g' }),
  ];
  return { v: 1, coins: 1200, season: 1, week: 1, academyLv: 1, players: squad, alumni: [], settings: { sound: true, vibrate: true } };
}

export async function boot() {
  let d = await readSave();
  if (!d) { d = newGame(); await writeSave(d); }
  const photos: Record<string, string> = {};
  await Promise.all(d.players.filter((p) => p.hasPhoto).map(async (p) => { const url = await loadPhoto(p.id); if (url) photos[p.id] = url; }));
  set({ ready: true, save: d, photos });
}

export const go = (screen: Screen) => { set({ screen }); window.scrollTo(0, 0); };

let toastTimer = 0;
export function toast(msg: string) {
  set({ toast: msg });
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => set({ toast: '' }), 2200);
}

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
  updateSave((d) => d.players.forEach((p) => (p.hasPhoto = false)));
}

export function setSetting(k: 'sound' | 'vibrate', v: boolean) {
  updateSave((d) => { d.settings[k] = v; });
}

export async function resetGame() {
  await deleteAllPhotos();
  await clearSave();
  const d = newGame();
  await writeSave(d);
  set({ save: d, photos: {}, screen: { name: 'home' } });
}

// 짧은 효과음. 소리 파일 없이 웹 오디오로 만든다. 설정에서 끌 수 있다.
import { getState } from './store';
import { buzz } from './haptics';

let ac: AudioContext | null = null;
const on = () => getState().save?.settings.sound !== false;
function ctx() {
  try { ac = ac || new AudioContext(); if (ac.state === 'suspended') ac.resume(); } catch { ac = null; }
  return ac;
}
function tone(f: number, d = 0.12, type: OscillatorType = 'sine', v = 0.12, slide?: number) {
  if (!on()) return;
  const a = ctx(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + d);
}
function crowd(d = 1.8, v = 0.22) {
  if (!on()) return;
  const a = ctx(); if (!a) return;
  const n = Math.floor(a.sampleRate * d), b = a.createBuffer(1, n, a.sampleRate), c = b.getChannelData(0);
  for (let i = 0; i < n; i++) c[i] = Math.random() * 2 - 1;
  const s = a.createBufferSource(); s.buffer = b;
  const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.5;
  const g = a.createGain(), t = a.currentTime;
  g.gain.setValueAtTime(0.001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.2); g.gain.exponentialRampToValueAtTime(0.001, t + d);
  s.connect(f).connect(g).connect(a.destination); s.start(t);
}
const seq = (fs: number[], gap = 130, d = 0.18) => fs.forEach((f, i) => setTimeout(() => tone(f, d, 'triangle', 0.1), i * gap));

export const sfx = {
  tap: () => tone(520, 0.06, 'triangle', 0.08),
  day: (i: number) => tone(500 + i * 60, 0.1, 'triangle', 0.09),
  rest: () => tone(420, 0.12, 'sine', 0.08),
  hurt: () => { buzz.warn(); tone(160, 0.4, 'sawtooth', 0.07, 90); },
  alert: () => { tone(330, 0.09, 'square', 0.06); setTimeout(() => tone(330, 0.09, 'square', 0.06), 140); },
  choose: () => { buzz.light(); tone(700, 0.1, 'square', 0.07); setTimeout(() => tone(940, 0.16, 'square', 0.07), 120); },
  whistle: (long = false) => { tone(880, 0.12, 'square', 0.08); setTimeout(() => tone(880, long ? 0.5 : 0.35, 'square', 0.08), 180); },
  kick: () => { buzz.light(); tone(170, 0.14, 'triangle', 0.3, 90); },
  pass: () => tone(300, 0.06, 'triangle', 0.08),
  save: () => tone(200, 0.2, 'sine', 0.08),
  miss: () => tone(140, 0.3, 'sawtooth', 0.05, 90),
  goal: () => { buzz.heavy(); setTimeout(buzz.heavy, 180); crowd(2.4, 0.3); seq([523, 659, 784], 150, 0.25); },
  concede: () => { buzz.medium(); tone(220, 0.5, 'sawtooth', 0.06, 110); },
  reward: () => { buzz.success(); crowd(2, 0.22); seq([523, 659, 784, 1047]); },
  flip: (big: boolean) => tone(big ? 660 : 440, 0.15, 'triangle', 0.12, big ? 990 : 520),
  shake: () => [300, 360, 420, 500].forEach((f, i) => setTimeout(() => { buzz.light(); tone(f, 0.08, 'square', 0.05); }, i * 120)),
  sparkle: () => { buzz.heavy(); crowd(1.2, 0.15); tone(880, 0.3, 'sine', 0.1, 1320); },
};

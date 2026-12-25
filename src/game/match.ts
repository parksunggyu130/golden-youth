// 경기 장면 엔진. 5대5로 줄인 경기장에서 장면 몇 개를 보여 주고, 결정적 순간엔 감독이 고른다.
import { TACTICS } from './data';
import type { TacKey } from './data';
import type { Player } from './player';

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const ease = (k: number) => 1 - Math.pow(1 - k, 3);
const rand = (a: number, b: number) => a + Math.random() * (b - a);

export interface Opt { k: 'shot' | 'pass' | 'drib'; t: string; s: string; v: number }
type Shot = 'goal' | 'save' | 'miss';
interface Step { w?: number; d?: string; to?: [number, number]; p?: string; s?: Shot; c?: 1; dur?: number; txt?: string; assist?: boolean }
interface Scene { min: number; holder: string; steps: Step[]; kind: 'opp' | 'auto' | 'dec'; out?: { ok: boolean; k: Opt['k'] }; res?: boolean }
interface Live extends Step { t: number; fx?: number; fy?: number; team?: 'us' | 'th'; shooter?: string | null; kp?: Pl; kfx?: number; tx?: number; ty?: number; kx?: number }
interface Pl { x: number; y: number; team: 'us' | 'th'; i: number }

const BASE = { us: [[0.5, 0.93], [0.28, 0.75], [0.72, 0.75], [0.5, 0.58], [0.5, 0.4]], th: [[0.5, 0.07], [0.28, 0.25], [0.72, 0.25], [0.5, 0.42], [0.5, 0.6]] } as const;

export function decisionRates(p: Player, tac: TacKey, diff: number): Opt[] {
  let adj = (p.mood - 50) / 400 + (p.trust - 40) / 800 + p.tac * 0.01 + TACTICS[tac].a - (p.fat > 70 ? 0.08 : 0) + (p.trait === 'leader' ? 0.03 : 0) + diff * 0.6;
  if (p.trait === 'glass') adj += (p.mood - 50) / 300;
  const r = (v: number) => clamp(v + adj, 0.08, 0.92);
  return [
    { k: 'shot', t: '직접 슈팅', s: `슈팅 ${p.stats['슈팅']}`, v: r(p.stats['슈팅'] / 100 * 0.78 + 0.04) },
    { k: 'pass', t: '동료에게 패스', s: `패스 ${p.stats['패스']} · 동료가 마무리`, v: r(p.stats['패스'] / 100 * 0.78) },
    { k: 'drib', t: '드리블 돌파', s: `드리블 ${p.stats['드리블']}`, v: r(p.stats['드리블'] / 100 * 0.78 - 0.02) },
  ];
}

export interface Callbacks {
  cast: (t: string) => void;
  score: (s: [number, number]) => void;
  minute: (m: number) => void;
  choice: () => void;
  goal: (us: boolean, mine: boolean, assist: boolean) => void;
  sound: (k: 'kick' | 'pass' | 'save' | 'miss') => void;
  end: () => void;
}

export class Engine {
  pl: Record<string, Pl> = {};
  ball = { x: 0.5, y: 0.5 };
  holder: string | null = null;
  scenes: Scene[] = [];
  si = -1; k = -1;
  step: Live | null = null;
  ts = 1; pause = 0;
  trail: [number, number][] = [];
  running = false; done = false; choosing = false;
  score: [number, number] = [0, 0];
  myGoals = 0; myAssists = 0;
  private cb: Callbacks; private keyName: string; private oppName: string; private rates: () => Opt[];
  constructor(cb: Callbacks, keyName: string, oppName: string, rates: () => Opt[]) {
    this.cb = cb; this.keyName = keyName; this.oppName = oppName; this.rates = rates;
    for (const tm of ['us', 'th'] as const) BASE[tm].forEach((b, i) => (this.pl[tm + i] = { x: b[0], y: b[1], team: tm, i }));
  }

  build(diff: number, tac: TacKey) {
    const nm = this.keyName, opp = this.oppName, T = TACTICS[tac];
    const oppGoal = clamp(0.32 - diff * 1.5, 0.1, 0.6) * T.risk;
    const autoGoal = clamp(0.28 + diff * 1.5 + T.a, 0.08, 0.6);
    const shot = (pGoal: number): Shot => (Math.random() < pGoal ? 'goal' : Math.random() < 0.6 ? 'save' : 'miss');
    const oppScene = (): Omit<Scene, 'min'> => Math.random() < 0.5
      ? { kind: 'opp', holder: 'th3', steps: [{ w: 0.7, txt: `${opp}가 공을 잡았습니다.` }, { p: 'th4', dur: 0.8, txt: '전방으로 길게 패스!' }, { d: 'th4', to: [0.42, 0.77], dur: 1.1, txt: '상대 공격수가 파고듭니다!' }, { s: shot(oppGoal), dur: 0.7, txt: '슈팅!' }] }
      : { kind: 'opp', holder: 'th1', steps: [{ d: 'th1', to: [0.3, 0.4], dur: 0.9, txt: `${opp}의 역습.` }, { p: 'th3', dur: 0.7 }, { d: 'th3', to: [0.55, 0.62], dur: 0.9, txt: '위험한 지역까지 들어옵니다!' }, { p: 'th4', dur: 0.6 }, { s: shot(oppGoal), dur: 0.8, txt: '슈팅!' }] };
    const autoScene = (): Omit<Scene, 'min'> => ({ kind: 'auto', holder: 'us2', steps: [{ d: 'us2', to: [0.74, 0.55], dur: 0.9, txt: '오른쪽 측면으로 전진합니다.' }, { p: 'us3', dur: 0.7, txt: '중앙으로 연결!' }, { d: 'us3', to: [0.46, 0.3], dur: 0.9, txt: '동료가 페널티 박스 앞까지!' }, { s: shot(autoGoal), dur: 0.8, txt: '중거리 슈팅!' }] });
    const decScene = (left: boolean): Omit<Scene, 'min'> => left
      ? { kind: 'dec', holder: 'us3', steps: [{ d: 'us3', to: [0.45, 0.48], dur: 0.8, txt: '중원에서 공을 따냅니다.' }, { p: 'us4', dur: 0.8, txt: `${nm}에게 연결!` }, { d: 'us4', to: [0.33, 0.3], dur: 1, txt: `${nm}, 왼쪽으로 파고듭니다!` }, { c: 1 }] }
      : { kind: 'dec', holder: 'us1', steps: [{ d: 'us1', to: [0.3, 0.64], dur: 0.9, txt: '수비에서 차근차근 빌드업.' }, { p: 'us3', dur: 0.7, txt: '중앙으로 연결합니다.' }, { d: 'us3', to: [0.5, 0.5], dur: 0.8 }, { p: 'us4', dur: 0.8, txt: `${nm}에게 패스!` }, { d: 'us4', to: [0.68, 0.3], dur: 1.1, txt: `${nm}, 오른쪽 측면을 파고듭니다!` }, { c: 1 }] };
    // 비슷한 전력이면 비슷한 골이 나오도록 상대 장면을 3번 둔다
    const list = [oppScene(), oppScene(), oppScene(), autoScene(), decScene(false), decScene(true)];
    if (Math.random() < 0.5) list.push(Math.random() < 0.5 ? oppScene() : autoScene());
    const mins = new Set<number>();
    while (mins.size < list.length) mins.add(Math.round(rand(6, 89)));
    const sorted = [...mins].sort((a, b) => a - b);
    // 결정 장면이 너무 앞이나 한쪽에 몰리지 않도록 섞은 뒤 시간을 붙인다
    list.sort(() => Math.random() - 0.5);
    this.scenes = list.map((s, i) => ({ ...s, min: sorted[i] }));
  }

  start() { this.running = true; }

  private setupScene() {
    const sc = this.scenes[this.si];
    for (const id in this.pl) { const p = this.pl[id], b = BASE[p.team][p.i]; p.x = b[0]; p.y = b[1]; }
    this.holder = sc.holder;
    const h = this.pl[sc.holder]; this.ball.x = h.x; this.ball.y = h.y; this.trail = [];
    this.cb.minute(sc.min); this.pause = 1;
  }

  private nextStep() {
    this.k++;
    if (this.si < 0 || this.k >= this.scenes[this.si].steps.length) {
      this.si++; this.k = 0;
      if (this.si >= this.scenes.length) { this.finish(); return; }
      this.setupScene();
    }
    const st: Live = { ...this.scenes[this.si].steps[this.k], t: 0 };
    if (st.txt) this.cb.cast(st.txt);
    if (st.c) { st.dur = 1e9; this.holder = 'us4'; this.choosing = true; this.ts = 0.3; this.cb.choice(); }
    else if (st.w) st.dur = st.w;
    else if (st.d) { const p = this.pl[st.d]; st.fx = p.x; st.fy = p.y; this.holder = st.d; }
    else if (st.p) { st.fx = this.ball.x; st.fy = this.ball.y; this.holder = null; this.cb.sound('pass'); }
    else if (st.s) {
      const sh = (this.holder && this.pl[this.holder]) || this.pl.us4;
      st.team = sh.team; st.shooter = this.holder; st.fx = this.ball.x; st.fy = this.ball.y; this.holder = null;
      const up = st.team === 'us', kp = this.pl[(up ? 'th' : 'us') + '0'];
      st.kp = kp; st.kfx = kp.x;
      if (st.s === 'goal') { st.tx = rand(0.43, 0.57); st.ty = up ? -0.01 : 1.01; st.kx = st.tx < 0.5 ? st.tx + 0.09 : st.tx - 0.09; }
      else if (st.s === 'save') { st.tx = rand(0.44, 0.56); st.ty = up ? 0.06 : 0.94; st.kx = st.tx; }
      else { st.tx = Math.random() < 0.5 ? 0.36 : 0.64; st.ty = up ? -0.03 : 1.03; st.kx = 0.5; }
      if (st.s === 'goal' && up) this.ts = 0.35;
      this.cb.sound('kick');
    }
    this.step = st;
  }

  private finishStep() {
    const st = this.step!;
    if (st.p) this.holder = st.p;
    if (st.s) {
      if (st.s === 'goal') {
        const us = st.team === 'us';
        this.score[us ? 0 : 1]++;
        const mine = us && st.shooter === 'us4';
        if (mine) this.myGoals++;
        if (us && st.assist) this.myAssists++;
        this.cb.score([...this.score] as [number, number]);
        this.cb.goal(us, mine, !!(us && st.assist));
        this.pause = us ? 2.8 : 1.8; this.ts = 1;
      } else if (st.s === 'save') {
        this.holder = (st.team === 'us' ? 'th' : 'us') + '0';
        this.cb.cast(st.team === 'us' ? '아! 골키퍼 손끝에 걸립니다!' : '골키퍼 선방! 막아냅니다!');
        this.cb.sound('save'); this.pause = 0.9;
      } else { this.cb.cast('아깝게 골대를 벗어납니다!'); this.pause = 0.9; this.cb.sound('miss'); }
      this.scenes[this.si].res = true;
    }
    this.step = null;
  }

  /** 감독의 선택. 성공 여부는 여기서 정해지고 장면 뒤에 이어 붙는다. */
  pick(o: Opt) {
    if (!this.choosing) return;
    const ok = Math.random() < o.v, sc = this.scenes[this.si], me = this.pl.us4, nm = this.keyName;
    this.choosing = false; this.ts = 1; sc.out = { ok, k: o.k };
    const ins: Step[] = o.k === 'shot' ? [{ s: ok ? 'goal' : 'save', dur: 0.9, txt: `${nm}의 직접 슈팅!` }]
      : o.k === 'pass' ? [{ p: 'us3', dur: 0.6, txt: '동료에게 패스!' }, { s: ok ? 'goal' : 'save', dur: 0.8, txt: '동료가 달려들며 슈팅!', assist: true }]
      : ok ? [{ d: 'us4', to: [0.5, 0.13], dur: 0.9, txt: '수비를 제쳤습니다! 골키퍼와 1대1!' }, { s: 'goal', dur: 0.6, txt: '침착하게!' }]
      : [{ d: 'us4', to: [me.x * 0.6 + 0.2, 0.24], dur: 0.7, txt: '돌파 시도!' }, { w: 1.2, txt: '아! 수비에 막혔습니다!' }];
    sc.steps.splice(this.k + 1, 0, ...ins);
    this.step = null;
  }

  /** 남은 장면을 계산만 해서 끝낸다 */
  skip() {
    if (this.done) return;
    for (let i = Math.max(this.si, 0); i < this.scenes.length; i++) {
      const sc = this.scenes[i];
      if (sc.res) continue;
      let out = sc.out;
      if (!out && sc.kind === 'dec') { const o = this.rates().reduce((a, b) => (b.v > a.v ? b : a)); out = { ok: Math.random() < o.v, k: o.k }; }
      if (out) { if (out.ok) { this.score[0]++; if (out.k === 'pass') this.myAssists++; else this.myGoals++; } continue; }
      const last = sc.steps[sc.steps.length - 1];
      if (last.s === 'goal') this.score[sc.holder.startsWith('us') ? 0 : 1]++;
    }
    this.choosing = false;
    this.cb.score([...this.score] as [number, number]);
    this.finish();
  }

  private finish() { if (this.done) return; this.done = true; this.running = false; this.cb.end(); }

  private movePlayers(dt: number, time: number) {
    const hp = this.holder ? this.pl[this.holder] : null, att = hp?.team, def = att ? (att === 'us' ? 'th' : 'us') : null;
    const sx = (this.ball.x - 0.5) * 0.25, sy = (this.ball.y - 0.5) * 0.35;
    let presser: Pl | null = null, bd = 9;
    if (def) for (let i = 1; i < 5; i++) { const p = this.pl[def + i], dd = Math.hypot(p.x - this.ball.x, p.y - this.ball.y); if (dd < bd) { bd = dd; presser = p; } }
    for (const id in this.pl) {
      const p = this.pl[id];
      if (id === this.holder && this.step?.d) continue;
      if (this.step?.s && p === this.step.kp) continue;
      const b = BASE[p.team][p.i];
      let tx = b[0] + sx, ty = b[1] + sy;
      if (p.i === 0) { tx = 0.5 + (this.ball.x - 0.5) * 0.35; ty = b[1]; }
      if (p === presser) { tx = this.ball.x; ty = this.ball.y + 0.05 * (p.team === 'us' ? 1 : -1); }
      tx += Math.sin(time * 1.3 + p.i * 2 + (p.team === 'us' ? 0 : 1.5)) * 0.012; ty += Math.cos(time * 1.1 + p.i) * 0.01;
      const k = Math.min(1, dt * 2.2);
      p.x += (clamp(tx, 0.05, 0.95) - p.x) * k; p.y += (clamp(ty, 0.04, 0.96) - p.y) * k;
    }
  }

  update(dt: number, time: number) {
    if (this.done || !this.running) return;
    if (this.pause > 0) { this.pause -= dt; this.movePlayers(dt * 0.4, time); return; }
    dt *= this.ts;
    if (!this.step) this.nextStep();
    const st = this.step; if (!st) return;
    st.t += dt;
    const k = Math.min(1, st.t / (st.dur ?? 1));
    if (st.d) { const p = this.pl[st.d]; p.x = lerp(st.fx!, st.to![0], k); p.y = lerp(st.fy!, st.to![1], k); this.ball.x = p.x + 0.015; this.ball.y = p.y + (p.team === 'us' ? -0.022 : 0.022); }
    else if (st.p) { const r = this.pl[st.p], e = ease(k); this.ball.x = lerp(st.fx!, r.x, e); this.ball.y = lerp(st.fy!, r.y, e); }
    else if (st.s) { const e = ease(k); this.ball.x = lerp(st.fx!, st.tx!, e); this.ball.y = lerp(st.fy!, st.ty!, e); st.kp!.x = lerp(st.kfx!, st.kx!, Math.min(1, k * 1.4)); }
    if (this.holder && !st.d && !st.s && !st.p) { const h = this.pl[this.holder]; this.ball.x = h.x + 0.015; this.ball.y = h.y + (h.team === 'us' ? -0.022 : 0.022); }
    this.trail.push([this.ball.x, this.ball.y]); if (this.trail.length > 10) this.trail.shift();
    if (k >= 1) this.finishStep();
    this.movePlayers(dt, time);
  }

  draw(c: CanvasRenderingContext2D, w: number, h: number, dpr: number, img: HTMLImageElement | null) {
    const X = (x: number) => x * w, Y = (y: number) => y * h;
    for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#2a7d4a' : '#257443'; c.fillRect(0, (i * h) / 12, w, h / 12 + 1); }
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2 * dpr;
    c.strokeRect(X(0.04), Y(0.03), X(0.92), Y(0.94));
    c.beginPath(); c.moveTo(X(0.04), Y(0.5)); c.lineTo(X(0.96), Y(0.5)); c.stroke();
    c.beginPath(); c.arc(X(0.5), Y(0.5), w * 0.13, 0, 7); c.stroke();
    c.strokeRect(X(0.25), Y(0.03), X(0.5), Y(0.14)); c.strokeRect(X(0.25), Y(0.83), X(0.5), Y(0.14));
    c.strokeRect(X(0.38), Y(0.03), X(0.24), Y(0.05)); c.strokeRect(X(0.38), Y(0.92), X(0.24), Y(0.05));
    c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(X(0.4), Y(0.012), X(0.2), Y(0.018)); c.fillRect(X(0.4), Y(0.97), X(0.2), Y(0.018));
    const r = w * 0.03;
    if (this.choosing) { c.fillStyle = 'rgba(5,9,16,.3)'; c.fillRect(0, 0, w, h); }
    for (const id in this.pl) {
      const p = this.pl[id], px = X(p.x), py = Y(p.y), me = id === 'us4', rr = me ? r * 1.25 : r;
      c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(px + r * 0.25, py + r * 0.5, r, r * 0.55, 0, 0, 7); c.fill();
      c.fillStyle = p.team === 'us' ? (p.i === 0 ? '#7FD8F5' : '#F2E2B0') : (p.i === 0 ? '#1C2B42' : '#FF5A5F');
      c.beginPath(); c.arc(px, py, rr, 0, 7); c.fill();
      if (me) { c.strokeStyle = '#E9C46A'; c.lineWidth = 3 * dpr; c.beginPath(); c.arc(px, py, rr + 3 * dpr, 0, 7); c.stroke(); }
      if (me && img && img.complete && img.naturalWidth) { c.save(); c.beginPath(); c.arc(px, py, rr, 0, 7); c.clip(); c.drawImage(img, px - rr, py - rr, rr * 2, rr * 2); c.restore(); }
      else { c.fillStyle = p.team === 'us' ? '#2A1E05' : '#fff'; c.font = `800 ${Math.round(r * 0.95)}px 'Barlow Condensed',sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(me ? '10' : String([1, 4, 5, 8, 9][p.i]), px, py + 1); }
    }
    { // 키 플레이어 이름표는 다른 선수 위에 그린다
      const me = this.pl.us4, px = X(me.x), py = Y(me.y);
      c.font = `800 ${Math.round(r * 0.85)}px system-ui,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      const tw = c.measureText(this.keyName).width + 12 * dpr;
      c.fillStyle = 'rgba(11,15,23,.88)'; c.fillRect(px - tw / 2, py - r * 3, tw, r * 1.25);
      c.fillStyle = '#E9C46A'; c.fillText(this.keyName, px, py - r * 2.37);
    }
    if (this.choosing) {
      const me = this.pl.us4, mx = X(me.x), my = Y(me.y), mate = this.pl.us3;
      c.save(); c.setLineDash([8 * dpr, 7 * dpr]); c.lineWidth = 3 * dpr;
      ([[0.5, 0.03, '#E9C46A'], [mate.x, mate.y, '#ffffff'], [0.5, 0.13, '#3DDC97']] as [number, number, string][]).forEach(([x, y, col]) => { c.strokeStyle = col; c.lineDashOffset = -performance.now() / 40; c.beginPath(); c.moveTo(mx, my); c.lineTo(X(x), Y(y)); c.stroke(); });
      c.restore();
    }
    this.trail.forEach((t, i) => { c.fillStyle = `rgba(255,255,255,${i / 20})`; c.beginPath(); c.arc(X(t[0]), Y(t[1]), w * 0.008, 0, 7); c.fill(); });
    c.fillStyle = '#fff'; c.strokeStyle = '#111'; c.lineWidth = 1.5 * dpr; c.beginPath(); c.arc(X(this.ball.x), Y(this.ball.y), w * 0.014, 0, 7); c.fill(); c.stroke();
  }
}

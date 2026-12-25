// 슈팅 특훈 미니게임: 움직이는 조준점을 보고 눌러 슛. 골키퍼를 피해 5번 찬다. 주 1회.
import { useEffect, useRef, useState } from 'preact/hooks';
import { ovr } from '../game/player';
import { drillDone, finishDrill, go, useStore } from '../game/store';
import { sfx } from '../game/sfx';
import { IconBack } from '../ui/icons';
import { MiniCard } from '../ui/PlayerCard';

const SHOTS = 5;
const KEEPER_W = 0.2; // 골대 폭 대비 골키퍼 폭

type Shot = 'goal' | 'save' | 'miss';

export function Drill() {
  const { save, photos } = useStore();
  const healthy = (save?.players ?? []).filter((p) => !p.inj);
  const [pid, setPid] = useState<string | null>(() => [...healthy].sort((a, b) => b.stats['슈팅'] - a.stats['슈팅'])[0]?.id ?? null);
  const [phase, setPhase] = useState<'pick' | 'play' | 'end'>('pick');
  const [shots, setShots] = useState<Shot[]>([]);
  const [flying, setFlying] = useState(false);
  const [msg, setMsg] = useState('');
  const [gain, setGain] = useState(0);
  const aimEl = useRef<HTMLDivElement>(null), keeperEl = useRef<HTMLDivElement>(null), ballEl = useRef<HTMLDivElement>(null);
  const live = useRef({ aim: 0.5, keeper: 0.5, t: 0, kDir: 1, raf: 0, stop: false, shotIdx: 0 });

  const p = save?.players.find((x) => x.id === pid);
  const skill = p ? p.stats['슈팅'] : 40;

  useEffect(() => {
    if (phase !== 'play') return;
    const L = live.current;
    L.stop = false;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!L.stop) {
        // 슈팅이 좋을수록 조준점이 천천히 움직인다. 슛을 찰수록 골키퍼가 빨라진다
        L.t += dt * (2.6 - skill / 60);
        L.aim = 0.5 + Math.sin(L.t) * 0.56;
        const ks = 0.35 + L.shotIdx * 0.09;
        L.keeper += L.kDir * ks * dt;
        if (L.keeper > 0.85) { L.keeper = 0.85; L.kDir = -1; } else if (L.keeper < 0.15) { L.keeper = 0.15; L.kDir = 1; }
        if (Math.random() < dt * 0.8) L.kDir *= -1;
        if (aimEl.current) aimEl.current.style.left = `${L.aim * 100}%`;
        if (keeperEl.current) keeperEl.current.style.left = `${L.keeper * 100}%`;
      }
      L.raf = requestAnimationFrame(tick);
    };
    L.raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(L.raf);
  }, [phase, skill]);

  if (!save) return null;
  const done = drillDone(save);
  const goals = shots.filter((s) => s === 'goal').length;

  const shoot = () => {
    const L = live.current;
    if (flying || phase !== 'play') return;
    L.stop = true;
    setFlying(true);
    sfx.kick();
    const x = L.aim, k = L.keeper;
    const res: Shot = x < 0.04 || x > 0.96 ? 'miss' : Math.abs(x - k) < KEEPER_W / 2 + 0.03 ? 'save' : 'goal';
    const b = ballEl.current;
    if (b) { b.style.transition = 'none'; b.style.left = '50%'; b.style.bottom = '6%'; b.style.transform = 'translate(-50%,0) scale(1)'; void b.offsetWidth; b.style.transition = 'left .45s ease-out, bottom .45s ease-out, transform .45s'; b.style.left = `${x * 100}%`; b.style.bottom = '55%'; b.style.transform = 'translate(-50%,0) scale(.6)'; }
    setTimeout(() => {
      if (res === 'goal') { sfx.goal(); setMsg('골!'); } else if (res === 'save') { sfx.save(); setMsg('골키퍼 선방'); } else { sfx.miss(); setMsg('골대 밖으로'); }
      const next = [...shots, res];
      setShots(next);
      setTimeout(() => {
        setMsg(''); setFlying(false);
        if (b) { b.style.transition = 'none'; b.style.left = '50%'; b.style.bottom = '6%'; b.style.transform = 'translate(-50%,0) scale(1)'; }
        L.shotIdx = next.length;
        if (next.length >= SHOTS) {
          const g = finishDrill(pid!, next.filter((s) => s === 'goal').length);
          setGain(g); setPhase('end'); if (g > 0) sfx.reward();
        } else L.stop = false;
      }, 900);
    }, 470);
  };

  const Header = () => (
    <header class="topbar">
      <button class="icon-btn" aria-label="뒤로" disabled={phase === 'play'} onClick={() => go({ name: 'home' })}><IconBack /></button>
      <h1 class="title grow">슈팅 특훈</h1>
      <span class="muted small">주 1회</span>
    </header>
  );

  if (phase === 'pick') {
    return (
      <div class="screen">
        <Header />
        {done ? <div class="panel center"><p>이번 주 특훈은 이미 했어요. 다음 주에 다시 와요.</p><button class="btn ghost" onClick={() => go({ name: 'home' })}>홈으로</button></div> : (
          <>
            <p class="lead">특훈할 선수를 골라요. 5번 슛해서 2골 이상 넣으면 슈팅이 올라요 (4골 +2, 5골 +3). 슈팅이 좋은 선수일수록 조준점이 천천히 움직여요.</p>
            <div class="drill-pick">
              {healthy.map((x) => (
                <button key={x.id} class={`dp ${pid === x.id ? 'on' : ''}`} aria-pressed={pid === x.id} onClick={() => { setPid(x.id); sfx.tap(); }}>
                  <div class="dp-card"><MiniCard p={x} photo={photos[x.id]} /></div>
                  <span class="small"><b>{x.name}</b></span>
                  <span class="tiny muted">슈팅 {x.stats['슈팅']} · 피로 {Math.round(x.fat)}%</span>
                </button>
              ))}
            </div>
            <button class="btn gold" disabled={!pid} onClick={() => { sfx.whistle(); setShots([]); live.current.shotIdx = 0; setPhase('play'); }}>특훈 시작</button>
          </>
        )}
      </div>
    );
  }

  return (
    <div class="screen">
      <Header />
      <div class="row between small"><span>{p?.name} · 슈팅 {p?.stats['슈팅']} · 종합 {p ? ovr(p) : ''}</span><span class="drill-dots" aria-label={`${shots.length}번 중 ${goals}골`}>{Array.from({ length: SHOTS }, (_, i) => <i key={i} class={shots[i] ?? ''} />)}</span></div>
      <button class="drill-field" onClick={shoot} aria-label="눌러서 슛" disabled={phase !== 'play'}>
        <div class="goal-net"><div class="post l" /><div class="post r" /><div class="bar" /></div>
        <div ref={keeperEl} class="keeper" style={{ width: `${KEEPER_W * 92}%` }} />
        <div ref={aimEl} class="aim" />
        <div ref={ballEl} class="ball" />
        {msg && <div class={`drill-msg ${msg === '골!' ? 'g' : ''}`}>{msg}</div>}
        <div class="drill-hint">{phase === 'play' ? '조준점이 빈 곳에 왔을 때 화면을 눌러요' : ''}</div>
      </button>
      {phase === 'end' && (
        <div class="panel center">
          <div class="season-rank"><span class="num">{goals}</span><small>/ {SHOTS} 골</small></div>
          <p>{gain > 0 ? `${p?.name} 슈팅 +${gain}!` : goals >= 2 ? '이미 한계까지 성장했어요' : '아쉬워요. 다음 주에 다시 도전해요'}</p>
          <button class="btn gold" onClick={() => go({ name: 'home' })}>홈으로</button>
        </div>
      )}
    </div>
  );
}

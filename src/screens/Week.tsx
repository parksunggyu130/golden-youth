// 주간 훈련: 월~금 계획을 짜고, 하루씩 결과를 보여 주고, 중간에 사건이 생긴다.
import { useMemo, useRef, useState } from 'preact/hooks';
import { DAYS, POSITIONS, STATS, TRAIN, TRAIN_CYCLE, TRAITS } from '../game/data';
import type { StatKey, TrainKey } from '../game/data';
import { EVENTS } from '../game/events';
import type { Choice, EventDef } from '../game/events';
import { callName, ovr } from '../game/player';
import type { Player } from '../game/player';
import { commitWeek, facMods, go, thisFixture, useStore } from '../game/store';
import { sfx } from '../game/sfx';
import { peakFatigue, runWeek } from '../game/training';
import type { DayResult } from '../game/training';
import { IconBack } from '../ui/icons';
import { MiniCard } from '../ui/PlayerCard';

const fatColor = (f: number) => (f > 70 ? '#FF5A5F' : f > 45 ? '#E9C46A' : '#3DDC97');
const DEFAULT_PLAN: TrainKey[] = ['슈팅', '패스', '휴식', '드리블', '전술'];

function pickEvent(players: Player[]): { ev: EventDef; p: Player } {
  const p = players[Math.floor(Math.random() * players.length)];
  const pool = EVENTS.filter((e) => !e.trait || e.trait === p.trait);
  return { ev: pool[Math.floor(Math.random() * pool.length)], p };
}

export function Week() {
  const { save, photos } = useStore();
  const [plan, setPlan] = useState<TrainKey[]>(DEFAULT_PLAN);
  const [phase, setPhase] = useState<'plan' | 'run' | 'event' | 'result'>('plan');
  const [day, setDay] = useState(-1);
  const [shown, setShown] = useState<Player[] | null>(null); // 하루씩 바뀌는 화면용 선수 상태
  const [evPick, setEvPick] = useState<Choice | null>(null);
  const sim = useRef<{ players: Player[]; days: DayResult[]; event: { ev: EventDef; p: Player } } | null>(null);
  const before = useRef<Player[]>([]);
  const evRef = useRef<Choice | null>(null); // 타이머 안에서도 최신 선택을 읽기 위해

  const players = save?.players ?? [];
  const forecast = useMemo(() => {
    const risky = players.filter((p) => !p.inj && peakFatigue(p, plan) > 85);
    const focus: Partial<Record<StatKey, number>> = {};
    plan.forEach((o) => { const s = TRAIN[o].stat; if (s) focus[s] = (focus[s] ?? 0) + 1; });
    return { risky, focus, tac: plan.filter((o) => o === '전술').length };
  }, [players, plan]);

  if (!save) return null;
  const fx = thisFixture(save);
  if (save.stage !== 'plan' && phase === 'plan') {
    return (
      <div class="screen">
        <Header />
        <div class="panel center"><p>이번 주 훈련은 끝났어요.</p><button class="btn gold" onClick={() => go({ name: 'match' })}>토요일 경기 하러 가기</button></div>
      </div>
    );
  }

  const cycle = (i: number) => { if (phase !== 'plan') return; sfx.day(i); setPlan((p) => p.map((o, j) => (j === i ? TRAIN_CYCLE[(TRAIN_CYCLE.indexOf(o) + 1) % TRAIN_CYCLE.length] : o))); };

  const start = () => {
    before.current = structuredClone(players);
    const m = facMods(save!);
    const r = runWeek(players, plan, m.trainBonus, m.injuryK);
    sim.current = { ...r, event: pickEvent(players.filter((p) => !p.inj).length ? players.filter((p) => !p.inj) : players) };
    setPhase('run');
    setShown(structuredClone(players));
    playDay(0);
  };

  const playDay = (i: number) => {
    if (!sim.current) return;
    if (i >= plan.length) { finish(); return; }
    setDay(i);
    const res = sim.current.days[i];
    // 그날까지의 변화를 화면 상태에 반영
    setShown((cur) => {
      if (!cur) return cur;
      const next = structuredClone(cur);
      const O = TRAIN[plan[i]];
      for (const p of next) {
        const g = res.gains[p.id];
        if (g) for (const [k, v] of Object.entries(g)) p.stats[k as StatKey] += v as number;
        if (res.injured.includes(p.id)) p.inj = true;
        const final = sim.current!.players.find((x) => x.id === p.id)!;
        // 피로는 하루 단위로 근사해서 보여 주고, 마지막 날에 정확한 값으로 맞춘다
        p.fat = i === plan.length - 1 ? final.fat : Math.max(0, Math.min(100, p.fat + (p.inj && !res.injured.includes(p.id) ? -12 : O.fat < 0 ? O.fat : O.fat * TRAITS[p.trait].fat)));
      }
      return next;
    });
    if (TRAIN[plan[i]].fat < 0) sfx.rest(); else sfx.day(i);
    if (res.injured.length) setTimeout(sfx.hurt, 300);
    if (i === 2) { setTimeout(() => { sfx.alert(); setPhase('event'); }, 900); return; }
    setTimeout(() => playDay(i + 1), 850);
  };

  const choose = (c: Choice) => { sfx.tap(); evRef.current = c; setEvPick(c); };
  const afterEvent = () => { setPhase('run'); setTimeout(() => playDay(3), 300); };

  const finish = () => {
    const s = sim.current!;
    commitWeek(s.players, evRef.current ? { pid: s.event.p.id, e: evRef.current.e } : null);
    setDay(-1);
    setPhase('result');
    sfx.reward();
  };

  const view = phase === 'plan' ? players : shown ?? players;
  const res = day >= 0 ? sim.current?.days[day] : null;

  return (
    <div class="screen">
      <Header />
      <p class="lead">요일을 눌러 훈련을 바꾸세요. 토요일엔 <b>{fx?.opp.name ?? '상대'}</b>와 경기가 있어요.</p>

      <div class="days" role="group" aria-label="요일별 훈련">
        {plan.map((o, i) => (
          <button key={i} class={`day ${day === i ? 'now' : ''}`} style={{ '--c': TRAIN[o].color } as any} disabled={phase !== 'plan'} onClick={() => cycle(i)} aria-label={`${DAYS[i]}요일 ${o}`}>
            <small>{DAYS[i]}</small><b>{o}</b>
            {day === i && res && <span class="float">{TRAIN[o].stat ? `팀 +${res.total}` : o === '휴식' ? '피로 −25' : '전술 +1'}</span>}
          </button>
        ))}
        <div class="day sat"><small>토</small><b>경기</b></div>
      </div>
      <div class="legend"><span style={{ color: '#FF5A5F' }}>● 고강도</span><span style={{ color: '#E9C46A' }}>● 보통</span><span style={{ color: '#3DDC97' }}>● 휴식</span></div>

      {phase === 'plan' && (
        <div class="panel">
          <div class="label">이번 주 예상</div>
          <div class="fc">{Object.entries(forecast.focus).map(([k, v]) => `${k} ${'▲'.repeat(v as number)}`).join(' · ') || '능력치 훈련 없음'}{forecast.tac ? ` · 전술 이해 +${forecast.tac}` : ''}</div>
          {forecast.risky.length ? (
            <div class="warn-line">부상 위험 {forecast.risky.length}명: {forecast.risky.map((p) => p.name).join(', ')}<br /><span class="muted small">중간에 휴식을 넣으면 위험이 줄어요</span></div>
          ) : <div class="ok-line">부상 위험 낮음</div>}
        </div>
      )}

      <div class="sec-head"><h2>선수 상태</h2><span class="muted small">피로도</span></div>
      <div class="wk-list">
        {view.map((p) => {
          const b = before.current.find((x) => x.id === p.id);
          const ups = b ? STATS.filter((k) => p.stats[k] > b.stats[k]).map((k) => `${k}+${p.stats[k] - b.stats[k]}`) : [];
          return (
            <div key={p.id} class={`wk-row ${res?.injured.includes(p.id) ? 'hurt' : ''}`}>
              <div class="wk-card"><MiniCard p={p} photo={photos[p.id]} /></div>
              <div class="grow">
                <div class="row gap6"><b>{p.name}</b><span class="muted tiny">{POSITIONS[p.pos].name} · {ovr(p)}</span>{p.inj && <span class="tag" style={{ color: '#FF5A5F' }}>부상</span>}</div>
                <div class="bar mt6"><div style={{ width: `${p.fat}%`, background: fatColor(p.fat) }} /></div>
                {ups.length > 0 && <div class="ups">{ups.join(' · ')}</div>}
              </div>
              <div class="num wk-fat" style={{ color: fatColor(p.fat) }}>{Math.round(p.fat)}%</div>
            </div>
          );
        })}
      </div>

      {phase === 'plan' && <button class="btn gold sticky-cta" onClick={start}>계획 확정하고 훈련 시작</button>}
      {phase === 'result' && (
        <div class="panel result-panel">
          <h2 class="h2">이번 주 훈련 끝!</h2>
          <p class="muted">능력치가 오른 선수는 위에 초록색으로 표시돼요. 토요일 경기를 준비하세요.</p>
          <button class="btn gold" onClick={() => go({ name: 'match' })}>토요일 경기 하러 가기</button>
        </div>
      )}

      {phase === 'event' && sim.current && (
        <EventSheet ev={sim.current.event.ev} p={sim.current.event.p} photo={photos[sim.current.event.p.id]} picked={evPick} onPick={choose} onDone={afterEvent} />
      )}
    </div>
  );
}

function Header() {
  const { save } = useStore();
  return (
    <header class="topbar">
      <button class="icon-btn" aria-label="뒤로" onClick={() => go({ name: 'home' })}><IconBack /></button>
      <h1 class="title grow">주간 훈련 계획</h1>
      <span class="muted small">{save?.week}라운드</span>
    </header>
  );
}

function EventSheet({ ev, p, photo, picked, onPick, onDone }: { ev: EventDef; p: Player; photo?: string; picked: Choice | null; onPick: (c: Choice) => void; onDone: () => void }) {
  const n = callName(p);
  const fxChip = (e: Choice['e']) => ([['mood', '기분', 1], ['trust', '신뢰', 1], ['grow', '능력치', 1], ['fat', '피로', -1], ['coins', '코인', 1]] as const)
    .filter(([k]) => e[k]).map(([k, label, good]) => { const up = (e[k] as number) > 0; return <span key={k} class="tag" style={{ color: up === (good > 0) ? '#3DDC97' : '#FF5A5F' }}>{label} {up ? '▲' : '▼'}</span>; });
  return (
    <div class="sheet-bg" role="dialog" aria-modal="true" aria-labelledby="ev-title">
      <div class="sheet">
        <div class="sheet-head"><h2 id="ev-title">사건 발생!</h2><span class="muted small">수요일</span></div>
        <div class="ev-who">
          <div class="wk-card"><MiniCard p={p} photo={photo} /></div>
          <div><b class="ev-name">{p.name}</b><div class="muted small">{p.age}세 · {POSITIONS[p.pos].name}</div><span class="tag mt6" style={{ color: TRAITS[p.trait].color }}>{TRAITS[p.trait].name}</span></div>
        </div>
        <div class="story">
          <p>{ev.a(n)}</p>
          <p class="q">{ev.q}</p>
          {ev.b && <p class="muted small">{ev.b}</p>}
        </div>
        {!picked ? (
          <>
            <div class="label">어떻게 할까요?</div>
            {ev.c.map((c, i) => (
              <button key={i} class="opt" onClick={() => onPick(c)}><b>{c.t}</b><small>{c.fx}</small></button>
            ))}
          </>
        ) : (
          <>
            <div class="ev-res"><b>{picked.t}</b><p>{picked.r(n)}</p><div class="row gap6 wrap">{fxChip(picked.e)}</div></div>
            <button class="btn gold" onClick={onDone}>계속</button>
          </>
        )}
      </div>
    </div>
  );
}

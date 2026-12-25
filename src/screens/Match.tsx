// 토요일 리그 경기: 준비 → 경기 장면과 결정적 순간 → 결과
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { POSITIONS, TACTICS } from '../game/data';
import type { TacKey } from '../game/data';
import { Engine, decisionRates } from '../game/match';
import type { Opt } from '../game/match';
import { callName, ovr } from '../game/player';
import type { Player } from '../game/player';
import { advanceWeek, finishMatch, go, teamStrength, thisFixture, useStore } from '../game/store';
import { sfx } from '../game/sfx';
import { rankOf } from '../game/league';
import { Crest, IconBack } from '../ui/icons';
import { MiniCard } from '../ui/PlayerCard';
import type { MatchLog } from '../storage/save';

const rateWord = (v: number): [string, string] => (v >= 0.6 ? ['높음', '#3DDC97'] : v >= 0.4 ? ['보통', '#E9C46A'] : ['낮음', '#FF5A5F']);

function defaultKey(ps: Player[]) {
  const fit = ps.filter((p) => !p.inj);
  const atk = fit.filter((p) => p.pos === 'FW' || p.pos === 'WG');
  return [...(atk.length ? atk : fit)].sort((a, b) => ovr(b) - ovr(a))[0] ?? ps[0];
}

export function Match() {
  const { save, photos } = useStore();
  const [phase, setPhase] = useState<'pre' | 'live' | 'post'>(save?.stage === 'done' ? 'post' : 'pre');
  const [tac, setTac] = useState<TacKey>('bal');
  const [keyId, setKeyId] = useState<string>(() => (save ? defaultKey(save.players).id : ''));
  const [log, setLog] = useState<MatchLog | null>(save?.stage === 'done' ? save.lastMatch : null);
  const [rankBefore] = useState(() => (save && save.teams.some((t) => t.p > 0) ? rankOf(save.teams) : 0)); // 첫 경기 전엔 순위 변화 표시 안 함

  if (!save) return null;
  const fx = thisFixture(save);
  if (save.stage === 'plan' && phase === 'pre') {
    return (
      <div class="screen">
        <Top />
        <div class="panel center"><p>경기 전에 이번 주 훈련 계획을 먼저 끝내야 해요.</p><button class="btn gold" onClick={() => go({ name: 'week' })}>주간 훈련 하러 가기</button></div>
      </div>
    );
  }
  if (!fx && phase !== 'post') return null;

  const key = save.players.find((p) => p.id === keyId) ?? defaultKey(save.players);
  const ourStr = teamStrength(save.players);
  const diff = fx ? (ourStr - fx.opp.str) / 100 : 0;

  if (phase === 'pre' && fx) {
    const warn: [string, string][] = [];
    if (key.fat > 70) warn.push([`${key.name} 피로도 ${Math.round(key.fat)}%: 성공률 ▼`, '#FF5A5F']);
    if (key.mood >= 75) warn.push([`${key.name} 기분 최고: 성공률 ▲`, '#3DDC97']); else if (key.mood <= 35) warn.push([`${key.name} 기분 저조: 성공률 ▼`, '#FF5A5F']);
    const inj = save.players.filter((p) => p.inj);
    if (inj.length) warn.push([`부상으로 결장: ${inj.map((p) => p.name).join(', ')}`, '#FF5A5F']);
    return (
      <div class="screen">
        <Top />
        <section class="mu">
          <div class="team"><Crest size={56} /><span>골든 유스</span><b class="num">{ourStr}</b></div>
          <div class="mu-mid"><span class="num">VS</span><small>{save.week}라운드 · {fx.home ? '홈' : '원정'}</small></div>
          <div class="team"><Crest size={56} variant="silver" /><span>{fx.opp.name}</span><b class="num">{Math.round(fx.opp.str)}</b></div>
        </section>
        <p class="muted small center">숫자는 팀 전력이에요. {diff > 0.03 ? '우리가 조금 앞서요.' : diff < -0.03 ? '상대가 더 강해요. 전술이 중요해요.' : '비슷한 전력이에요.'}</p>

        <div class="sec-head"><h2>키 플레이어</h2><span class="muted small">결정적 순간을 맡을 선수</span></div>
        <div class="key-pick" role="radiogroup" aria-label="키 플레이어">
          {save.players.filter((p) => !p.inj).map((p) => (
            <button key={p.id} role="radio" aria-checked={p.id === key.id} class={p.id === key.id ? 'on' : ''} onClick={() => { sfx.tap(); setKeyId(p.id); }}>
              <MiniCard p={p} photo={photos[p.id]} /><span>{p.name}</span>
            </button>
          ))}
        </div>

        <div class="sec-head"><h2>전술</h2></div>
        <div class="tac">
          {(Object.keys(TACTICS) as TacKey[]).map((k) => (
            <button key={k} class={tac === k ? 'on' : ''} aria-pressed={tac === k} onClick={() => { sfx.tap(); setTac(k); }}><b>{TACTICS[k].name}</b><small>{TACTICS[k].desc}</small></button>
          ))}
        </div>
        {warn.length > 0 && <div class="panel">{warn.map(([t, c]) => <div key={t} style={{ color: c, fontSize: 14 }}>{t}</div>)}</div>}
        <button class="btn gold" onClick={() => { sfx.whistle(); setPhase('live'); }}>킥오프</button>
      </div>
    );
  }

  if (phase === 'live' && fx) {
    return <Live keyP={key} photo={photos[key.id]} oppName={fx.opp.name} tac={tac} diff={diff} onEnd={(r) => { const l = finishMatch({ ...r, keyId: key.id }); setLog(l); setPhase('post'); }} />;
  }

  // 결과
  const L = log ?? save.lastMatch;
  if (!L) return null;
  const win = L.us > L.them, draw = L.us === L.them;
  const rankNow = rankOf(save.teams);
  const next = () => {
    sfx.tap();
    const ended = advanceWeek();
    go(ended ? { name: 'season' } : { name: 'home' });
  };
  return (
    <div class="screen">
      <Top />
      <section class={`post ${win ? 'win' : draw ? 'draw' : 'lose'}`}>
        <div class="post-tag">{win ? '승리' : draw ? '무승부' : '패배'}</div>
        <div class="post-score"><span>골든 유스</span><b class="num">{L.us} : {L.them}</b><span>{L.opp}</span></div>
        <div class="post-key">{L.keyName} · {L.goals}골 {L.assists}도움 · 평점 <b class="num">{L.rating.toFixed(1)}</b></div>
      </section>
      <div class="panel">
        <div class="row between"><span>경기 수당</span><b class="num gold-num">+{L.coins.toLocaleString('ko-KR')}</b></div>
        <div class="row between mt8"><span>리그 순위</span><b>{rankNow}위 {rankBefore && rankBefore !== rankNow ? <span style={{ color: rankNow < rankBefore ? '#3DDC97' : '#FF5A5F' }}>{rankNow < rankBefore ? `▲${rankBefore - rankNow}` : `▼${rankNow - rankBefore}`}</span> : null}</b></div>
      </div>
      <button class="btn ghost" onClick={() => go({ name: 'league' })}>리그 순위표 보기</button>
      <button class="btn gold" onClick={next}>{save.week >= 14 ? '시즌 마무리하기' : '다음 주로'}</button>
    </div>
  );
}

function Top() {
  const { save } = useStore();
  return (
    <header class="topbar">
      <button class="icon-btn" aria-label="뒤로" onClick={() => go({ name: 'home' })}><IconBack /></button>
      <h1 class="title grow">토요일 리그 경기</h1>
      <span class="muted small">{save?.week}라운드</span>
    </header>
  );
}

function Live({ keyP, photo, oppName, tac, diff, onEnd }: { keyP: Player; photo?: string; oppName: string; tac: TacKey; diff: number; onEnd: (r: { us: number; them: number; goals: number; assists: number }) => void }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const [cast, setCast] = useState('킥오프!');
  const [score, setScore] = useState<[number, number]>([0, 0]);
  const [minute, setMinute] = useState(0);
  const [opts, setOpts] = useState<Opt[] | null>(null);
  const [goal, setGoal] = useState<{ us: boolean; mine: boolean; assist: boolean } | null>(null);
  const [ended, setEnded] = useState(false);
  const choiceTO = useRef(0);
  const rates = useMemo(() => () => decisionRates(keyP, tac, diff), [keyP, tac, diff]);
  const eng = useMemo(() => {
    const e: Engine = new Engine({
      cast: setCast,
      score: setScore,
      minute: setMinute,
      choice: () => { sfx.choose(); setCast('결정적 순간! 어떻게 할까요?'); setOpts(rates()); },
      goal: (us, mine, assist) => {
        setGoal({ us, mine, assist });
        if (us) { sfx.goal(); setCast(mine ? `골!!! ${callName(keyP)}가 해냅니다!` : assist ? `골! ${callName(keyP)}의 완벽한 패스!` : '골! 골든 유스가 앞서갑니다!'); }
        else { sfx.concede(); setCast('실점… 상대에게 골을 내줍니다.'); }
        setTimeout(() => setGoal(null), us ? 2600 : 1600);
      },
      sound: (k) => sfx[k](),
      end: () => { sfx.whistle(true); setOpts(null); setEnded(true); },
    }, keyP.name, oppName, rates);
    e.build(diff, tac);
    return e;
  }, []);

  useEffect(() => {
    const img = photo ? Object.assign(new Image(), { src: photo }) : null;
    let raf = 0, last = performance.now(), dpr = 1, W = 0, H = 0;
    const size = () => {
      const w = wrap.current!.clientWidth;
      dpr = Math.min(3, window.devicePixelRatio || 1);
      W = Math.round(w * dpr); H = Math.round(w * 1.1 * dpr);
      cv.current!.width = W; cv.current!.height = H;
      cv.current!.style.height = `${w * 1.1}px`;
    };
    size();
    const ro = new ResizeObserver(size); ro.observe(wrap.current!);
    const loop = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000); last = t;
      eng.update(dt, t / 1000);
      eng.draw(cv.current!.getContext('2d')!, W, H, dpr, img);
      raf = requestAnimationFrame(loop);
    };
    eng.start();
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); clearTimeout(choiceTO.current); };
  }, []);

  // 6초 안에 안 고르면 가장 좋은 선택으로 진행
  useEffect(() => {
    if (!opts) return;
    const best = opts.reduce((a, b) => (b.v > a.v ? b : a));
    choiceTO.current = window.setTimeout(() => pick(best), 6000);
    requestAnimationFrame(() => document.querySelector('.decide')?.scrollIntoView({ behavior: 'smooth', block: 'end' }));
    return () => clearTimeout(choiceTO.current);
  }, [opts]);

  const pick = (o: Opt) => { clearTimeout(choiceTO.current); sfx.tap(); setOpts(null); eng.pick(o); };

  return (
    <div class="screen live">
      <div class="score-bar">
        <span class="sb-team">골든 유스</span>
        <b class="num sb-score">{score[0]} : {score[1]}</b>
        <span class="sb-team">{oppName}</span>
        <span class="num sb-min">{minute ? `${minute}'` : ''}</span>
      </div>
      <div class="pitch-wrap" ref={wrap}>
        <canvas ref={cv} aria-label="경기 장면" role="img" />
        {goal && (
          <div class={`goalfx ${goal.us ? '' : 'bad'}`}>
            <div class="gt">{goal.us ? 'GOAL!' : '실점…'}</div>
            {goal.us && (goal.mine || goal.assist) && photo && <img class="gav" src={photo} alt="" />}
            <div class="gn">{goal.us ? (goal.mine ? `${keyP.name}의 골!!` : goal.assist ? `${keyP.name}의 어시스트!` : '팀 동료의 골!') : `${oppName}의 골`}</div>
          </div>
        )}
      </div>
      <div class="cast" aria-live="polite">{cast}</div>

      {opts ? (
        <div class="decide">
          <div class="dh">결정적 순간!</div>
          <div class="muted small">{callName(keyP)}가 공을 잡았습니다 · {POSITIONS[keyP.pos].name}</div>
          {opts.map((o) => { const [w, c] = rateWord(o.v); return (
            <button key={o.k} class="opt row between" onClick={() => pick(o)}>
              <span class="col"><b>{o.t}</b><small>{o.s}</small></span>
              <span class="tag" style={{ color: c }}>성공률 {w} {Math.round(o.v * 100)}%</span>
            </button>
          ); })}
          <div class="timer"><u key={opts.map((o) => o.v).join()} /></div>
          <p class="muted tiny center">6초 안에 고르지 않으면 가장 좋은 선택으로 진행돼요</p>
        </div>
      ) : ended ? (
        <button class="btn gold" onClick={() => onEnd({ us: eng.score[0], them: eng.score[1], goals: eng.myGoals, assists: eng.myAssists })}>경기 결과 보기</button>
      ) : (
        <button class="btn ghost" onClick={() => eng.skip()}>결과 바로 보기 ›</button>
      )}
    </div>
  );
}

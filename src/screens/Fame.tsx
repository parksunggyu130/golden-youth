// 명예의 전당: 졸업하거나 이적한 선수들의 프로 커리어
import { GRADES, POSITIONS, TIER_NAME } from '../game/data';
import { fameScore } from '../game/career';
import { go, useStore } from '../game/store';
import type { Alumni } from '../storage/save';
import { Coin, Crest, IconBack, IconChevron } from '../ui/icons';

function AlumniFace({ a, photo, size = 56 }: { a: Alumni; photo?: string; size?: number }) {
  const G = GRADES[a.grade];
  return (
    <div class="al-face" style={{ width: size, minWidth: size, height: size, background: G.card, color: G.ink }} aria-hidden="true">
      {photo ? <img src={photo} alt="" /> : <span class="num">{a.pos ?? ''}</span>}
    </div>
  );
}

function status(a: Alumni) {
  if (!a.club) return '1단계 졸업생';
  if ((a.age ?? 19) >= 35) return '은퇴';
  return `${a.club} · ${TIER_NAME[a.tier ?? 0]}`;
}

export function Fame() {
  const { save, photos } = useStore();
  if (!save) return null;
  const list = [...save.alumni].sort((x, y) => fameScore(y) - fameScore(x));
  return (
    <div class="screen">
      <header class="topbar">
        <button class="icon-btn" aria-label="뒤로" onClick={() => go({ name: 'club' })}><IconBack /></button>
        <h1 class="title grow">명예의 전당</h1>
        <span class="muted small">{list.length}명</span>
      </header>
      {list.length === 0 ? (
        <div class="scout-hero"><Crest size={64} /><p class="muted small center">아직 졸업생이 없어요.<br />19세가 되면 졸업해 프로 구단에 입단하고, 이적시장에서 판 선수도 여기에 올라와요.</p></div>
      ) : (
        <div class="col gap8">
          {list.map((a, i) => (
            <button key={a.id} class={`sq-row fame-row ${i < 3 ? 'top' : ''}`} onClick={() => go({ name: 'alumni', id: a.id })}>
              <span class="num fame-rank">{i + 1}</span>
              <AlumniFace a={a} photo={photos[a.id]} />
              <div class="grow">
                <div class="sq-name">{a.name} {a.caps && <span class="pill gold-pill">국가대표</span>}</div>
                <div class="muted small">{status(a)}</div>
              </div>
              <div class="num sq-ovr">{a.ovr}</div>
              <IconChevron size={18} />
            </button>
          ))}
        </div>
      )}
      {save.sellOn > 0 && <p class="muted small center mt8">지금까지 받은 셀온 수익 <b class="gold-num">{save.sellOn.toLocaleString('ko-KR')}</b> 코인</p>}
    </div>
  );
}

export function AlumniDetail({ id }: { id: string }) {
  const { save, photos } = useStore();
  const a = save?.alumni.find((x) => x.id === id);
  if (!a) return <div class="screen"><button class="btn ghost" onClick={() => go({ name: 'fame' })}>명예의 전당으로</button></div>;
  return (
    <div class="screen">
      <header class="topbar">
        <button class="icon-btn" aria-label="뒤로" onClick={() => go({ name: 'fame' })}><IconBack /></button>
        <h1 class="title grow">졸업생 커리어</h1>
      </header>
      <div class="al-hero" style={{ '--glow': GRADES[a.grade].glow } as any}>
        <AlumniFace a={a} photo={photos[a.id]} size={120} />
        <h2 class="title">{a.name}</h2>
        <div class="muted small">{a.pos ? POSITIONS[a.pos].name : ''}{a.age ? ` · ${a.age}세` : ''} · 시즌 {a.season} {a.sold ? '이적' : '졸업'}</div>
        <div class="row gap6 wrap mt8" style={{ justifyContent: 'center' }}>
          <span class="tag" style={{ color: '#E9C46A' }}>{status(a)}</span>
          {a.caps && <span class="tag" style={{ color: '#7FD8F5' }}>국가대표</span>}
        </div>
      </div>
      <div class="two-stat">
        <div class="panel"><div class="label">지금 종합</div><div class="num big-num">{a.ovr}</div></div>
        <div class="panel"><div class="label">최고 종합</div><div class="num big-num">{a.peak ?? a.ovr}</div></div>
        <div class="panel"><div class="label">받은 이적료</div><div class="num big-num gold-num">{(a.fee ?? 0).toLocaleString('ko-KR')}</div></div>
      </div>
      <div class="sec-head"><h2>커리어 기록</h2></div>
      {(a.log ?? []).length === 0 ? <div class="panel muted small">기록이 없어요.</div> : (
        <ol class="timeline">
          {[...(a.log ?? [])].reverse().map((l, i) => (
            <li key={i}><span class="num tl-season">S{l.season}</span><span class="grow">{l.text}</span>{l.coins ? <span class="row gap6 small"><Coin size={14} />{l.coins.toLocaleString('ko-KR')}</span> : null}</li>
          ))}
        </ol>
      )}
      <p class="muted tiny center mt8">졸업생은 시즌이 끝날 때마다 한 해씩 커리어를 쌓아요. 더 큰 구단으로 이적하면 셀온 수익 15%가 들어와요.</p>
    </div>
  );
}

import { useState } from 'preact/hooks';
import { GRADES, POSITIONS, STATS, TIER_NAME, TRAITS } from '../game/data';
import { playerValue } from '../game/career';
import { go, useStore } from '../game/store';
import { Coin, IconBack, IconCamera } from '../ui/icons';
import { PlayerCard } from '../ui/PlayerCard';
import { PhotoEditor } from './PhotoEditor';

// 오각형 그래프의 꼭짓점
const pt = (i: number, r: number) => { const a = (-90 + i * 72) * Math.PI / 180; return [90 + Math.cos(a) * r, 90 + Math.sin(a) * r]; };
const poly = (rs: number[]) => rs.map((r, i) => pt(i, r).map((v) => v.toFixed(1)).join(',')).join(' ');
const LABEL_POS: [number, number, 'middle' | 'start' | 'end'][] = [[90, 12, 'middle'], [162, 66, 'start'], [140, 166, 'middle'], [40, 166, 'middle'], [18, 66, 'end']];

export function PlayerDetail({ id }: { id: string }) {
  const { save, photos } = useStore();
  const [edit, setEdit] = useState(false);
  const p = save?.players.find((x) => x.id === id);
  if (!p) return <div class="screen"><button class="btn ghost" onClick={() => go({ name: 'squad' })}>선수단으로</button></div>;
  const T = TRAITS[p.trait];
  const fatColor = p.fat > 70 ? '#FF5A5F' : p.fat > 45 ? '#E9C46A' : '#3DDC97';

  return (
    <div class="screen">
      <header class="topbar">
        <button class="icon-btn" aria-label="뒤로" onClick={() => go({ name: 'squad' })}><IconBack /></button>
        <h1 class="title grow">선수 상세</h1>
        <span class="muted small">{POSITIONS[p.pos].name}</span>
      </header>

      <div class="card-stage" style={{ '--glow': GRADES[p.grade].glow } as any}>
        <div class="card-wrap">
          <PlayerCard p={p} photo={photos[p.id]} />
          <button class="photo-fab" onClick={() => setEdit(true)} aria-label="얼굴 사진 넣기"><IconCamera size={22} /></button>
        </div>
      </div>
      {!photos[p.id] && <button class="btn soft" onClick={() => setEdit(true)}><IconCamera size={18} /> 자녀나 본인 얼굴 넣기</button>}

      <div class="two">
        <div class="panel">
          <svg width="100%" viewBox="-14 0 208 176" role="img" aria-label={`능력치: ${STATS.map((k) => `${k} ${p.stats[k]}`).join(', ')}`}>
            <polygon points={poly([70, 70, 70, 70, 70])} fill="none" stroke="#2C3646" stroke-width="1.5" />
            <polygon points={poly([35, 35, 35, 35, 35])} fill="none" stroke="#232C3B" />
            {[0, 1, 2, 3, 4].map((i) => { const [x, y] = pt(i, 70); return <line key={i} x1="90" y1="90" x2={x} y2={y} stroke="#232C3B" />; })}
            <polygon points={poly(STATS.map((k) => (p.stats[k] / 100) * 70))} fill="#E9C46A" fill-opacity=".28" stroke="#E9C46A" stroke-width="2" stroke-linejoin="round" />
            {STATS.map((k, i) => <text key={k} x={LABEL_POS[i][0]} y={LABEL_POS[i][1]} text-anchor={LABEL_POS[i][2]} font-size="12" fill="#C9D1DE">{k}</text>)}
          </svg>
        </div>
        <div class="col gap10">
          <div class="panel">
            <div class="label">잠재력</div>
            <div class="stars">{'★'.repeat(p.known)}<span class="dim">{'★'.repeat(5 - p.known)}</span></div>
            <div class="muted tiny">{p.known < p.pot ? '아직 숨은 별이 있을지도' : '모든 별이 공개됐어요'}</div>
          </div>
          <div class="panel">
            <div class="label">피로도</div>
            <div class="bar"><div style={{ width: `${p.fat}%`, background: fatColor }} /></div>
            <div class="num big-num" style={{ color: fatColor }}>{Math.round(p.fat)}%</div>
          </div>
        </div>
      </div>

      <div class="panel trait"><span class="tag" style={{ color: T.color }}>{T.name}</span><span>{T.desc}</span></div>
      <div class="panel trait"><span class="tag muted-tag">{p.sub}</span><span class="muted">기분 {p.mood} · 신뢰 {p.trust}</span></div>
      <div class="panel row between"><span class="muted">예상 몸값</span><span class="row gap6"><Coin size={16} /><b class="num gold-num big-num">{playerValue(p).toLocaleString('ko-KR')}</b></span></div>
      {save!.offers.filter((o) => o.pid === p.id).map((o) => (
        <button key={o.id} class="task mt8" onClick={() => go({ name: 'club' })}><span class="grow">{o.club}({TIER_NAME[o.tier]})의 이적 제안 {o.fee.toLocaleString('ko-KR')} 코인</span><span class="pill gold-bg">보기</span></button>
      ))}

      {edit && <PhotoEditor p={p} photo={photos[p.id]} onClose={() => setEdit(false)} />}
    </div>
  );
}

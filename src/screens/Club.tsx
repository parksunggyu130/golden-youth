// 구단 운영: 시설 업그레이드, 이적시장 제안, 명예의 전당 입구
import { useState } from 'preact/hooks';
import { FAC_MAX, facCost, FACILITIES, POSITIONS, TIER_NAME } from '../game/data';
import type { FacKey } from '../game/data';
import { ovr } from '../game/player';
import { playerValue } from '../game/career';
import { acceptOffer, go, MIN_SQUAD, rejectOffer, toast, upgradeFac, useStore } from '../game/store';
import { sfx } from '../game/sfx';
import { Coin, Crest, IconChevron, IconTrophy } from '../ui/icons';
import { MiniCard } from '../ui/PlayerCard';

const won = (n: number) => n.toLocaleString('ko-KR');

export function Club() {
  const { save, photos } = useStore();
  const [ask, setAsk] = useState<string | null>(null);
  if (!save) return null;
  const keys = Object.keys(FACILITIES) as FacKey[];
  const offer = ask ? save.offers.find((o) => o.id === ask) : null;
  const offerP = offer ? save.players.find((p) => p.id === offer.pid) : null;
  const pros = save.alumni.filter((a) => a.club).length;

  const up = (k: FacKey) => { if (upgradeFac(k)) sfx.reward(); };
  const sell = () => {
    if (!offer || !offerP) return;
    const n = offerP.name;
    if (acceptOffer(offer.id)) { sfx.reward(); toast(`${n} 선수 이적 완료! +${won(offer.fee)} 코인`); }
    setAsk(null);
  };

  return (
    <div class="screen">
      <header class="topbar"><h1 class="title">구단 운영</h1><div class="coins"><Coin /><span class="num">{won(save.coins)}</span></div></header>

      <div class="club-hero">
        <Crest size={52} />
        <div class="grow">
          <div class="h2">골든 유스 아카데미</div>
          <div class="muted small">아카데미 레벨 {save.academyLv} · 프로 진출 {pros}명{save.sellOn > 0 ? ` · 셀온 수익 ${won(save.sellOn)}` : ''}</div>
        </div>
      </div>

      <div class="sec-head"><h2>이적시장</h2><span class="muted small">제안은 2주 동안 유효</span></div>
      {save.offers.length === 0 ? (
        <div class="panel muted small">아직 들어온 제안이 없어요. 종합 50을 넘거나 16세가 넘은 선수에게 프로 구단의 제안이 와요.</div>
      ) : (
        <div class="col gap8">
          {save.offers.map((o) => {
            const p = save.players.find((x) => x.id === o.pid);
            if (!p) return null;
            return (
              <div key={o.id} class="offer">
                <div class="sq-card"><MiniCard p={p} photo={photos[p.id]} /></div>
                <div class="grow">
                  <div class="small muted">{o.club} · {TIER_NAME[o.tier]}</div>
                  <div class="sq-name">{p.name}</div>
                  <div class="muted tiny">{POSITIONS[p.pos].name} · {p.age}세 · 종합 {ovr(p)}</div>
                  <div class="row gap6 mt6"><Coin size={16} /><b class="num gold-num offer-fee">{won(o.fee)}</b><span class="muted tiny">{o.left === 1 ? '이번 주까지' : `${o.left}주 남음`}</span></div>
                </div>
                <div class="col gap6 offer-btns">
                  <button class="btn gold sm" onClick={() => setAsk(o.id)}>수락</button>
                  <button class="btn ghost sm" onClick={() => { rejectOffer(o.id); sfx.tap(); toast(`${p.name} 선수가 남게 돼서 기뻐해요`); }}>거절</button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div class="sec-head"><h2>시설</h2><span class="muted small">최대 {FAC_MAX}레벨</span></div>
      <div class="fac-grid">
        {keys.map((k) => {
          const F = FACILITIES[k], lv = save.fac[k], max = lv >= FAC_MAX, cost = facCost(lv);
          return (
            <div key={k} class="fac" style={{ '--fc': F.color } as any}>
              <div class="row between"><b>{F.name}</b><span class="num fac-lv">Lv.{lv}</span></div>
              <div class="fac-pips" aria-hidden="true">{Array.from({ length: FAC_MAX }, (_, i) => <i key={i} class={i < lv ? 'on' : ''} />)}</div>
              <div class="muted tiny">{F.desc}</div>
              <div class="tiny fac-eff">{F.effect(lv)}</div>
              {!max && <div class="tiny muted">다음: {F.effect(lv + 1)}</div>}
              <button class="btn sm fac-btn" disabled={max || save.coins < cost} onClick={() => up(k)}>
                {max ? '최고 레벨' : <><Coin size={14} /> {won(cost)}</>}
              </button>
            </div>
          );
        })}
      </div>

      <div class="sec-head"><h2>선수 몸값</h2></div>
      <div class="panel col gap6">
        {[...save.players].sort((a, b) => playerValue(b) - playerValue(a)).slice(0, 5).map((p) => (
          <button key={p.id} class="row between value-row" onClick={() => go({ name: 'player', id: p.id })}>
            <span>{p.name} <span class="muted tiny">{p.age}세 · 종합 {ovr(p)}</span></span>
            <span class="row gap6"><Coin size={14} /><span class="num">{won(playerValue(p))}</span></span>
          </button>
        ))}
        <p class="muted tiny">실제 제안 금액은 구단에 따라 조금씩 달라요.</p>
      </div>

      <button class="task mt8 fame-btn" onClick={() => go({ name: 'fame' })}>
        <span style={{ color: '#E9C46A' }}><IconTrophy size={22} /></span>
        <span class="grow">명예의 전당 · 졸업생 커리어</span>
        <span class="muted small">{save.alumni.length}명</span><IconChevron size={18} />
      </button>

      {offer && offerP && (
        <div class="sheet-bg" role="alertdialog" aria-modal="true" aria-labelledby="of-title">
          <div class="sheet small">
            <h2 id="of-title" class="h2">{offerP.name} 선수를 {offer.club}로 보낼까요?</h2>
            <p class="muted">이적료 <b class="gold-num">{won(offer.fee)}</b> 코인을 받아요. 선수는 명예의 전당에 올라가고, 나중에 더 큰 구단으로 옮기면 이적료의 15%를 셀온 수익으로 받아요.</p>
            {save.players.length <= MIN_SQUAD && <p class="warn small">선수단이 {MIN_SQUAD}명뿐이라 지금은 보낼 수 없어요. 먼저 스카우트로 선수를 데려오세요.</p>}
            <button class="btn gold" disabled={save.players.length <= MIN_SQUAD} onClick={sell}>이적 수락</button>
            <button class="btn ghost" onClick={() => setAsk(null)}>취소</button>
          </div>
        </div>
      )}
    </div>
  );
}

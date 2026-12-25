// 스카우트 보고서: 뒷면 카드 3장을 뒤집어 보고 한 명을 데려온다. 코인은 게임 안에서만 버는 재화다.
import { useState } from 'preact/hooks';
import { GRADES, POSITIONS, scoutOdds, SQUAD_MAX, TRAITS } from '../game/data';
import { ovr } from '../game/player';
import { go, openScout, passScout, recruit, SCOUT_COST, toast, useStore, weekKey } from '../game/store';
import { sfx } from '../game/sfx';
import { Coin, Crest } from '../ui/icons';
import { MiniCard } from '../ui/PlayerCard';

export function Scout() {
  const { save } = useStore();
  const [flipped, setFlipped] = useState<boolean[]>([false, false, false]);
  const [shaking, setShaking] = useState(-1);
  if (!save) return null;
  const free = save.scoutKey !== weekKey(save);
  const cands = save.scoutCands;
  const odds = scoutOdds(save.fac.scout);

  const open = (paid: boolean) => { if (openScout(paid)) { sfx.tap(); setFlipped([false, false, false]); } };
  const flip = (i: number) => {
    if (!cands || flipped[i] || shaking >= 0) return;
    const big = cands[i].grade === 'g' || cands[i].grade === 'd';
    const doFlip = () => { setShaking(-1); setFlipped((f) => f.map((v, j) => (j === i ? true : v))); sfx.flip(big); if (big) setTimeout(sfx.sparkle, 380); };
    if (big) { setShaking(i); sfx.shake(); setTimeout(doFlip, 620); } else doFlip();
  };
  const take = (i: number) => { const n = cands![i].name; if (recruit(i)) { sfx.reward(); toast(`${n} 영입! 선수단에서 얼굴을 넣어 보세요`); go({ name: 'squad' }); } };

  return (
    <div class="screen">
      <header class="topbar"><h1 class="title">스카우트</h1><div class="coins"><Coin /><span class="num">{save.coins.toLocaleString('ko-KR')}</span></div></header>
      {!cands ? (
        <>
          <div class="scout-hero">
            <Crest size={64} />
            <h2 class="h2">유망주 스카우트 보고서</h2>
            <p class="muted small center">스카우트가 찾아온 유망주 3명 중 한 명을 데려올 수 있어요.<br />선수단 {save.players.length}/{SQUAD_MAX}명</p>
          </div>
          <button class="btn gold" disabled={!free} onClick={() => open(false)}>{free ? '이번 주 무료 보고서 열기' : '무료 보고서는 다음 주에 와요'}</button>
          <button class="btn ghost" disabled={save.coins < SCOUT_COST} onClick={() => open(true)}><Coin size={16} /> {SCOUT_COST} 코인으로 추가 보고서</button>
          <div class="panel odds">
            <div class="label">등급별 등장 확률 · 스카우트망 Lv.{save.fac.scout}</div>
            <div class="row between small"><span style={{ color: '#C68A55' }}>브론즈 {odds.b}%</span><span style={{ color: '#C3CBD6' }}>실버 {odds.s}%</span><span style={{ color: '#DDB255' }}>골드 {odds.g}%</span><span style={{ color: '#7FD8F5' }}>다이아 {odds.d}%</span></div>
            <p class="muted tiny">보고서 한 장에 골드 이상이 없으면 일정 확률로 골드 한 명이 섞여요. 코인은 게임 안에서만 얻을 수 있고 돈으로 살 수 없어요.</p>
          </div>
        </>
      ) : (
        <>
          <p class="lead center">카드를 눌러 뒤집어 보세요</p>
          <div class="scout-cards">
            {cands.map((p, i) => {
              const G = GRADES[p.grade];
              return (
                <div key={p.id} class="sc-slot">
                  <button class={`sc-card ${flipped[i] ? 'flip' : ''} ${shaking === i ? 'shake' : ''}`} onClick={() => flip(i)} aria-label={flipped[i] ? `${p.name} ${G.name}` : `${i + 1}번 카드 뒤집기`}>
                    <div class="sc-inner">
                      <div class="sc-face sc-back"><Crest size={40} /><span>터치</span></div>
                      <div class="sc-face sc-front"><MiniCard p={p} /></div>
                    </div>
                  </button>
                  {flipped[i] && (
                    <div class="sc-info">
                      <b>{p.name}</b>
                      <span class="muted tiny">{G.name} · {POSITIONS[p.pos].name}<br />{p.age}세</span>
                      <span class="tiny" style={{ color: TRAITS[p.trait].color }}>{TRAITS[p.trait].name}</span>
                      <span class="tiny">잠재력 {'★'.repeat(p.known)}{p.known < p.pot ? '?' : ''} · 종합 {ovr(p)}</span>
                      <button class="btn gold sm" onClick={() => take(i)}>영입</button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          {flipped.every(Boolean) && <button class="btn ghost" onClick={() => { passScout(); sfx.tap(); }}>이번엔 아무도 데려오지 않기</button>}
        </>
      )}
    </div>
  );
}

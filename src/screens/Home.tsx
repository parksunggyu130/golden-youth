import { TRAITS, GRADES } from '../game/data';
import { ovr } from '../game/player';
import { rankOf, pts, US } from '../game/league';
import { advanceWeek, drillDone, go, thisFixture, useStore, weekKey } from '../game/store';
import { sfx } from '../game/sfx';
import { Coin, Crest, IconCalendar, IconChevron, IconGear, IconStar, IconCamera, IconMarket } from '../ui/icons';
import { MiniCard } from '../ui/PlayerCard';

export function Home() {
  const { save, photos } = useStore();
  if (!save) return null;
  const ace = [...save.players].sort((a, b) => ovr(b) - ovr(a))[0];
  const fx = thisFixture(save);
  const us = save.teams.find((t) => t.id === US)!;
  const rank = rankOf(save.teams);
  const scoutFree = save.scoutKey !== weekKey(save) || !!save.scoutCands;
  const noPhoto = save.players.filter((p) => !photos[p.id]).length;

  const stageTask = save.stage === 'plan'
    ? { t: '주간 훈련 계획 짜기', s: '월~금', c: '#E9C46A', on: () => go({ name: 'week' }) }
    : save.stage === 'match'
      ? { t: `토요일 경기: ${fx?.opp.name ?? ''}`, s: '경기 준비', c: '#FF5A5F', on: () => go({ name: 'match' }) }
      : { t: save.week >= 14 ? '시즌 마무리하기' : '다음 주로 넘어가기', s: '경기 끝', c: '#3DDC97', on: () => { sfx.tap(); go(advanceWeek() ? { name: 'season' } : { name: 'home' }); } };

  return (
    <div class="screen">
      <header class="topbar">
        <div class="brand">
          <Crest size={34} />
          <div>
            <div class="brand-name">골든 유스 아카데미</div>
            <div class="brand-sub">시즌 {save.season} · {save.week}라운드 · {rank}위</div>
          </div>
        </div>
        <div class="row gap8">
          <div class="coins"><Coin /><span class="num">{save.coins.toLocaleString('ko-KR')}</span></div>
          <button class="icon-btn" aria-label="설정" onClick={() => go({ name: 'settings' })}><IconGear /></button>
        </div>
      </header>

      <button class="match-hero" aria-label="이번 주 경기" onClick={stageTask.on}>
        <div class="beam l" /><div class="beam r" />
        <div class="pitch"><div class="pitch-line" /><div class="pitch-circle" /><div class="pitch-mid" /></div>
        <div class="mh-top"><span>유스 리그 {save.week}라운드 · {fx?.home ? '홈' : '원정'}</span><span class="num dday">{save.stage === 'done' ? '경기 끝' : '이번 주 토요일'}</span></div>
        <div class="mh-teams">
          <div class="team"><Crest size={62} /><span>골든 유스</span></div>
          <div class="vs">
            {save.stage === 'done' && save.lastMatch ? <div class="num">{save.lastMatch.us}:{save.lastMatch.them}</div> : <div class="num">VS</div>}
          </div>
          <div class="team"><Crest size={62} variant="silver" /><span>{fx?.opp.name}</span></div>
        </div>
      </button>
      <button class="league-strip" onClick={() => go({ name: 'league' })}>
        <span><b>{rank}위</b> · 승점 {pts(us)} · {us.w}승 {us.d}무 {us.l}패</span><span class="muted small row gap6">순위표 <IconChevron size={16} /></span>
      </button>

      <div class="sec-head"><h2>이번 주 할 일</h2></div>
      <div class="tasks">
        <button class="task main" onClick={stageTask.on}><span style={{ color: stageTask.c }}><IconCalendar size={22} /></span><span class="grow">{stageTask.t}</span><span class="muted small">{stageTask.s}</span><IconChevron size={18} /></button>
        {save.offers.length > 0 && <button class="task" onClick={() => go({ name: 'club' })}><span style={{ color: '#E9C46A' }}><IconMarket size={22} /></span><span class="grow">프로 구단 이적 제안</span><span class="pill gold-bg">{save.offers.length}건</span></button>}
        {!drillDone(save) && save.stage !== 'done' && <button class="task" onClick={() => go({ name: 'drill' })}><span style={{ color: '#FF5A5F' }}><IconStar size={22} /></span><span class="grow">슈팅 특훈 (주 1회)</span><span class="muted small">미니게임</span></button>}
        {scoutFree && <button class="task" onClick={() => go({ name: 'scout' })}><span style={{ color: '#7FD8F5' }}><IconStar size={22} /></span><span class="grow">새 유망주 스카우트 보고서</span><span class="pill cyan">도착</span></button>}
        {noPhoto > 0 && <button class="task" onClick={() => go({ name: 'squad' })}><span style={{ color: '#3DDC97' }}><IconCamera size={22} /></span><span class="grow">선수 카드에 우리 가족 얼굴 넣기</span><span class="muted small">{noPhoto}명 남음</span></button>}
      </div>

      <div class="sec-head"><h2>에이스</h2><span class="muted">선수단 {save.players.length}명</span></div>
      <button class="ace" onClick={() => go({ name: 'player', id: ace.id })}>
        <div class="ace-card"><MiniCard p={ace} photo={photos[ace.id]} /></div>
        <div class="grow">
          <div class="ace-name">{ace.name}</div>
          <div class="muted small">{ace.age}세 · {GRADES[ace.grade].name} · 종합 {ovr(ace)}</div>
          <div class="row gap6 wrap mt8">
            <span class="tag" style={{ color: TRAITS[ace.trait].color }}>{TRAITS[ace.trait].name}</span>
            {ace.inj && <span class="tag" style={{ color: '#FF5A5F' }}>부상</span>}
          </div>
        </div>
        <IconChevron size={20} />
      </button>
    </div>
  );
}

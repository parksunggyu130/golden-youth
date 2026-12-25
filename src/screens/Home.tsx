import { LEAGUE_TEAMS, TRAITS, GRADES } from '../game/data';
import { ovr } from '../game/player';
import { go, useStore } from '../game/store';
import { Coin, Crest, IconCalendar, IconChevron, IconGear, IconStar, IconMarket } from '../ui/icons';
import { MiniCard } from '../ui/PlayerCard';

export function Home() {
  const { save, photos } = useStore();
  if (!save) return null;
  const ace = [...save.players].sort((a, b) => ovr(b) - ovr(a))[0];
  const opp = LEAGUE_TEAMS[(save.week - 1) % LEAGUE_TEAMS.length];

  return (
    <div class="screen">
      <header class="topbar">
        <div class="brand">
          <Crest size={34} />
          <div>
            <div class="brand-name">골든 유스 아카데미</div>
            <div class="brand-sub">시즌 {save.season} · {save.week}주차 · Lv.{save.academyLv}</div>
          </div>
        </div>
        <div class="row gap8">
          <div class="coins"><Coin /><span class="num">{save.coins.toLocaleString('ko-KR')}</span></div>
          <button class="icon-btn" aria-label="설정" onClick={() => go({ name: 'settings' })}><IconGear /></button>
        </div>
      </header>

      <section class="match-hero" aria-label="다음 경기">
        <div class="beam l" /><div class="beam r" />
        <div class="pitch"><div class="pitch-line" /><div class="pitch-circle" /><div class="pitch-mid" /></div>
        <div class="mh-top"><span>유스 리그 {save.week}라운드</span><span class="num dday">이번 주 토요일</span></div>
        <div class="mh-teams">
          <div class="team"><Crest size={62} /><span>골든 유스</span></div>
          <div class="vs"><div class="num">VS</div></div>
          <div class="team"><Crest size={62} variant="silver" /><span>{opp}</span></div>
        </div>
      </section>

      <div class="sec-head"><h2>에이스</h2><span class="muted">선수단 {save.players.length}명</span></div>
      <button class="ace" onClick={() => go({ name: 'player', id: ace.id })}>
        <div class="ace-card"><MiniCard p={ace} photo={photos[ace.id]} /></div>
        <div class="grow">
          <div class="ace-name">{ace.name}</div>
          <div class="muted small">{ace.age}세 · {GRADES[ace.grade].name}</div>
          <div class="row gap6 wrap mt8">
            <span class="tag" style={{ color: TRAITS[ace.trait].color }}>{TRAITS[ace.trait].name}</span>
            {!photos[ace.id] && <span class="tag" style={{ color: '#E9C46A' }}>얼굴 사진 넣기 가능</span>}
          </div>
        </div>
        <IconChevron size={20} />
      </button>

      <div class="sec-head"><h2>오늘 할 일</h2></div>
      <div class="tasks">
        <button class="task" onClick={() => go({ name: 'soon', title: '주간 훈련 계획' })}><span style={{ color: '#E9C46A' }}><IconCalendar size={22} /></span><span class="grow">주간 훈련 계획 짜기</span><span class="num muted">0/5</span></button>
        <button class="task" onClick={() => go({ name: 'soon', title: '스카우트' })}><span style={{ color: '#7FD8F5' }}><IconStar size={22} /></span><span class="grow">새 유망주 스카우트 보고서</span><span class="pill cyan">도착</span></button>
        <button class="task" onClick={() => go({ name: 'squad' })}><span style={{ color: '#3DDC97' }}><IconMarket size={22} /></span><span class="grow">선수 카드에 우리 가족 얼굴 넣기</span><IconChevron size={18} /></button>
      </div>
    </div>
  );
}

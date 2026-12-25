import { go, useStore } from '../game/store';
import { Crest } from '../ui/icons';

export function Season() {
  const { save } = useStore();
  const S = save?.lastSeason;
  if (!save || !S) return <div class="screen soon"><button class="btn gold" onClick={() => go({ name: 'home' })}>홈으로</button></div>;
  return (
    <div class="screen season">
      <Crest size={72} />
      <h1 class="title">시즌 {S.season} 종료</h1>
      <div class="season-rank"><span class="num">{S.rank}</span><small>위</small></div>
      <div class="panel">
        <div class="row between"><span>순위 상금</span><b class="num gold-num">+{S.prize.toLocaleString('ko-KR')}</b></div>
      </div>
      {S.graduates.length > 0 && (
        <div class="panel">
          <div class="label">졸업한 선수 (19세)</div>
          {S.graduates.map((g) => <div key={g.name} class="row between"><span>{g.name}</span><span class="muted">종합 {g.ovr}</span></div>)}
          <p class="muted tiny mt8">졸업생은 명예의 전당에 기록돼요. 프로 커리어는 다음 업데이트에서 볼 수 있어요.</p>
        </div>
      )}
      {S.joined.length > 0 && (
        <div class="panel"><div class="label">유스 입단 테스트 합격</div><p class="small">{S.joined.join(', ')} 선수가 새로 들어왔어요.</p></div>
      )}
      <p class="muted small center">모든 선수가 한 살 더 먹었어요. 시즌 {save.season}이 시작됩니다!</p>
      <button class="btn gold" onClick={() => go({ name: 'home' })}>새 시즌 시작</button>
    </div>
  );
}

import { pts, table, US } from '../game/league';
import { go, useStore } from '../game/store';
import { IconBack } from '../ui/icons';

export function League() {
  const { save } = useStore();
  if (!save) return null;
  const rows = table(save.teams);
  const name = (id: string) => save.teams.find((t) => t.id === id)?.name ?? '';
  const ours = save.fixtures.map((rd, i) => ({ i, f: rd.find((x) => x.h === US || x.a === US)! }));
  return (
    <div class="screen">
      <header class="topbar">
        <button class="icon-btn" aria-label="뒤로" onClick={() => go({ name: 'home' })}><IconBack /></button>
        <h1 class="title grow">유스 리그</h1>
        <span class="muted small">시즌 {save.season} · {save.week}/14라운드</span>
      </header>
      <div class="panel tbl-wrap">
        <table class="tbl">
          <thead><tr><th>순위</th><th class="l">팀</th><th>경기</th><th>승</th><th>무</th><th>패</th><th>득실</th><th>승점</th></tr></thead>
          <tbody>
            {rows.map((t, i) => (
              <tr key={t.id} class={t.id === US ? 'us' : ''}>
                <td class="num">{i + 1}</td><td class="l">{t.name}</td><td>{t.p}</td><td>{t.w}</td><td>{t.d}</td><td>{t.l}</td>
                <td>{t.gf - t.ga > 0 ? '+' : ''}{t.gf - t.ga}</td><td class="num b">{pts(t)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p class="muted tiny">시즌이 끝나면 순위에 따라 상금을 받아요. 1위 3,000 코인.</p>

      <div class="sec-head"><h2>우리 경기 일정</h2></div>
      <div class="fixtures">
        {ours.map(({ i, f }) => {
          const home = f.h === US, played = f.hs !== undefined;
          const us = home ? f.hs : f.as, them = home ? f.as : f.hs;
          const res = !played ? '' : us! > them! ? 'W' : us === them ? 'D' : 'L';
          return (
            <div key={i} class={`fx-row ${i + 1 === save.week ? 'now' : ''}`}>
              <span class="num fx-r">R{i + 1}</span>
              <span class="grow">{home ? '홈' : '원정'} · {name(home ? f.a : f.h)}</span>
              {played ? <span class={`fx-res ${res}`}><b class="num">{us} : {them}</b></span> : <span class="muted small">{i + 1 === save.week ? '이번 주' : '예정'}</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

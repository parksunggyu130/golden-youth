import { useEffect } from 'preact/hooks';
import { App as CapApp } from '@capacitor/app';
import { boot, getState, go, useStore } from './game/store';
import type { Screen } from './game/store';
import { Home } from './screens/Home';
import { Squad } from './screens/Squad';
import { PlayerDetail } from './screens/PlayerDetail';
import { Settings } from './screens/Settings';
import { Week } from './screens/Week';
import { Match } from './screens/Match';
import { League } from './screens/League';
import { Scout } from './screens/Scout';
import { Season } from './screens/Season';
import { Crest, CrestSGP, IconFacility, IconHome, IconScout, IconSquad, IconTrophy } from './ui/icons';

const TABS = [
  { key: 'home', label: '홈', Icon: IconHome },
  { key: 'squad', label: '선수단', Icon: IconSquad },
  { key: 'scout', label: '스카우트', Icon: IconScout },
  { key: 'league', label: '리그', Icon: IconTrophy },
  { key: 'club', label: '구단', Icon: IconFacility },
] as const;

function tabOf(s: Screen) {
  if (s.name === 'squad' || s.name === 'player') return 'squad';
  if (s.name === 'scout') return 'scout';
  if (s.name === 'league') return 'league';
  if (s.name === 'soon') return 'club';
  return 'home';
}

function Soon({ title }: { title: string }) {
  return (
    <div class="screen soon">
      <Crest size={56} />
      <h1 class="title">{title}</h1>
      <p class="muted center">시설, 이적시장, 명예의 전당이 곧 열려요.<br />다음 업데이트를 기다려 주세요.</p>
      <button class="btn ghost" onClick={() => go({ name: 'home' })}>홈으로</button>
    </div>
  );
}

export function App() {
  const st = useStore();
  useEffect(() => {
    boot();
    // 안드로이드 뒤로 가기 버튼: 홈이 아니면 홈으로, 홈이면 앱을 닫는다
    const h = CapApp.addListener('backButton', () => {
      const s = getState().screen;
      if (s.name === 'player') go({ name: 'squad' });
      else if (s.name === 'match' || s.name === 'week') return; // 경기·훈련 중에는 실수로 나가지 않게
      else if (s.name !== 'home') go({ name: 'home' });
      else CapApp.exitApp();
    });
    return () => { h.then((x) => x.remove()); };
  }, []);

  if (!st.ready) return <div class="splash"><CrestSGP size={140} /><h1>골든 유스</h1><p>YOUTH ACADEMY</p></div>;
  const s = st.screen;
  const tab = tabOf(s);

  return (
    <div class="app">
      <main>
        {s.name === 'home' && <Home />}
        {s.name === 'squad' && <Squad />}
        {s.name === 'player' && <PlayerDetail id={s.id} />}
        {s.name === 'settings' && <Settings />}
        {s.name === 'soon' && <Soon title={s.title} />}
        {s.name === 'week' && <Week />}
        {s.name === 'match' && <Match />}
        {s.name === 'league' && <League />}
        {s.name === 'scout' && <Scout />}
        {s.name === 'season' && <Season />}
      </main>
      <nav class={`tabbar ${s.name === 'match' ? 'hidden' : ''}`} aria-label="주 메뉴">
        {TABS.map(({ key, label, Icon }) => (
          <button key={key} class={tab === key ? 'on' : ''} aria-current={tab === key ? 'page' : undefined}
            onClick={() => go(key === 'club' ? { name: 'soon', title: '구단 운영' } : { name: key })}>
            <Icon size={24} /><span>{label}</span>
          </button>
        ))}
      </nav>
      <div class={`toast ${st.toast ? 'on' : ''}`} role="status" aria-live="polite">{st.toast}</div>
    </div>
  );
}

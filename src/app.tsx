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
import { Club } from './screens/Club';
import { AlumniDetail, Fame } from './screens/Fame';
import { Drill } from './screens/Drill';
import { Onboarding } from './screens/Onboarding';
import { CrestSGP, IconFacility, IconHome, IconScout, IconSquad, IconTrophy } from './ui/icons';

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
  if (s.name === 'club' || s.name === 'fame' || s.name === 'alumni') return 'club';
  return 'home';
}

export function App() {
  const st = useStore();
  useEffect(() => {
    boot();
    // 안드로이드 뒤로 가기 버튼: 홈이 아니면 홈으로, 홈이면 앱을 닫는다
    const h = CapApp.addListener('backButton', () => {
      const s = getState().screen;
      if (s.name === 'player') go({ name: 'squad' });
      else if (s.name === 'alumni') go({ name: 'fame' });
      else if (s.name === 'fame') go({ name: 'club' });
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
        {s.name === 'week' && <Week />}
        {s.name === 'match' && <Match />}
        {s.name === 'league' && <League />}
        {s.name === 'scout' && <Scout />}
        {s.name === 'season' && <Season />}
        {s.name === 'club' && <Club />}
        {s.name === 'fame' && <Fame />}
        {s.name === 'alumni' && <AlumniDetail id={s.id} />}
        {s.name === 'drill' && <Drill />}
      </main>
      <nav class={`tabbar ${s.name === 'match' || s.name === 'drill' ? 'hidden' : ''}`} aria-label="주 메뉴">
        {TABS.map(({ key, label, Icon }) => (
          <button key={key} class={tab === key ? 'on' : ''} aria-current={tab === key ? 'page' : undefined}
            onClick={() => go({ name: key })}>
            <Icon size={24} /><span>{label}</span>
          </button>
        ))}
      </nav>
      {st.save && !st.save.tutorial && <Onboarding />}
      <div class={`toast ${st.toast ? 'on' : ''}`} role="status" aria-live="polite">{st.toast}</div>
    </div>
  );
}

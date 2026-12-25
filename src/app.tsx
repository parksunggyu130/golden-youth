import { useEffect } from 'preact/hooks';
import { App as CapApp } from '@capacitor/app';
import { boot, getState, go, useStore } from './game/store';
import type { Screen } from './game/store';
import { Home } from './screens/Home';
import { Squad } from './screens/Squad';
import { PlayerDetail } from './screens/PlayerDetail';
import { Settings } from './screens/Settings';
import { Crest, CrestSGP, IconFacility, IconHome, IconMarket, IconScout, IconSquad } from './ui/icons';

const TABS = [
  { key: 'home', label: '홈', Icon: IconHome },
  { key: 'squad', label: '선수단', Icon: IconSquad },
  { key: 'scout', label: '스카우트', Icon: IconScout },
  { key: 'market', label: '이적시장', Icon: IconMarket },
  { key: 'facility', label: '시설', Icon: IconFacility },
] as const;

function tabOf(s: Screen) {
  if (s.name === 'home' || s.name === 'settings') return 'home';
  if (s.name === 'squad' || s.name === 'player') return 'squad';
  if (s.name === 'soon') return s.title === '스카우트' ? 'scout' : s.title === '이적시장' ? 'market' : s.title === '시설' ? 'facility' : 'home';
  return 'home';
}

function Soon({ title }: { title: string }) {
  return (
    <div class="screen soon">
      <Crest size={56} />
      <h1 class="title">{title}</h1>
      <p class="muted center">2단계 빌드에서 열려요.<br />체험판의 기능을 정식 버전으로 옮기는 중이에요.</p>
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
      </main>
      <nav class="tabbar" aria-label="주 메뉴">
        {TABS.map(({ key, label, Icon }) => (
          <button key={key} class={tab === key ? 'on' : ''} aria-current={tab === key ? 'page' : undefined}
            onClick={() => go(key === 'home' ? { name: 'home' } : key === 'squad' ? { name: 'squad' } : { name: 'soon', title: label })}>
            <Icon size={24} /><span>{label}</span>
          </button>
        ))}
      </nav>
      <div class={`toast ${st.toast ? 'on' : ''}`} role="status" aria-live="polite">{st.toast}</div>
    </div>
  );
}

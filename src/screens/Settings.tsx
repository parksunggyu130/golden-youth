import { useState } from 'preact/hooks';
import { go, removeAllPhotos, resetGame, setSetting, setTutorial, toast, useStore } from '../game/store';
import { IconBack, IconLock } from '../ui/icons';

export function Settings() {
  const { save, photos } = useStore();
  const [ask, setAsk] = useState<null | 'photos' | 'reset'>(null);
  if (!save) return null;
  const n = Object.keys(photos).length;

  const confirm = async () => {
    if (ask === 'photos') { await removeAllPhotos(); toast('사진을 모두 지웠어요'); }
    if (ask === 'reset') { await resetGame(); toast('새 게임을 시작했어요'); }
    setAsk(null);
  };

  return (
    <div class="screen">
      <header class="topbar">
        <button class="icon-btn" aria-label="뒤로" onClick={() => go({ name: 'home' })}><IconBack /></button>
        <h1 class="title grow">설정</h1>
      </header>

      <section class="panel privacy-panel">
        <div class="row gap8"><span style={{ color: '#3DDC97' }}><IconLock size={22} /></span><h2 class="h2">선수 사진과 개인정보</h2></div>
        <ul class="plain">
          <li>사진은 <b>이 폰의 앱 전용 공간</b>에만 저장돼요. 갤러리나 다른 앱에서는 보이지 않아요.</li>
          <li>사진을 인터넷으로 보내는 기능은 앱에 없어요. 회사 서버도 쓰지 않아요.</li>
          <li>구글 드라이브 자동 백업과 새 폰으로 옮기기에서도 사진은 빠져요.</li>
          <li>앱을 지우면 사진도 함께 지워져요.</li>
        </ul>
        <div class="row between mt8"><span class="muted">저장된 사진 {n}장</span></div>
        <button class="btn danger" disabled={n === 0} onClick={() => setAsk('photos')}>사진 전체 삭제</button>
      </section>

      <section class="panel">
        <label class="switch-row"><span>소리</span><input type="checkbox" checked={save.settings.sound} onChange={(e) => setSetting('sound', (e.target as HTMLInputElement).checked)} /></label>
        <label class="switch-row"><span>진동</span><input type="checkbox" checked={save.settings.vibrate} onChange={(e) => setSetting('vibrate', (e.target as HTMLInputElement).checked)} /></label>
      </section>

      <section class="panel">
        <button class="btn ghost" onClick={() => setTutorial(false)}>게임 방법 다시 보기</button>
        <button class="btn ghost" onClick={() => setAsk('reset')}>게임 처음부터 다시 하기</button>
        <p class="muted tiny center mt8">골든 유스 0.3.0 · 2단계 빌드 (2차)</p>
      </section>

      {ask && (
        <div class="sheet-bg" role="alertdialog" aria-modal="true" aria-labelledby="cf-title">
          <div class="sheet small">
            <h2 id="cf-title" class="h2">{ask === 'photos' ? '사진을 모두 지울까요?' : '처음부터 다시 할까요?'}</h2>
            <p class="muted">{ask === 'photos' ? '지운 사진은 되살릴 수 없어요. 선수 카드는 실루엣으로 돌아가요.' : '선수단, 코인, 사진이 모두 지워지고 되살릴 수 없어요.'}</p>
            <button class="btn danger" onClick={confirm}>{ask === 'photos' ? '모두 지우기' : '다시 시작'}</button>
            <button class="btn ghost" onClick={() => setAsk(null)}>취소</button>
          </div>
        </div>
      )}
    </div>
  );
}

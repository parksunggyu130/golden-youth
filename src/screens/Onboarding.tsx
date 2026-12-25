// 처음 실행할 때 보여 주는 4장짜리 안내. 설정에서 다시 볼 수 있다.
import { useState } from 'preact/hooks';
import { setTutorial } from '../game/store';
import { sfx } from '../game/sfx';
import { CrestSGP, IconCalendar, IconCamera, IconTrophy } from '../ui/icons';

const PAGES = [
  { icon: <CrestSGP size={96} />, t: '감독님, 환영합니다', d: '골든 유스 아카데미의 새 감독이 되셨어요. 14~18세 유망주를 키워 프로 무대로 보내는 게 목표예요.' },
  { icon: <IconCalendar size={64} />, t: '한 주는 이렇게 흘러가요', d: '월~금 훈련 계획을 짜고, 수요일 사건에서 선택하고, 토요일 리그 경기에서 결정적 순간을 골라요. 너무 무리하면 다쳐요!' },
  { icon: <IconCamera size={64} />, t: '우리 아이 얼굴을 카드에', d: '선수 카드에 자녀나 본인 얼굴을 넣을 수 있어요. 사진은 이 폰에만 저장되고 어디로도 보내지 않아요.' },
  { icon: <IconTrophy size={64} />, t: '키워서 프로로', d: '구단 탭에서 시설을 올리고, 프로 구단의 이적 제안을 받아 보세요. 졸업생은 명예의 전당에서 커리어를 이어가요.' },
];

export function Onboarding() {
  const [i, setI] = useState(0);
  const P = PAGES[i];
  const last = i === PAGES.length - 1;
  const next = () => { sfx.tap(); if (last) setTutorial(true); else setI(i + 1); };
  return (
    <div class="onb" role="dialog" aria-modal="true" aria-labelledby="onb-t">
      <button class="onb-skip small muted" onClick={() => setTutorial(true)}>건너뛰기</button>
      <div class="onb-body" key={i}>
        <div class="onb-icon">{P.icon}</div>
        <h1 id="onb-t" class="title">{P.t}</h1>
        <p class="muted">{P.d}</p>
      </div>
      <div class="onb-dots" aria-hidden="true">{PAGES.map((_, j) => <i key={j} class={j === i ? 'on' : ''} />)}</div>
      <button class="btn gold" onClick={next}>{last ? '시작하기' : '다음'}</button>
      {i > 0 && <button class="btn ghost" onClick={() => setI(i - 1)}>이전</button>}
    </div>
  );
}

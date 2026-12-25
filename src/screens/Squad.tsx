import { POSITIONS, TRAITS } from '../game/data';
import { ovr } from '../game/player';
import { go, useStore } from '../game/store';
import { MiniCard } from '../ui/PlayerCard';
import { IconChevron } from '../ui/icons';

const ORDER = ['FW', 'WG', 'MF', 'DF', 'GK'];

export function Squad() {
  const { save, photos } = useStore();
  if (!save) return null;
  const list = [...save.players].sort((a, b) => ORDER.indexOf(a.pos) - ORDER.indexOf(b.pos) || ovr(b) - ovr(a));
  return (
    <div class="screen">
      <header class="topbar"><h1 class="title">선수단</h1><span class="muted">{list.length}명</span></header>
      <p class="lead">선수를 눌러 카드를 보고, 얼굴 사진을 넣어 보세요.</p>
      <div class="squad">
        {list.map((p) => (
          <button key={p.id} class="sq-row" onClick={() => go({ name: 'player', id: p.id })}>
            <div class="sq-card"><MiniCard p={p} photo={photos[p.id]} /></div>
            <div class="grow">
              <div class="sq-name">{p.name}</div>
              <div class="muted small">{POSITIONS[p.pos].name} · {p.age}세</div>
              <span class="tag mt6" style={{ color: TRAITS[p.trait].color }}>{TRAITS[p.trait].name}</span>
            </div>
            <div class="num sq-ovr">{ovr(p)}</div>
            <IconChevron size={18} />
          </button>
        ))}
      </div>
    </div>
  );
}

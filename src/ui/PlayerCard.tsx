import { GRADES, STATS } from '../game/data';
import { ovr } from '../game/player';
import type { Player } from '../game/player';

// 사진이 없을 때 쓰는 실루엣 초상
function Silhouette({ dark, light }: { dark: string; light: string }) {
  const id = `sil-${dark.slice(1)}`;
  return (
    <svg class="sil" viewBox="0 0 120 140" aria-hidden="true">
      <defs><linearGradient id={id} x1="0.2" y1="0" x2="0.9" y2="1"><stop offset="0" stop-color={light} /><stop offset="1" stop-color={dark} /></linearGradient></defs>
      <path d="M6 140 C10 106 32 95 60 93 C88 95 110 106 114 140 Z" fill={`url(#${id})`} />
      <path d="M44 96 L60 112 L76 96" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="3" />
      <rect x="50" y="74" width="20" height="24" rx="8" fill={`url(#${id})`} />
      <ellipse cx="60" cy="56" rx="25" ry="29" fill={`url(#${id})`} />
      <path d="M36 50 C38 30 50 24 62 24 C76 24 86 32 85 50 C80 40 72 37 60 37 C48 37 41 41 36 50 Z" fill={dark} />
    </svg>
  );
}

const SIL: Record<string, [string, string]> = { b: ['#5E3816', '#9A6436'], s: ['#3B4556', '#6E7A8C'], g: ['#4E3809', '#9A7426'], d: ['#0E3250', '#2E6E93'] };

/** 큰 선수 카드. 폭은 부모가 정하고, 글자는 카드 폭에 맞춰 커진다. */
export function PlayerCard({ p, photo }: { p: Player; photo?: string }) {
  const G = GRADES[p.grade];
  const [dark, light] = SIL[p.grade];
  return (
    <div class="pc" style={{ background: G.card, color: G.ink, '--sub': G.sub } as any} role="img" aria-label={`${p.name} ${G.name} 카드, 종합 ${ovr(p)}`}>
      <div class="pc-frame" />
      <div class={`pc-portrait ${photo ? 'photo' : ''}`}>{photo ? <img src={photo} alt="" /> : <Silhouette dark={dark} light={light} />}</div>
      <div class="pc-sheen" />
      <div class="pc-top">
        <div class="num pc-ovr">{ovr(p)}</div>
        <div class="num pc-pos">{p.pos}</div>
        <div class="pc-grade">{G.name}</div>
      </div>
      <div class="pc-bottom">
        <div class="pc-name">{p.name}</div>
        <div class="pc-rule" />
        <div class="pc-stats">
          {STATS.map((k) => (
            <div key={k}><div class="num">{p.stats[k]}</div><small>{k}</small></div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** 목록용 작은 카드 */
export function MiniCard({ p, photo }: { p: Player; photo?: string }) {
  const G = GRADES[p.grade];
  const [dark, light] = SIL[p.grade];
  return (
    <div class="mc" style={{ background: G.card, color: G.ink }} aria-hidden="true">
      <div class={`mc-portrait ${photo ? 'photo' : ''}`}>{photo ? <img src={photo} alt="" /> : <Silhouette dark={dark} light={light} />}</div>
      <div class="pc-sheen" />
      <div class="num mc-ovr">{ovr(p)}</div>
      <div class="num mc-pos">{p.pos}</div>
    </div>
  );
}

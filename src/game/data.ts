// 게임 고정 데이터. 실제 구단·선수 이름은 쓰지 않는다.

export const STATS = ['속도', '슈팅', '패스', '드리블', '체력'] as const;
export type StatKey = (typeof STATS)[number];

export type Grade = 'b' | 's' | 'g' | 'd';
export const GRADES: Record<Grade, { name: string; pot: [number, number]; base: [number, number]; card: string; ink: string; sub: string; glow: string }> = {
  b: { name: '브론즈', pot: [1, 2], base: [34, 46], card: 'linear-gradient(155deg,#F2CFA6 0%,#C68A55 45%,#7E4E26 100%)', ink: '#3A1F0A', sub: '#5E3816', glow: 'rgba(198,138,85,.25)' },
  s: { name: '실버', pot: [2, 3], base: [40, 52], card: 'linear-gradient(155deg,#F7F9FC 0%,#C3CBD6 45%,#7D8796 100%)', ink: '#1E2530', sub: '#3B4556', glow: 'rgba(195,203,214,.22)' },
  g: { name: '골드', pot: [3, 4], base: [46, 58], card: 'linear-gradient(155deg,#F8E3A0 0%,#DDB255 42%,#A57A24 100%)', ink: '#2A1E05', sub: '#5A4210', glow: 'rgba(233,196,106,.28)' },
  d: { name: '다이아', pot: [5, 5], base: [52, 64], card: 'linear-gradient(155deg,#F4FDFF 0%,#A6E6F8 38%,#4A9CC6 100%)', ink: '#0A2238', sub: '#1E4E6B', glow: 'rgba(127,216,245,.35)' },
};

export type PosKey = 'FW' | 'WG' | 'MF' | 'DF' | 'GK';
export const POSITIONS: Record<PosKey, { name: string; w: number[] }> = {
  FW: { name: '공격수', w: [1.1, 1.22, 0.85, 1, 0.92] },
  WG: { name: '윙어', w: [1.25, 1, 0.9, 1.15, 0.9] },
  MF: { name: '미드필더', w: [0.95, 1.02, 1.2, 1.1, 0.92] },
  DF: { name: '수비수', w: [1.02, 0.8, 1.05, 0.85, 1.2] },
  GK: { name: '골키퍼', w: [0.85, 0.7, 1, 0.7, 1.15] },
};

export type TraitKey = 'lazy' | 'hard' | 'glass' | 'leader';
export const TRAITS: Record<TraitKey, { name: string; grow: number; fat: number; color: string; desc: string }> = {
  lazy: { name: '게으른 천재', grow: 1.3, fat: 1.15, color: '#E9C46A', desc: '재능은 최고! 대신 쉽게 지쳐요' },
  hard: { name: '노력파', grow: 1, fat: 0.8, color: '#3DDC97', desc: '덜 지치고 꾸준히 성장해요' },
  glass: { name: '유리 멘탈', grow: 1.1, fat: 1, color: '#7FD8F5', desc: '기분에 따라 경기력이 크게 흔들려요' },
  leader: { name: '리더형', grow: 1.05, fat: 1, color: '#C7D0DB', desc: '큰 경기에서 더 힘을 내요' },
};
export const SUB_TRAITS = ['자존심 강함', '승부욕', '낙천적', '수줍음', '고집쟁이'];

export const SURNAMES = '김이박최정강조윤장한서오류신'.split('');
export const SYLLABLES = '도윤민준서현우진하람결온건율찬호태성재빈'.split('');

export const LEAGUE_TEAMS = ['은빛 FC', '레드 FC', '블루 이글스 U17', '스톰 시티 유스', '그린 웨일즈', '아이언 FC 유스', '썬더 아카데미'];

// 주간 훈련 종류. fat은 하루 피로 변화, stat은 오르는 능력치
export type TrainKey = '슈팅' | '패스' | '드리블' | '속도' | '체력' | '전술' | '휴식';
export const TRAIN: Record<TrainKey, { color: string; fat: number; stat?: StatKey; level: string }> = {
  슈팅: { color: '#FF5A5F', fat: 22, stat: '슈팅', level: '고강도' },
  드리블: { color: '#FF5A5F', fat: 20, stat: '드리블', level: '고강도' },
  속도: { color: '#FF5A5F', fat: 22, stat: '속도', level: '고강도' },
  체력: { color: '#FF5A5F', fat: 24, stat: '체력', level: '고강도' },
  패스: { color: '#E9C46A', fat: 15, stat: '패스', level: '보통' },
  전술: { color: '#E9C46A', fat: 10, level: '보통' },
  휴식: { color: '#3DDC97', fat: -25, level: '휴식' },
};
export const TRAIN_CYCLE: TrainKey[] = ['슈팅', '패스', '드리블', '속도', '체력', '전술', '휴식'];
export const DAYS = ['월', '화', '수', '목', '금'];

export type TacKey = 'atk' | 'bal' | 'def';
export const TACTICS: Record<TacKey, { name: string; desc: string; a: number; risk: number }> = {
  atk: { name: '공격적', desc: '득점 ▲ 실점 ▲', a: 0.06, risk: 1.35 },
  bal: { name: '균형', desc: '기본', a: 0, risk: 1 },
  def: { name: '수비적', desc: '득점 ▼ 실점 ▼', a: -0.06, risk: 0.6 },
};

export const SEASON_PRIZE = [3000, 2000, 1500, 1100, 800, 600, 450, 300];
export const SQUAD_MAX = 12;

// 구단 시설. 레벨 1~5, 코인으로 올린다
export type FacKey = 'train' | 'med' | 'scout' | 'dorm';
export const FACILITIES: Record<FacKey, { name: string; desc: string; color: string; effect: (lv: number) => string }> = {
  train: { name: '훈련장', desc: '훈련할 때 능력치가 더 잘 올라요', color: '#E9C46A', effect: (lv) => (lv === 1 ? '기본 훈련 효과' : `훈련 성장 +${(lv - 1) * 8}%`) },
  med: { name: '의무실', desc: '부상이 줄고 더 빨리 나아요', color: '#3DDC97', effect: (lv) => (lv === 1 ? '주간 회복 60%' : `부상 위험 -${(lv - 1) * 15}% · 회복 ${60 + (lv - 1) * 10}%`) },
  scout: { name: '스카우트망', desc: '보고서에 좋은 선수가 더 자주 나와요', color: '#7FD8F5', effect: (lv) => { const o = scoutOdds(lv); return `골드 ${o.g}% · 다이아 ${o.d}%`; } },
  dorm: { name: '기숙사', desc: '주말에 더 푹 쉬고 기분이 좋아져요', color: '#C7D0DB', effect: (lv) => (lv === 1 ? '기본 휴식' : `피로 회복 +${(lv - 1) * 5} · 기분 +${(lv - 1) * 2}`) },
};
export const FAC_MAX = 5;
export const facCost = (lv: number) => [0, 1500, 3000, 5500, 9000][lv] ?? 0; // lv → lv+1 비용

/** 스카우트망 레벨별 등급 확률(%). 화면에 그대로 공개한다 */
export function scoutOdds(lv: number) {
  const d = 8 + (lv - 1) * 1.5, g = 17 + (lv - 1) * 3, s = 30, b = 100 - d - g - s;
  return { b: Math.round(b), s, g: Math.round(g), d: Math.round(d * 10) / 10 };
}

// 가상의 프로 구단. 실제 구단 이름은 쓰지 않는다. tier: 0 하부 ~ 3 해외 명문
export const PRO_CLUBS: { name: string; tier: number }[] = [
  { name: '해안 시티', tier: 0 }, { name: '북부 유나이티드', tier: 0 }, { name: '고원 FC', tier: 0 },
  { name: '로열 하버', tier: 1 }, { name: '메트로 FC', tier: 1 }, { name: '스틸 시티', tier: 1 },
  { name: '캐피털 스타즈', tier: 2 }, { name: '오션 레인저스', tier: 2 },
  { name: '엘 솔 CF', tier: 3 }, { name: '노르트 베르크', tier: 3 }, { name: '알비온 로열', tier: 3 },
];
export const TIER_NAME = ['프로 2부 리그', '프로 1부 리그', '1부 명문', '해외 명문'];

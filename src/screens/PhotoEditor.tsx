// 선수 얼굴 사진 편집기. 사진은 이 폰 안에서만 잘라서 앱 전용 폴더에 저장한다.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Player } from '../game/player';
import { cleanName } from '../game/player';
import { removePlayerPhoto, setPlayerPhoto, toast } from '../game/store';
import { IconCamera, IconClose } from '../ui/icons';

type Tone = 'none' | 'card' | 'mono';
const TONE_CSS: Record<Tone, string> = { none: '', card: 'grayscale(1) sepia(.85) saturate(1.7) brightness(1.03)', mono: 'grayscale(1) contrast(1.05)' };
const W = 540; // 편집 캔버스 크기 (세로로 조금 긴 카드 비율 3:4)
const H = 720;
// 얼굴 동그라미: 지름은 편집 화면 폭의 68%, 중심은 위에서 38% (index.css의 .pe-guide와 같은 값)
const CIRCLE = { d: 0.68, cy: 0.38 };

export function PhotoEditor({ p, photo, onClose }: { p: Player; photo?: string; onClose: () => void }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [off, setOff] = useState({ x: 0, y: 0 });
  const [tone, setTone] = useState<Tone>('card');
  const [name, setName] = useState(p.name);
  const [busy, setBusy] = useState(false);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const urlRef = useRef<string | null>(null);

  useEffect(() => () => { if (urlRef.current) URL.revokeObjectURL(urlRef.current); }, []);

  const paint = (c: HTMLCanvasElement, w: number, h: number) => {
    if (!img) return;
    const x = c.getContext('2d')!;
    const k = w / W;
    const sc = Math.max(w / img.width, h / img.height) * zoom;
    x.fillStyle = '#151B26';
    x.fillRect(0, 0, w, h);
    x.drawImage(img, w / 2 + off.x * k - (img.width * sc) / 2, h / 2 + off.y * k - (img.height * sc) / 2, img.width * sc, img.height * sc);
  };
  useEffect(() => { if (cv.current) paint(cv.current, W, H); }, [img, zoom, off]);

  const onFile = (e: Event) => {
    const f = (e.target as HTMLInputElement).files?.[0];
    if (!f) return;
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    const url = URL.createObjectURL(f);
    urlRef.current = url;
    const im = new Image();
    im.onload = () => { setImg(im); setZoom(1); setOff({ x: 0, y: 0 }); };
    im.onerror = () => toast('이 사진은 열 수 없어요');
    im.src = url;
  };

  const apply = async () => {
    const nm = cleanName(name);
    if (!nm) { toast('선수 이름을 적어 주세요'); return; }
    setBusy(true);
    let out: string | null = null;
    if (img) {
      // 화면 전체를 그린 다음, 동그라미 안쪽만 정사각형으로 잘라 저장한다
      const full = document.createElement('canvas');
      full.width = 480; full.height = 640;
      const fx = full.getContext('2d')!;
      if (tone !== 'none') fx.filter = TONE_CSS[tone];
      paint(full, 480, 640);
      const r = 480 * CIRCLE.d / 2, cx = 480 / 2, cy = 640 * CIRCLE.cy;
      const c = document.createElement('canvas');
      c.width = 400; c.height = 400;
      c.getContext('2d')!.drawImage(full, cx - r, cy - r, r * 2, r * 2, 0, 0, 400, 400);
      out = c.toDataURL('image/jpeg', 0.9);
    }
    await setPlayerPhoto(p.id, out, nm);
    setBusy(false);
    toast(`${nm} 선수 카드 완성!`);
    onClose();
  };

  const reset = async () => { await removePlayerPhoto(p.id); toast('실루엣으로 돌아왔어요'); onClose(); };

  return (
    <div class="sheet-bg" role="dialog" aria-modal="true" aria-labelledby="pe-title">
      <div class="sheet">
        <div class="sheet-head">
          <h2 id="pe-title">선수 얼굴 바꾸기</h2>
          <button class="icon-btn" aria-label="닫기" onClick={onClose}><IconClose /></button>
        </div>

        <div
          class={`pe-stage ${img ? 'has' : ''}`}
          onPointerDown={(e) => { if (!img) return; drag.current = { x: e.clientX, y: e.clientY }; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); }}
          onPointerMove={(e) => {
            if (!drag.current) return;
            const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
            const k = W / r.width;
            const d = drag.current;
            setOff((o) => ({ x: o.x + (e.clientX - d.x) * k, y: o.y + (e.clientY - d.y) * k }));
            drag.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
        >
          {img ? <canvas ref={cv} width={W} height={H} style={{ filter: TONE_CSS[tone] }} /> : photo ? <img class="cur" src={photo} alt="" /> : <div class="pe-empty"><IconCamera size={40} /><span>자녀나 본인 사진을 골라 보세요</span></div>}
          <div class="pe-guide" aria-hidden="true" />
        </div>

        {img && (
          <>
            <label class="sr" for="pe-zoom">사진 확대</label>
            <input id="pe-zoom" type="range" min="1" max="3" step="0.01" value={zoom} onInput={(e) => setZoom(+(e.target as HTMLInputElement).value)} />
            <p class="hint">사진을 끌어서 얼굴을 동그라미 안에 맞추세요. 동그라미 안쪽만 카드에 들어가요</p>
            <div class="seg" role="radiogroup" aria-label="사진 색감">
              {(['card', 'none', 'mono'] as Tone[]).map((t) => (
                <button key={t} role="radio" aria-checked={tone === t} class={tone === t ? 'on' : ''} onClick={() => setTone(t)}>{t === 'card' ? '카드 톤' : t === 'none' ? '원본' : '흑백'}</button>
              ))}
            </div>
          </>
        )}

        <label class="pick" for="pe-file"><IconCamera size={20} />{img || photo ? '다른 사진 고르기' : '사진 고르기'}</label>
        <input id="pe-file" type="file" accept="image/*" class="sr" onChange={onFile} />

        <div class="field">
          <label for="pe-name">선수 이름</label>
          <input id="pe-name" maxLength={8} autocomplete="off" value={name} onInput={(e) => setName((e.target as HTMLInputElement).value)} />
        </div>

        <button class="btn gold" disabled={busy} onClick={apply}>{busy ? '저장 중…' : '적용하기'}</button>
        {photo && <button class="btn ghost" onClick={reset}>사진 지우고 실루엣으로</button>}
        <p class="privacy">사진은 이 폰의 앱 전용 공간에만 저장돼요. 인터넷으로 보내지 않고, 구글 백업에도 들어가지 않아요.</p>
      </div>
    </div>
  );
}

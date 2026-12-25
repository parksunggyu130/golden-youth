// 선수 사진 저장소
//
// 원칙: 사진은 이 폰의 앱 전용 폴더(files/photos)에만 저장한다.
// - 인터넷으로 보내는 코드는 어디에도 없다.
// - 구글 드라이브 자동 백업과 기기 이전에서 제외한다 (android/app/src/main/res/xml/*_rules.xml).
// - 게임 저장 파일(Preferences)이나 localStorage에는 사진을 넣지 않는다. 웹뷰 저장소가 백업될 수 있기 때문이다.
// - 갤러리에는 보이지 않고, 앱을 지우면 함께 지워진다.
import { Directory, Filesystem } from '@capacitor/filesystem';

const DIR = 'photos';
const safe = (id: string) => id.replace(/[^a-z0-9]/gi, '');
const pathOf = (id: string) => `${DIR}/${safe(id)}.jpg`;

export async function savePhoto(id: string, jpegDataUrl: string): Promise<void> {
  const data = jpegDataUrl.slice(jpegDataUrl.indexOf(',') + 1);
  await Filesystem.writeFile({ path: pathOf(id), data, directory: Directory.Data, recursive: true });
}

export async function loadPhoto(id: string): Promise<string | null> {
  try {
    const r = await Filesystem.readFile({ path: pathOf(id), directory: Directory.Data });
    const b64 = typeof r.data === 'string' ? r.data : await blobToBase64(r.data);
    return 'data:image/jpeg;base64,' + b64;
  } catch {
    return null;
  }
}

export async function deletePhoto(id: string): Promise<void> {
  try { await Filesystem.deleteFile({ path: pathOf(id), directory: Directory.Data }); } catch { /* 없으면 그만 */ }
}

export async function deleteAllPhotos(): Promise<void> {
  try { await Filesystem.rmdir({ path: DIR, directory: Directory.Data, recursive: true }); } catch { /* 폴더가 없으면 그만 */ }
}

function blobToBase64(b: Blob): Promise<string> {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => { const s = String(fr.result); res(s.slice(s.indexOf(',') + 1)); };
    fr.onerror = () => rej(fr.error);
    fr.readAsDataURL(b);
  });
}

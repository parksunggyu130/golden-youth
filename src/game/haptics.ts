// 진동. 설정에서 끌 수 있다. 진동을 못 하는 기기에서는 조용히 넘어간다.
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { getState } from './store';

const on = () => getState().save?.settings.vibrate !== false;
const safe = (f: () => Promise<void>) => { if (on()) f().catch(() => {}); };

export const buzz = {
  light: () => safe(() => Haptics.impact({ style: ImpactStyle.Light })),
  medium: () => safe(() => Haptics.impact({ style: ImpactStyle.Medium })),
  heavy: () => safe(() => Haptics.impact({ style: ImpactStyle.Heavy })),
  success: () => safe(() => Haptics.notification({ type: NotificationType.Success })),
  warn: () => safe(() => Haptics.notification({ type: NotificationType.Warning })),
};

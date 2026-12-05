import {Download, WifiOff, Wifi} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWAInstall.ts';
import {useOnlineStatus} from '../hooks/useOnlineStatus.ts';
import {useI18n} from '../context/I18nContext.tsx';

export function PWAInstallButton() {
  const {isInstallable, installApp} = usePWAInstall();
  const {t} = useI18n();

  if (!isInstallable) return null;

  return (
    <button
      type="button"
      onClick={() => void installApp()}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#14213D]/20 dark:border-white/20 text-[#14213D] dark:text-[#F3F4F6] text-xs font-semibold hover:bg-[#F5B301]/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px]"
    >
      <Download className="w-3.5 h-3.5 text-[#B8860B] dark:text-[#F5B301]" strokeWidth={1.5} />
      <span>{t.pwa.installBtn}</span>
    </button>
  );
}

export function OfflineIndicator() {
  const {isOnline, wasOffline} = useOnlineStatus();
  const {t} = useI18n();

  if (isOnline && !wasOffline) return null;

  return (
    <div
      role="status"
      className={`w-full px-4 py-2 text-xs font-semibold flex items-center justify-center gap-2 ${
        isOnline
          ? 'bg-emerald-800 text-white'
          : 'bg-[#14213D] text-white'
      }`}
    >
      {isOnline ? <Wifi className="w-3.5 h-3.5" strokeWidth={1.5} /> : <WifiOff className="w-3.5 h-3.5 text-[#F5B301]" strokeWidth={1.5} />}
      <span>{isOnline ? t.pwa.onlineRestored : t.pwa.offlineBadge}</span>
    </div>
  );
}

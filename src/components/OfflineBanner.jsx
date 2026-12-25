import { Download, MessageSquareText, WifiOff, X } from 'lucide-react';
import { t } from '../data/i18n.js';

function formatClock(iso) {
  try {
    const dt = iso ? new Date(iso) : new Date();
    const hh = String(dt.getHours()).padStart(2, '0');
    const mm = String(dt.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
  } catch {
    return '--:--';
  }
}

export default function OfflineBanner({
  lang,
  isOnline,
  lastSyncedAt,
  onOpenSmsFallback,
  canInstall,
  onInstallApp,
  onDismissInstall,
}) {
  if (isOnline && !canInstall) return null;

  return (
    <div className="no-print space-y-1.5 px-4 pt-2">
      {!isOnline && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-[18px] border border-[#C93400]/20 bg-[#FFF3EB]/80 px-3 py-2 text-[#121826] backdrop-blur-xl dark:border-[#FF9F0A]/30 dark:bg-[#FF9F0A]/[0.16] dark:text-white"
        >
          <div className="flex min-w-0 items-center gap-2">
            <WifiOff
              className="h-4 w-4 shrink-0 text-[#B25000] dark:text-[#FF9F0A]"
              strokeWidth={1.85}
              aria-hidden="true"
            />
            <p className="text-[12.5px] leading-snug font-medium tabular-nums">
              {t(lang, 'pwa.offlineBanner', {
                time: formatClock(lastSyncedAt),
              })}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenSmsFallback}
            className="ios-press inline-flex min-h-[32px] shrink-0 items-center gap-1 rounded-full bg-[#007AFF] px-3 text-[12px] font-semibold text-white dark:bg-[#0A84FF]"
          >
            <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
            {t(lang, 'pwa.sendSmsBtn')}
          </button>
        </div>
      )}

      {canInstall && (
        <div className="lg-pill flex items-center justify-between gap-2 rounded-full py-1 pr-1.5 pl-3.5">
          <button
            type="button"
            onClick={onInstallApp}
            className="ios-press inline-flex min-h-[36px] items-center gap-1.5 text-[13px] font-medium text-[#007AFF] dark:text-[#0A84FF]"
          >
            <Download className="h-4 w-4" strokeWidth={1.85} aria-hidden="true" />
            {t(lang, 'pwa.installBtn')}
          </button>
          <button
            type="button"
            onClick={onDismissInstall}
            aria-label={t(lang, 'pwa.dismissInstall')}
            className="flex h-[32px] w-[32px] items-center justify-center rounded-full text-[#8E8E93] hover:text-[#1C1C1E] dark:hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}

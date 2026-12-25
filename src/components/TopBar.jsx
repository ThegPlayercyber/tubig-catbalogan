import { ChevronLeft, Globe, Settings } from 'lucide-react';
import { t } from '../data/i18n.js';

export default function TopBar({
  title,
  lang,
  onChangeLang,
  onOpenSettings,
  showBack = false,
  onBack,
}) {
  const nextLang = lang === 'en' ? 'war' : 'en';

  return (
    <header className="pt-safe sticky top-0 z-30 border-b border-black/[0.08] bg-[#F2F2F7]/85 backdrop-blur-xl saturate-150 dark:border-white/[0.1] dark:bg-black/85">
      <div className="flex h-[52px] items-center justify-between gap-2 px-4">
        <div className="flex min-w-0 items-center gap-0.5">
          {showBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label={t(lang, 'map.backToSchedule')}
              className="ios-press -ml-2 flex h-[44px] w-[36px] shrink-0 items-center justify-center rounded-full text-[#007AFF] dark:text-[#0A84FF]"
            >
              <ChevronLeft className="h-[22px] w-[22px]" strokeWidth={2.2} aria-hidden="true" />
            </button>
          )}
          <h1 className="truncate text-[19px] leading-normal font-bold tracking-[-0.02em] text-[#000000] dark:text-white">
            {title}
          </h1>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => onChangeLang(nextLang)}
            aria-label={t(lang, 'lang.label')}
            className="ios-press inline-flex min-h-[36px] items-center gap-1 rounded-full bg-black/[0.06] px-2.5 text-[12px] font-semibold tracking-wide text-[#1C1C1E] dark:bg-[#2C2C2E] dark:text-white"
          >
            <Globe className="h-[13px] w-[13px] text-[#6C6C70] dark:text-[#98989D]" strokeWidth={1.9} aria-hidden="true" />
            <span>{lang.toUpperCase()}</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label={t(lang, 'settings.openLabel')}
            className="ios-press -mr-2 flex h-[44px] w-[44px] items-center justify-center rounded-full text-[#1C1C1E] dark:text-white"
          >
            <Settings className="h-[20px] w-[20px]" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
}

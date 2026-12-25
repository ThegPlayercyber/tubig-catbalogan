import { ChevronLeft, Globe, Settings } from 'lucide-react';
import { t } from '../data/i18n.js';
import { playLiquidTap } from '../utils/liquidSound.js';

export default function TopBar({
  title,
  lang,
  onChangeLang,
  onOpenSettings,
  showBack = false,
  onBack,
  isScrolled = false,
}) {
  const nextLang = lang === 'en' ? 'war' : 'en';

  return (
    <header className="pt-safe sticky top-0 z-30">
      {/* Adaptive scroll-edge luminance scrim (Pillar 5) */}
      <div
        aria-hidden="true"
        className={`lg-top-scrim pointer-events-none absolute inset-0 transition-opacity duration-200 ${
          isScrolled ? 'opacity-100' : 'opacity-45'
        }`}
      />

      <div className="relative flex h-[60px] items-center justify-between gap-3 px-4">
        {/* Left Split Cluster: Circular Glass Back Orb + Clean Title */}
        <div className="flex min-w-0 items-center gap-2.5">
          {showBack && (
            <button
              type="button"
              onClick={() => {
                playLiquidTap('tap');
                onBack();
              }}
              aria-label={t(lang, 'map.backToSchedule')}
              className="lg-orb lg-specular ios-press flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full text-[#0B1120] dark:text-white"
            >
              <ChevronLeft className="h-[21px] w-[21px]" strokeWidth={2.2} aria-hidden="true" />
            </button>
          )}
          <h1 className="truncate text-[19px] leading-tight font-bold tracking-[-0.025em] text-[#0B1120] dark:text-white">
            {title}
          </h1>
        </div>

        {/* Right Split Cluster: Single Floating Liquid Glass Utility Capsule */}
        <div
          className={`lg-pill lg-specular flex shrink-0 items-center rounded-full p-[3px] transition-shadow duration-200 ${
            isScrolled ? 'shadow-[var(--ios-glass-chrome-shadow)]' : ''
          }`}
        >
          <button
            type="button"
            onClick={() => {
              playLiquidTap('tab');
              onChangeLang(nextLang);
            }}
            aria-label={t(lang, 'lang.label')}
            className="lg-pill-btn ios-press inline-flex h-[36px] items-center gap-1 rounded-full px-2.5 text-[12px] font-semibold tracking-wide text-[#121826] dark:text-white"
          >
            <Globe
              className="h-[13.5px] w-[13.5px] text-[#4E5B6E] dark:text-[#A1ACBD]"
              strokeWidth={1.9}
              aria-hidden="true"
            />
            <span>{lang.toUpperCase()}</span>
          </button>

          <span
            className="h-4 w-px bg-black/[0.1] dark:bg-white/[0.14]"
            aria-hidden="true"
          />

          <button
            type="button"
            onClick={() => {
              playLiquidTap('tap');
              onOpenSettings();
            }}
            aria-label={t(lang, 'settings.openLabel')}
            className="lg-pill-btn ios-press flex h-[36px] w-[36px] items-center justify-center rounded-full text-[#121826] dark:text-white"
          >
            <Settings className="h-[18px] w-[18px]" strokeWidth={1.85} aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
}

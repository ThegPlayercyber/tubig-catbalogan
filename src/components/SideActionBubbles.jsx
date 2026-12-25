import { Plus, Search } from 'lucide-react';
import { t } from '../data/i18n.js';

export default function SideActionBubbles({
  lang,
  onOpenSearch,
  onOpenRequest,
}) {
  return (
    <div
      aria-label="Quick actions"
      className="no-print pointer-events-none fixed right-0 bottom-[74px] left-0 z-30 mx-auto flex max-w-md transform-gpu justify-end px-3 pb-[env(safe-area-inset-bottom)]"
    >
      <div className="pointer-events-auto flex w-[54px] flex-col items-center gap-2.5">
        {/* 1. Centered A–Z Spotlight Search Bubble */}
        <button
          type="button"
          onClick={onOpenSearch}
          aria-label={t(lang, 'bubble.searchAria')}
          className="ios-press flex flex-col items-center gap-0.5"
        >
          <span className="flex h-[46px] w-[46px] items-center justify-center rounded-full bg-white/92 text-[#1C1C1E] shadow-[0_4px_14px_rgba(0,0,0,0.14)] ring-1 ring-black/[0.08] backdrop-blur-xl dark:bg-[#2C2C2E]/92 dark:text-white dark:ring-white/[0.14]">
            <Search className="h-[19px] w-[19px]" strokeWidth={2} aria-hidden="true" />
          </span>
          <span className="rounded-full bg-white/88 px-1.5 py-[1px] text-[10px] leading-tight font-semibold text-[#1C1C1E] ring-1 ring-black/[0.06] backdrop-blur-md dark:bg-[#1C1C1E]/88 dark:text-white dark:ring-white/[0.1]">
            {t(lang, 'bubble.search')}
          </span>
        </button>

        {/* 2. Request Water Bubble */}
        <button
          type="button"
          onClick={onOpenRequest}
          aria-label={t(lang, 'cta.requestWater')}
          className="ios-press flex flex-col items-center gap-0.5"
        >
          <span className="flex h-[46px] w-[46px] items-center justify-center rounded-full bg-[#007AFF] text-white shadow-[0_4px_14px_rgba(0,122,255,0.34)] dark:bg-[#0A84FF]">
            <Plus className="h-[21px] w-[21px]" strokeWidth={2.4} aria-hidden="true" />
          </span>
          <span className="rounded-full bg-white/88 px-1.5 py-[1px] text-[10px] leading-tight font-semibold text-[#007AFF] ring-1 ring-black/[0.06] backdrop-blur-md dark:bg-[#1C1C1E]/88 dark:text-[#0A84FF] dark:ring-white/[0.1]">
            {t(lang, 'bubble.request')}
          </span>
        </button>
      </div>
    </div>
  );
}

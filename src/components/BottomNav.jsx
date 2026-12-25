import {
  CalendarDays,
  ClipboardList,
  Map as MapIcon,
  Radio,
  Scale,
} from 'lucide-react';
import { NAV_TABS } from '../data/appConfig.js';
import { t } from '../data/i18n.js';

function TabIcon({ id, active }) {
  const strokeWidth = active ? 2 : 1.75;
  if (id === 'map') {
    return <MapIcon className="h-[21px] w-[21px]" strokeWidth={strokeWidth} aria-hidden="true" />;
  }
  if (id === 'fairness') {
    return <Scale className="h-[21px] w-[21px]" strokeWidth={strokeWidth} aria-hidden="true" />;
  }
  if (id === 'report') {
    return <ClipboardList className="h-[21px] w-[21px]" strokeWidth={strokeWidth} aria-hidden="true" />;
  }
  if (id === 'dispatcher') {
    return <Radio className="h-[21px] w-[21px]" strokeWidth={strokeWidth} aria-hidden="true" />;
  }
  return <CalendarDays className="h-[21px] w-[21px]" strokeWidth={strokeWidth} aria-hidden="true" />;
}

export default function BottomNav({ activeTab, onTabChange, lang }) {
  return (
    <nav
      aria-label="Main navigation"
      className="pb-safe no-print fixed inset-x-0 bottom-0 z-30 mx-auto max-w-md border-t border-black/[0.08] bg-white/80 backdrop-blur-xl saturate-[1.8] dark:border-white/[0.12] dark:bg-[#1C1C1E]/85 sm:border-x sm:border-black/[0.06] dark:sm:border-white/[0.08]"
    >
      <div
        className="grid"
        style={{ gridTemplateColumns: `repeat(${NAV_TABS.length}, minmax(0, 1fr))` }}
      >
        {NAV_TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              aria-current={active ? 'page' : undefined}
              className={`ios-press flex min-h-[54px] flex-col items-center justify-center gap-0.5 px-0.5 pt-1 text-[10.5px] leading-tight font-medium focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#007AFF] ${
                active
                  ? 'text-[#007AFF] dark:text-[#0A84FF]'
                  : 'text-[#8E8E93] hover:text-[#1C1C1E] dark:hover:text-white'
              }`}
            >
              <TabIcon id={tab.id} active={active} />
              <span className="whitespace-nowrap">{t(lang, tab.labelKey)}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

import {
  CalendarDays,
  ClipboardList,
  Map as MapIcon,
  Radio,
  Scale,
  Search,
} from 'lucide-react';
import { NAV_TABS } from '../data/appConfig.js';
import { t } from '../data/i18n.js';
import { playLiquidTap } from '../utils/liquidSound.js';

function TabIcon({ id, active }) {
  const strokeWidth = active ? 2.15 : 1.75;
  if (id === 'map') {
    return <MapIcon className="h-[19px] w-[19px]" strokeWidth={strokeWidth} aria-hidden="true" />;
  }
  if (id === 'fairness') {
    return <Scale className="h-[19px] w-[19px]" strokeWidth={strokeWidth} aria-hidden="true" />;
  }
  if (id === 'report') {
    return <ClipboardList className="h-[19px] w-[19px]" strokeWidth={strokeWidth} aria-hidden="true" />;
  }
  if (id === 'dispatcher') {
    return <Radio className="h-[19px] w-[19px]" strokeWidth={strokeWidth} aria-hidden="true" />;
  }
  return <CalendarDays className="h-[19px] w-[19px]" strokeWidth={strokeWidth} aria-hidden="true" />;
}

export default function BottomNav({
  activeTab,
  onTabChange,
  onOpenSearch,
  liveBar = null,
  isMinimized = false,
  lang,
}) {
  const count = NAV_TABS.length;
  const rawIndex = NAV_TABS.findIndex((tab) => tab.id === activeTab);
  const activeIndex = rawIndex >= 0 ? rawIndex : 0;

  return (
    <div className="pb-safe no-print pointer-events-none fixed inset-x-0 bottom-0 z-40 mx-auto max-w-md transform-gpu">
      {/* Subtle adaptive bottom fade scrim */}
      <div
        aria-hidden="true"
        className={`lg-bottom-scrim pointer-events-none absolute inset-x-0 bottom-0 h-[112px] transition-opacity duration-300 ${
          isMinimized ? 'opacity-60' : 'opacity-100'
        }`}
      />

      <div className="pointer-events-auto relative flex flex-col gap-2 px-3 pb-2.5">
        {liveBar}

        <div
          className="flex items-center gap-2 transition-transform duration-300"
          style={{
            transform: isMinimized ? 'translateY(3px) scale(0.96)' : 'translateY(0) scale(1)',
            transformOrigin: 'bottom center',
            transitionTimingFunction: 'var(--lg-spring)',
          }}
        >
          {/* Floating Liquid Glass Tab Capsule with continuous sliding droplet pill */}
          <nav
            aria-label="Main navigation"
            className="lg-pill lg-specular min-w-0 flex-1 rounded-full p-[3.5px]"
          >
            <div
              className="relative grid items-center"
              style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
            >
              {/* Single sliding Liquid Glass droplet indicator */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 rounded-full bg-white/88 shadow-[inset_0_1px_0_rgba(255,255,255,0.98),0_2px_10px_rgba(15,23,42,0.1),0_0_0_0.5px_rgba(15,23,42,0.06)] transition-transform duration-300 dark:bg-white/[0.18] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.26),0_2px_10px_rgba(0,0,0,0.4)]"
                style={{
                  width: `${100 / count}%`,
                  transform: `translateX(${activeIndex * 100}%)`,
                  transitionTimingFunction: 'var(--lg-spring-snappy)',
                }}
              />

              {NAV_TABS.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      if (!active) playLiquidTap('tab');
                      onTabChange(tab.id);
                    }}
                    aria-current={active ? 'page' : undefined}
                    className={`ios-press relative z-10 flex min-h-[48px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-full px-1 text-[10px] leading-none transition-colors duration-200 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#007AFF] ${
                      active
                        ? 'font-semibold text-[#007AFF] dark:text-[#409CFF]'
                        : 'font-medium text-[#4E5B6E] hover:text-[#0B1120] dark:text-[#A1ACBD] dark:hover:text-white'
                    }`}
                  >
                    <TabIcon id={tab.id} active={active} />
                    <span className="truncate whitespace-nowrap">
                      {t(lang, tab.labelKey)}
                    </span>
                  </button>
                );
              })}
            </div>
          </nav>

          {/* Detached Circular Liquid Glass Search Orb */}
          <button
            type="button"
            onClick={() => {
              playLiquidTap('tap');
              onOpenSearch();
            }}
            aria-label={t(lang, 'bubble.search')}
            className="lg-orb lg-specular ios-press flex h-[56px] w-[56px] shrink-0 items-center justify-center rounded-full text-[#0B1120] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#007AFF] dark:text-white"
          >
            <Search className="h-[21px] w-[21px]" strokeWidth={2.1} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

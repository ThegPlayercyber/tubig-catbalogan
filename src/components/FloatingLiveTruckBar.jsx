import { Plus, Truck } from 'lucide-react';
import { STATUS_META } from '../data/appConfig.js';
import { t } from '../data/i18n.js';
import { getDeliveryTimingEstimate } from '../utils/barangayEstimates.js';
import { playLiquidTap } from '../utils/liquidSound.js';

export default function FloatingLiveTruckBar({
  schedule,
  snapshot,
  lang,
  minimized = false,
  onFocusSchedule,
  onOpenRequest,
}) {
  if (!schedule) return null;

  const status = STATUS_META[schedule.status] || STATUS_META.scheduled;
  const timing = getDeliveryTimingEstimate(
    schedule,
    snapshot?.assignedTruck,
    lang
  );

  return (
    <div
      aria-hidden={minimized || undefined}
      className={`origin-bottom transition-all duration-300 ${
        minimized
          ? 'pointer-events-none -mb-2 max-h-0 translate-y-[18px] scale-[0.9] overflow-hidden opacity-0'
          : 'max-h-[68px] translate-y-0 scale-100 opacity-100'
      }`}
      style={{ transitionTimingFunction: 'var(--lg-spring)' }}
    >
      <div
        role="region"
        aria-label={schedule.barangay}
        className="lg-pill lg-specular flex items-center justify-between gap-2 rounded-full py-[5px] pr-[5px] pl-[7px]"
      >
        {/* Left: Live barangay status indicator + clickable summary */}
        <button
          type="button"
          tabIndex={minimized ? -1 : 0}
          onClick={() => {
            playLiquidTap('tap');
            onFocusSchedule();
          }}
          className="ios-press flex min-h-[40px] min-w-0 flex-1 items-center gap-2.5 text-left"
        >
          <span
            className="relative flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full"
            style={{
              backgroundColor: `color-mix(in srgb, ${status.dotColor} 15%, transparent)`,
            }}
            aria-hidden="true"
          >
            <Truck
              className={`h-[16px] w-[16px] ${status.textClass}`}
              strokeWidth={2}
            />
            <span
              className={`absolute right-0 bottom-0 h-[9px] w-[9px] rounded-full ring-2 ring-white/90 dark:ring-[#1c222c] ${status.dotClass} ${
                schedule.status === 'distributing' || schedule.status === 'en_route'
                  ? 'lg-live-ring status-dot-pulse'
                  : ''
              }`}
            />
          </span>

          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] leading-tight font-semibold text-[#0B1120] dark:text-white">
              {schedule.barangay}
            </span>
            <span className="mt-0.5 block truncate text-[11.5px] leading-tight font-medium text-[#4E5B6E] tabular-nums dark:text-[#A1ACBD]">
              <span className={status.textClass}>{t(lang, status.labelKey)}</span>
              {' · '}
              {timing.headline}
            </span>
          </span>
        </button>

        {/* Right: 1-tap Liquid Glass + Request action pill */}
        <button
          type="button"
          tabIndex={minimized ? -1 : 0}
          onClick={() => {
            playLiquidTap('tap');
            onOpenRequest();
          }}
          className="lg-pill-btn ios-press inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-full bg-[#007AFF] px-3 text-[12px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.32),0_4px_12px_rgba(0,122,255,0.28)] dark:bg-[#0A84FF]"
        >
          <Plus className="h-[14px] w-[14px]" strokeWidth={2.5} aria-hidden="true" />
          <span className="whitespace-nowrap">{t(lang, 'bubble.request')}</span>
        </button>
      </div>
    </div>
  );
}

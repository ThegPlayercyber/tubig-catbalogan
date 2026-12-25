import { AlertCircle, ChevronRight, Home } from 'lucide-react';
import {
  ACCESS_TYPE_META,
  FLEET_META,
  STATUS_META,
  TANK_LEVEL_META,
} from '../data/appConfig.js';
import { t } from '../data/i18n.js';

export default function StatusCard({
  item,
  lang,
  pingCount = 0,
  onViewOnMap,
  isHighlighted = false,
  isHome = false,
}) {
  const status = STATUS_META[item.status] || STATUS_META.scheduled;
  const fleet = FLEET_META[item.fleet] || FLEET_META.LGU;
  const tank = TANK_LEVEL_META[item.tankLevel] || TANK_LEVEL_META.half;
  const access = ACCESS_TYPE_META[item.accessType] || ACCESS_TYPE_META.roadside;
  const isHighDemand = pingCount >= 5;
  const hasRationCap = Number(item.rationCap) > 0;
  const percent =
    typeof item.tankPercent === 'number'
      ? item.tankPercent
      : item.tankLevel === 'full'
        ? 100
        : item.tankLevel === 'half'
          ? 50
          : item.tankLevel === 'empty'
            ? 0
            : 25;

  return (
    <article
      id={`card-${item.id}`}
      className={`ios-card px-4 pt-3.5 pb-1.5 ${
        isHighlighted ? 'ring-2 ring-[#007AFF] dark:ring-[#0A84FF]' : ''
      }`}
    >
      {/* Line 1: Barangay (+ Home) | Single Inline 7px Status Dot */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <h2 className="truncate text-[16px] leading-snug font-semibold tracking-[-0.015em] text-[#1C1C1E] dark:text-white">
            {item.barangay}
          </h2>
          {isHome && (
            <Home
              className="h-3.5 w-3.5 shrink-0 text-[#007AFF] dark:text-[#0A84FF]"
              strokeWidth={2}
              aria-label={t(lang, 'brgy.homeTag')}
            />
          )}
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-1.5 text-[12.5px] font-medium whitespace-nowrap ${status.textClass}`}
        >
          <span
            className={`h-[7px] w-[7px] rounded-full ${status.dotClass} ${
              item.status === 'distributing' ? 'status-dot-pulse' : ''
            }`}
            aria-hidden="true"
          />
          {t(lang, status.labelKey)}
        </span>
      </div>

      {/* Optional single-line High Demand flag (never wraps with dangling dot) */}
      {isHighDemand && (
        <p className="mt-0.5 truncate text-[12px] font-medium text-[#D70015] dark:text-[#FF453A]">
          {t(lang, 'demand.high')}
        </p>
      )}

      {/* Line 2: Drop-off + calm metadata */}
      <div className="mt-1.5 space-y-0.5">
        <p className="truncate text-[14.5px] leading-snug font-normal text-[#1C1C1E] dark:text-white/95">
          {item.dropOff}
        </p>
        <p className="truncate text-[12.5px] font-normal text-[#6C6C70] tabular-nums dark:text-[#98989D]">
          {item.purok} · {t(lang, fleet.labelKey)} · {t(lang, access.shortLabelKey)} · {item.eta?.[lang]}
        </p>
      </div>

      {/* Optional inline delay note */}
      {item.delayReason?.[lang] && (
        <p className="mt-1.5 flex items-start gap-1.5 text-[12.5px] leading-[1.35] font-medium text-[#D70015] dark:text-[#FF453A]">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.9} aria-hidden="true" />
          <span className="line-clamp-2">{item.delayReason[lang]}</span>
        </p>
      )}

      {/* Line 3: Thin tank progress bar + % + cap | Map › */}
      <div className="ios-hairline-t mt-2.5 flex items-center justify-between gap-2 pt-0.5">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <div
            className="h-[5px] w-16 shrink-0 overflow-hidden rounded-full bg-black/[0.08] dark:bg-white/[0.14]"
            aria-hidden="true"
          >
            <div
              className={`h-full rounded-full ${tank.barClass}`}
              style={{ width: `${Math.max(4, Math.min(100, percent))}%` }}
            />
          </div>
          <span className="truncate text-[12.5px] font-medium text-[#6C6C70] tabular-nums dark:text-[#98989D]">
            <span className={`font-semibold ${tank.textClass}`}>{percent}%</span>
            {hasRationCap && ` · ${item.rationCap} / HH`}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onViewOnMap(item.id)}
          className="ios-press inline-flex min-h-[44px] shrink-0 items-center gap-0.5 pl-2 text-[14px] font-medium text-[#007AFF] dark:text-[#0A84FF]"
        >
          <span>{t(lang, 'nav.map')}</span>
          <ChevronRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}

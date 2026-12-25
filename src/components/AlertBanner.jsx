import { useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronRight, ChevronUp } from 'lucide-react';
import { t } from '../data/i18n.js';

export default function AlertBanner({ alerts, lang, onSelectAlert }) {
  const [expanded, setExpanded] = useState(false);

  if (!alerts || alerts.length === 0) {
    return null;
  }

  const primary = alerts[0];
  const extras = alerts.slice(1);
  const heading =
    alerts.length > 1 ? t(lang, 'alert.headingPlural') : t(lang, 'alert.heading');

  return (
    <section
      aria-label={heading}
      className="overflow-hidden rounded-[12px] bg-[#D70015]/[0.09] dark:bg-[#FF453A]/[0.16]"
    >
      {/* Slim 1-line primary alert strip */}
      <div className="flex min-h-[44px] items-center gap-2 px-3 py-2">
        <button
          type="button"
          onClick={() => onSelectAlert(primary.id)}
          className="ios-press flex min-w-0 flex-1 items-center gap-2 text-left"
        >
          <AlertTriangle
            className="h-4 w-4 shrink-0 text-[#D70015] dark:text-[#FF453A]"
            strokeWidth={1.9}
            aria-hidden="true"
          />
          <span className="truncate text-[13px] font-medium text-[#1C1C1E] dark:text-white">
            <span className="font-semibold text-[#D70015] dark:text-[#FF453A]">
              {primary.barangay} {primary.purok}
            </span>
            <span className="mx-1 text-[#6C6C70] dark:text-[#98989D]">·</span>
            <span>
              {(primary.eta?.[lang] || primary.delayReason?.[lang] || '').replace(
                /^(Rescheduled|Ginbalhin):\s*/i,
                ''
              )}
            </span>
          </span>
        </button>

        {extras.length > 0 ? (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            aria-label={
              expanded
                ? t(lang, 'alert.showLess')
                : t(lang, 'alert.showMore', { count: extras.length })
            }
            className="ios-press inline-flex min-h-[32px] shrink-0 items-center gap-0.5 rounded-full bg-[#D70015]/[0.12] px-2 text-[12px] font-semibold text-[#D70015] tabular-nums dark:bg-[#FF453A]/[0.24] dark:text-[#FF6961]"
          >
            <span>+{extras.length}</span>
            {expanded ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        ) : (
          <ChevronRight
            className="h-4 w-4 shrink-0 text-[#D70015]/70 dark:text-[#FF453A]/80"
            aria-hidden="true"
          />
        )}
      </div>

      {/* Expanded extra delay alerts separated by inset 0.5px hairlines */}
      {extras.length > 0 && expanded && (
        <div className="divide-y divide-[#D70015]/[0.12] border-t border-[#D70015]/[0.14] dark:divide-[#FF453A]/[0.2] dark:border-[#FF453A]/[0.2]">
          {extras.map((alert) => (
            <button
              key={alert.id}
              type="button"
              onClick={() => onSelectAlert(alert.id)}
              className="ios-press flex min-h-[44px] w-full items-center justify-between gap-2 px-3 py-2 text-left"
            >
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold text-[#D70015] dark:text-[#FF453A]">
                  {alert.barangay} {alert.purok}
                </p>
                <p className="truncate text-[12.5px] font-normal text-[#1C1C1E] dark:text-white/90">
                  {alert.delayReason?.[lang] || alert.eta?.[lang]}
                </p>
              </div>
              <ChevronRight
                className="h-4 w-4 shrink-0 text-[#D70015]/70 dark:text-[#FF453A]/80"
                aria-hidden="true"
              />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

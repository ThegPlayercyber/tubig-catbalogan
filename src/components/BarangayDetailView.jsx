import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Home,
  MessageSquareText,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import {
  ACCESS_TYPE_META,
  DMA_STATUS_META,
  FLEET_META,
  QR_TANK_LEVEL_META,
  STATUS_META,
  TANK_LEVEL_META,
  WATER_QUALITY_META,
} from '../data/appConfig.js';
import { t } from '../data/i18n.js';
import { getRemainingContainers } from '../utils/advisoryFormatter.js';
import { getDeliveryTimingEstimate } from '../utils/barangayEstimates.js';
import { playLiquidTap } from '../utils/liquidSound.js';
import AnimatedNumber from './AnimatedNumber.jsx';
import BarangayMapCard from './BarangayMapCard.jsx';

function formatShortDateTime(iso) {
  try {
    return new Date(iso).toLocaleString('en-PH', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export default function BarangayDetailView({
  schedule,
  snapshot,
  pingCount = 0,
  deliveryVotes = {},
  isHome,
  isOnline,
  hideMapEmbed = false,
  lang,
  onToggleHome,
  onOpenSearch,
  onOpenLiveMap,
  onOpenRequest,
  onOpenSms,
  onOpenTankQr,
  onOpenFairness,
  onVoteDelivery,
}) {
  if (!schedule) return null;

  const status = STATUS_META[schedule.status] || STATUS_META.scheduled;
  const fleet = FLEET_META[schedule.fleet] || FLEET_META.LGU;
  const tankMeta = TANK_LEVEL_META[schedule.tankLevel] || TANK_LEVEL_META.half;
  const access = ACCESS_TYPE_META[schedule.accessType] || ACCESS_TYPE_META.roadside;
  const hasRationCap = Number(schedule.rationCap) > 0;
  const isHighDemand = pingCount >= 5;

  const percent =
    typeof schedule.tankPercent === 'number'
      ? schedule.tankPercent
      : schedule.tankLevel === 'full'
        ? 100
        : schedule.tankLevel === 'half'
          ? 50
          : schedule.tankLevel === 'empty'
            ? 0
            : 25;

  const timing = getDeliveryTimingEstimate(
    schedule,
    snapshot?.assignedTruck,
    lang
  );

  const dmaZone = snapshot?.dmaZone || null;
  const dmaMeta = dmaZone
    ? DMA_STATUS_META[dmaZone.status] || DMA_STATUS_META.scheduled_window
    : null;
  const communalTank = snapshot?.communalTank || null;
  const qrTankMeta = communalTank
    ? QR_TANK_LEVEL_META[communalTank.level] || QR_TANK_LEVEL_META.half
    : null;
  const queueEntry = snapshot?.queueEntry || null;
  const lastDelivery = snapshot?.lastDelivery || null;
  const qualityKey =
    snapshot?.assignedTruck?.waterQuality || schedule.waterQuality || 'potable';
  const qualityMeta = WATER_QUALITY_META[qualityKey] || WATER_QUALITY_META.potable;
  const capacityLiters = snapshot?.assignedTruck?.capacityLiters || 5000;
  const remainingContainers = getRemainingContainers(percent, capacityLiters);
  const householdsServed = Number(
    snapshot?.assignedTruck?.householdsServed ?? schedule.householdsServed ?? 0
  );
  const myDeliveryVote = lastDelivery ? deliveryVotes[lastDelivery.id] || null : null;

  return (
    <div key={schedule.id} className="space-y-3">
      {/* 1. Prominent Barangay Hero Switcher + 1-Tap Home Pin */}
      <div className="lg-reveal-up flex items-start justify-between gap-2 pt-0.5">
        <button
          type="button"
          onClick={onOpenSearch}
          aria-label={t(lang, 'detail.switchBarangay')}
          className="ios-press min-w-0 flex-1 text-left"
        >
          <span className="flex items-center gap-1">
            <span className="truncate text-[21px] leading-tight font-bold tracking-[-0.025em] text-[#000000] dark:text-white">
              {schedule.barangay}
            </span>
            <ChevronDown
              className="h-[18px] w-[18px] shrink-0 text-[#007AFF] dark:text-[#0A84FF]"
              strokeWidth={2.3}
              aria-hidden="true"
            />
          </span>
          <span className="mt-0.5 block truncate text-[13.5px] font-normal text-[#6C6C70] dark:text-[#98989D]">
            {schedule.purok} · {t(lang, 'detail.tapToSwitch')}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (!isHome) playLiquidTap('confirm');
            else playLiquidTap('tap');
            onToggleHome();
          }}
          aria-pressed={isHome}
          className={`ios-press mt-0.5 inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold ${
            isHome
              ? 'lg-pop-burst bg-[#007AFF]/[0.14] text-[#007AFF] ring-1 ring-[#007AFF]/25 dark:bg-[#0A84FF]/[0.22] dark:text-[#409CFF]'
              : 'lg-sub-pill text-[#121826] dark:text-white'
          }`}
        >
          <Home className="h-[14px] w-[14px]" strokeWidth={2} aria-hidden="true" />
          <span>{isHome ? t(lang, 'detail.pinnedHome') : t(lang, 'detail.pinHome')}</span>
        </button>
      </div>

      {/* 2. Delivery Status & Estimated Time Hero Card */}
      <section className="ios-card lg-specular lg-reveal-up lg-reveal-d1 space-y-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 text-[13.5px] font-semibold ${status.textClass}`}
          >
            <span
              className={`h-[8px] w-[8px] rounded-full ${status.dotClass} ${
                schedule.status === 'distributing' || schedule.status === 'en_route'
                  ? 'lg-live-ring status-dot-pulse'
                  : ''
              }`}
              aria-hidden="true"
            />
            {t(lang, status.labelKey)}
          </span>
          <span className="text-[12px] font-normal text-[#8E8E93] tabular-nums">
            {t(lang, 'card.updated', { time: schedule.updatedAt?.[lang] })}
          </span>
        </div>

        <div>
          <p className="text-[22px] leading-snug font-bold tracking-[-0.02em] text-[#000000] tabular-nums dark:text-white">
            {timing.headline}
          </p>
          <p className="mt-0.5 text-[13.5px] font-normal text-[#6C6C70] tabular-nums dark:text-[#98989D]">
            {timing.durationLine}
          </p>
        </div>

        {schedule.delayReason?.[lang] && (
          <div className="flex items-start gap-2 rounded-[12px] bg-[#D70015]/[0.08] px-3 py-2 text-[13px] leading-[1.38] font-medium text-[#D70015] dark:bg-[#FF453A]/[0.16] dark:text-[#FF6961]">
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>{schedule.delayReason[lang]}</span>
          </div>
        )}

        {!schedule.delayReason?.[lang] && schedule.notice?.[lang] && (
          <p className="text-[13px] leading-[1.38] font-medium text-[#B25000] dark:text-[#FF9F0A]">
            {schedule.notice[lang]}
          </p>
        )}

        {isHighDemand && (
          <p className="text-[12.5px] font-semibold text-[#D70015] dark:text-[#FF453A]">
            {t(lang, 'demand.high')}
          </p>
        )}

        <div className="ios-hairline-t space-y-2 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
            <p className="font-medium text-[#1C1C1E] tabular-nums dark:text-white/95">
              {snapshot?.assignedTruck?.unit || t(lang, fleet.labelKey)} ·{' '}
              {t(lang, access.shortLabelKey)}
              {hasRationCap && ` · ${schedule.rationCap} / HH`}
            </p>
            <span
              className={`inline-flex shrink-0 items-center gap-1.5 text-[12px] font-semibold ${qualityMeta.textClass}`}
            >
              <span
                className={`h-[7px] w-[7px] rounded-full ${qualityMeta.dotClass}`}
                aria-hidden="true"
              />
              {t(lang, qualityMeta.labelKey)}
            </span>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2 text-[12px] font-medium tabular-nums">
              <span className="truncate text-[#6C6C70] dark:text-[#98989D]">
                {t(lang, 'tally.containersLeft', { count: '__COUNT__' })
                  .split('__COUNT__')
                  .map((part, idx, arr) => (
                    <span key={idx}>
                      {part}
                      {idx < arr.length - 1 && <AnimatedNumber value={remainingContainers} />}
                    </span>
                  ))}
                {householdsServed > 0
                  ? ` · ${t(lang, 'tally.served', { count: householdsServed })}`
                  : ''}
              </span>
              <span className={`shrink-0 ${tankMeta.textClass}`}>
                <AnimatedNumber value={percent} />%
              </span>
            </div>
            <div
              className="h-[6px] w-full overflow-hidden rounded-full bg-[#0F2342]/[0.1] dark:bg-white/[0.14]"
              aria-hidden="true"
            >
              <div
                className={`lg-progress-fill h-full rounded-full ${tankMeta.barClass}`}
                style={{ width: `${Math.max(4, Math.min(100, percent))}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* 3. Embedded Google Map Card */}
      <BarangayMapCard
        schedule={schedule}
        isOnline={isOnline}
        hideEmbed={hideMapEmbed}
        lang={lang}
        onOpenLiveMap={onOpenLiveMap}
      />

      {/* 4. Unified Local Info (Single Grouped List — Zero Box Soup) */}
      <div className="lg-reveal-up lg-reveal-d2">
        <p className="ios-section-header">{t(lang, 'detail.localInfoHeader')}</p>
        <div className="ios-grouped">
          {/* Row 1: Piped Water (TCC DMA) */}
          <div
            className={`px-4 py-3 ${
              communalTank || queueEntry || lastDelivery ? 'ios-hairline-b' : ''
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[14px] font-semibold text-[#1C1C1E] dark:text-white">
                {t(lang, 'detail.pipedWater')}
              </span>
              {dmaZone && dmaMeta && (
                <span
                  className={`inline-flex shrink-0 items-center gap-1.5 text-[12px] font-medium whitespace-nowrap ${dmaMeta.textClass}`}
                >
                  <span
                    className={`h-[7px] w-[7px] rounded-full ${dmaMeta.dotClass}`}
                    aria-hidden="true"
                  />
                  {t(lang, dmaMeta.labelKey)}
                </span>
              )}
            </div>
            {dmaZone ? (
              <>
                <p className="mt-1 text-[13px] leading-[1.35] text-[#6C6C70] tabular-nums dark:text-[#98989D]">
                  {dmaZone.code} · {dmaZone.getDisplayWindow(lang)}
                  {dmaZone.getDisplayNote(lang) ? ` · ${dmaZone.getDisplayNote(lang)}` : ''}
                </p>
                {dmaZone.status === 'turbidity_pause' && (
                  <p className="mt-1 inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#B25000] dark:text-[#FF9F0A]">
                    <span className="h-[6px] w-[6px] rounded-full bg-[#B25000] dark:bg-[#FF9F0A]" aria-hidden="true" />
                    {t(lang, 'quality.boil_first')}
                  </p>
                )}
              </>
            ) : (
              <p className="mt-1 text-[13px] leading-[1.35] text-[#6C6C70] dark:text-[#98989D]">
                {t(lang, 'detail.nonPipedShort')}
              </p>
            )}
          </div>

          {/* Row 2: Communal Tank (QR) */}
          {communalTank && qrTankMeta && (
            <button
              type="button"
              onClick={() => onOpenTankQr(communalTank.id)}
              className={`ios-press flex min-h-[58px] w-full items-center justify-between gap-3 px-4 py-3 text-left ${
                queueEntry || lastDelivery ? 'ios-hairline-b' : ''
              }`}
            >
              <div className="min-w-0">
                <p className="truncate text-[14px] font-semibold text-[#1C1C1E] dark:text-white">
                  {t(lang, 'detail.communalTank')}
                </p>
                <p className="mt-0.5 truncate text-[13px] text-[#6C6C70] tabular-nums dark:text-[#98989D]">
                  {communalTank.label} · {communalTank.id}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <span
                  className={`inline-flex items-center gap-1.5 text-[12.5px] font-semibold ${qrTankMeta.textClass}`}
                >
                  <span
                    className={`h-[7px] w-[7px] rounded-full ${qrTankMeta.dotClass}`}
                    aria-hidden="true"
                  />
                  {t(lang, qrTankMeta.shortLabelKey)}
                </span>
                <ChevronRight className="h-4 w-4 text-[#8E8E93]" aria-hidden="true" />
              </div>
            </button>
          )}

          {/* Row 3: Fairness Queue Standing */}
          {queueEntry && (
            <button
              type="button"
              onClick={onOpenFairness}
              className={`ios-press flex min-h-[58px] w-full items-center justify-between gap-3 px-4 py-3 text-left ${
                lastDelivery ? 'ios-hairline-b' : ''
              }`}
            >
              <div className="min-w-0">
                <p className="truncate text-[14px] font-semibold text-[#1C1C1E] dark:text-white">
                  {t(lang, 'detail.fairnessRank')}
                </p>
                <p className="mt-0.5 truncate text-[13px] text-[#6C6C70] tabular-nums dark:text-[#98989D]">
                  {queueEntry.verified
                    ? t(lang, 'pin.verifiedBadge')
                    : `${queueEntry.pingCount} ${
                        queueEntry.pingCount === 1
                          ? t(lang, 'detail.pingSingle')
                          : t(lang, 'detail.pingPlural')
                      }`}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <span className="text-[13px] font-semibold text-[#007AFF] tabular-nums dark:text-[#0A84FF]">
                  #{snapshot.queueRank} · {queueEntry.fairness.score}/100
                </span>
                <ChevronRight className="h-4 w-4 text-[#8E8E93]" aria-hidden="true" />
              </div>
            </button>
          )}

          {/* Row 4: Last Completed Delivery + Proof & Resident Arrival Confirmation */}
          {lastDelivery && (
            <div className="space-y-2 px-4 py-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[14px] font-semibold text-[#1C1C1E] dark:text-white">
                      {t(lang, 'detail.lastDelivery')}
                    </span>
                    {lastDelivery.tanodVerified && (
                      <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#248A3D] dark:text-[#30D158]">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        {t(lang, 'proof.tanodVerified')}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[13px] text-[#6C6C70] tabular-nums dark:text-[#98989D]">
                    {t(lang, (FLEET_META[lastDelivery.fleet] || FLEET_META.LGU).labelKey)} ·{' '}
                    {Number(lastDelivery.liters || 0).toLocaleString()} L (~
                    {Number(lastDelivery.containers || 0).toLocaleString()} containers)
                  </p>
                  <p className="mt-0.5 text-[12px] text-[#8E8E93] tabular-nums">
                    {formatShortDateTime(lastDelivery.completedAt)} ·{' '}
                    {t(lang, 'proof.confirmedCount', {
                      count: Number(lastDelivery.arrivedYes) || 0,
                    })}
                    {(Number(lastDelivery.arrivedNo) || 0) > 0
                      ? ` · ${t(lang, 'proof.disputedCount', {
                          count: Number(lastDelivery.arrivedNo) || 0,
                        })}`
                      : ''}
                  </p>
                </div>
                {lastDelivery.photoDataUrl && (
                  <img
                    src={lastDelivery.photoDataUrl}
                    alt="Delivery proof"
                    className="h-12 w-12 shrink-0 rounded-[10px] object-cover ring-1 ring-black/10"
                  />
                )}
              </div>

              <div className="flex items-center justify-between gap-2 pt-0.5">
                <span className="text-[12px] font-medium text-[#6C6C70] dark:text-[#98989D]">
                  {t(lang, 'proof.arrivedQuestion')}
                </span>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    aria-pressed={myDeliveryVote === 'yes'}
                    onClick={() => {
                      if (myDeliveryVote !== 'yes') playLiquidTap('confirm');
                      onVoteDelivery?.(lastDelivery.id, 'yes');
                    }}
                    className={`ios-press inline-flex min-h-[34px] items-center gap-1 rounded-full px-2.5 text-[12px] font-semibold ${
                      myDeliveryVote === 'yes'
                        ? 'lg-pop-burst bg-[#248A3D] text-white dark:bg-[#30D158] dark:text-black'
                        : 'lg-sub-pill text-[#121826] dark:text-white'
                    }`}
                  >
                    <ThumbsUp className="h-3 w-3" aria-hidden="true" />
                    {t(lang, 'proof.yesBtn')}
                  </button>
                  <button
                    type="button"
                    aria-pressed={myDeliveryVote === 'no'}
                    onClick={() => onVoteDelivery?.(lastDelivery.id, 'no')}
                    className={`ios-press inline-flex min-h-[34px] items-center gap-1 rounded-full px-2.5 text-[12px] font-semibold ${
                      myDeliveryVote === 'no'
                        ? 'bg-[#D70015] text-white dark:bg-[#FF453A] dark:text-white'
                        : 'lg-sub-pill text-[#121826] dark:text-white'
                    }`}
                  >
                    <ThumbsDown className="h-3 w-3" aria-hidden="true" />
                    {t(lang, 'proof.noBtn')}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 5. Contextual Quick Actions */}
      <div className="space-y-2 pt-0.5">
        <button
          type="button"
          onClick={onOpenRequest}
          className="ios-btn-primary h-[48px] w-full text-[15px]"
        >
          {t(lang, 'detail.requestForBarangay', { barangay: schedule.barangay })}
        </button>

        <button
          type="button"
          onClick={onOpenSms}
          className="ios-card ios-press flex min-h-[46px] w-full items-center justify-between gap-2 px-4 text-left"
        >
          <span className="inline-flex items-center gap-2 text-[14px] font-medium text-[#1C1C1E] dark:text-white">
            <MessageSquareText
              className="h-[17px] w-[17px] text-[#007AFF] dark:text-[#0A84FF]"
              strokeWidth={1.85}
              aria-hidden="true"
            />
            {t(lang, 'settings.openSms')}
          </span>
          <ChevronRight className="h-4 w-4 text-[#8E8E93]" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

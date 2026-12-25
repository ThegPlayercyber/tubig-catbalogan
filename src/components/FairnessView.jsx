import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ShieldCheck,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { ACCESS_TYPE_META, FLEET_META } from '../data/appConfig.js';
import { t } from '../data/i18n.js';
import PinVerifyModal from './PinVerifyModal.jsx';

function formatDateTime(iso) {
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

export default function FairnessView({
  lang,
  demoMode = false,
  rankedRequests,
  deliveryHistory,
  deliveryVotes = {},
  onVerifyRequest,
  onVoteDelivery,
}) {
  const [subTab, setSubTab] = useState('queue');
  const [historyBarangay, setHistoryBarangay] = useState('');
  const [verifyingRequest, setVerifyingRequest] = useState(null);

  const historyBarangays = useMemo(() => {
    const unique = new Set(deliveryHistory.map((d) => d.barangay));
    return Array.from(unique).sort();
  }, [deliveryHistory]);

  const filteredHistory = useMemo(() => {
    if (!historyBarangay) return deliveryHistory;
    return deliveryHistory.filter((d) => d.barangay === historyBarangay);
  }, [deliveryHistory, historyBarangay]);

  const totalLiters = useMemo(
    () => filteredHistory.reduce((sum, item) => sum + (Number(item.liters) || 0), 0),
    [filteredHistory]
  );

  return (
    <main className="flex-1 space-y-4 px-4 pt-3.5 pb-24">
      {/* True iOS Segmented Control */}
      <div
        role="tablist"
        aria-label={t(lang, 'fair.title')}
        className="ios-segmented grid grid-cols-2 gap-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'queue'}
          onClick={() => setSubTab('queue')}
          className={`ios-press min-h-[34px] px-2 text-[13px] font-semibold tabular-nums ${
            subTab === 'queue'
              ? 'ios-segmented-thumb'
              : 'text-[#6C6C70] dark:text-[#98989D]'
          }`}
        >
          {t(lang, 'fair.tabQueue')} ({rankedRequests.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'history'}
          onClick={() => setSubTab('history')}
          className={`ios-press min-h-[34px] px-2 text-[13px] font-semibold tabular-nums ${
            subTab === 'history'
              ? 'ios-segmented-thumb'
              : 'text-[#6C6C70] dark:text-[#98989D]'
          }`}
        >
          {t(lang, 'fair.tabHistory')} ({deliveryHistory.length})
        </button>
      </div>

      {subTab === 'queue' ? (
        <section aria-label={t(lang, 'fair.queueHeading')} className="space-y-3">
          <p className="px-1 text-[13px] leading-[1.35] text-[#6C6C70] dark:text-[#98989D]">
            {t(lang, 'fair.howScored')}
          </p>

          {rankedRequests.length === 0 ? (
            <div className="ios-card px-4 py-10 text-center">
              <CheckCircle2
                className="mx-auto mb-2 h-7 w-7 text-[#248A3D] dark:text-[#30D158]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <p className="text-[15px] font-medium text-[#1C1C1E] dark:text-white">
                {t(lang, 'fair.queueEmpty')}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {rankedRequests.map((req, index) => {
                const access = ACCESS_TYPE_META[req.accessType] || ACCESS_TYPE_META.roadside;
                const score = req.fairness?.score ?? 0;
                const scoreColor =
                  score >= 75
                    ? 'text-[#D70015] dark:text-[#FF453A]'
                    : score >= 55
                      ? 'text-[#B25000] dark:text-[#FF9F0A]'
                      : 'text-[#1C1C1E] dark:text-white';
                const reasonText = (req.fairness?.reasons || [])
                  .map((r) => t(lang, r.key, r.vars))
                  .join(' · ');

                return (
                  <article key={req.id} className="ios-card p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-baseline gap-2.5">
                        <span className="text-[15px] font-semibold text-[#8E8E93] tabular-nums">
                          {index + 1}
                        </span>
                        <div className="min-w-0">
                          <h3 className="truncate text-[17px] leading-snug font-semibold tracking-[-0.015em] text-[#1C1C1E] dark:text-white">
                            {req.barangay}
                          </h3>
                          <p className="text-[13px] font-normal text-[#6C6C70] dark:text-[#98989D]">
                            {req.purok} · {t(lang, access.shortLabelKey)}
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0 text-right tabular-nums">
                        <span className={`block text-[22px] leading-none font-bold ${scoreColor}`}>
                          {score}
                        </span>
                        <span className="mt-0.5 block text-[11px] font-normal text-[#8E8E93]">
                          / 100
                        </span>
                      </div>
                    </div>

                    {/* Single clean metadata line (replaces 5–6 rainbow pills!) */}
                    <p className="mt-2.5 text-[13px] leading-[1.4] text-[#6C6C70] tabular-nums dark:text-[#98989D]">
                      {reasonText}
                    </p>

                    {/* Status line (max 1 status indicator + sync note if pending) */}
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] font-medium">
                      {req.verified ? (
                        <span className="inline-flex items-center gap-1 text-[#248A3D] dark:text-[#30D158]">
                          <ShieldCheck className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                          {t(lang, 'pin.verifiedBadge')}
                        </span>
                      ) : (
                        <span className="text-[#6C6C70] tabular-nums dark:text-[#98989D]">
                          {req.pingCount === 1
                            ? t(lang, 'fair.pingSingle')
                            : t(lang, 'fair.pingsCount', { count: req.pingCount })}
                        </span>
                      )}

                      {req.assignedTruckId && (
                        <span className="text-[#007AFF] dark:text-[#0A84FF]">
                          · {t(lang, 'fair.assigned')}
                        </span>
                      )}

                      {req.syncState === 'pending' && (
                        <span className="text-[#B25000] dark:text-[#FF9F0A]">
                          · {t(lang, 'sync.pending')}
                        </span>
                      )}

                      {req.syncState === 'synced' && (
                        <span className="text-[#248A3D] dark:text-[#30D158]">
                          · {t(lang, 'sync.synced')}
                        </span>
                      )}
                    </div>

                    {!req.verified && (
                      <div className="ios-hairline-t mt-3 pt-2.5">
                        <button
                          type="button"
                          onClick={() => setVerifyingRequest(req)}
                          className="ios-press min-h-[36px] w-full text-center text-[14px] font-medium text-[#007AFF] dark:text-[#0A84FF]"
                        >
                          {t(lang, 'pin.verifyBtn')}
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      ) : (
        <section aria-label={t(lang, 'fair.historyHeading')} className="space-y-3">
          <div className="flex items-baseline justify-between gap-2 px-1">
            <h2 className="text-[15px] font-semibold text-[#1C1C1E] dark:text-white">
              {t(lang, 'fair.historyHeading')}
            </h2>
            <span className="text-[13px] font-normal text-[#6C6C70] tabular-nums dark:text-[#98989D]">
              {totalLiters.toLocaleString()} L · {filteredHistory.length}
            </span>
          </div>

          <div className="ios-card relative">
            <select
              aria-label={t(lang, 'search.dropdownLabel')}
              value={historyBarangay}
              onChange={(e) => setHistoryBarangay(e.target.value)}
              className="custom-select w-full bg-transparent pr-10 pl-4 text-[15px] font-medium text-[#1C1C1E] focus:outline-none dark:text-white"
            >
              <option value="">{t(lang, 'fair.historyFilterAll')}</option>
              {historyBarangays.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-[#8E8E93]"
              aria-hidden="true"
            />
          </div>

          {filteredHistory.length === 0 ? (
            <div className="ios-card px-4 py-8 text-center text-[14px] text-[#6C6C70] dark:text-[#98989D]">
              {t(lang, 'fair.historyEmpty')}
            </div>
          ) : (
            <div className="ios-grouped">
              {filteredHistory.map((item, idx) => {
                const access = ACCESS_TYPE_META[item.accessType] || ACCESS_TYPE_META.roadside;
                const fleet = FLEET_META[item.fleet] || FLEET_META.LGU;
                const myVote = deliveryVotes[item.id] || null;
                const yesCount = Number(item.arrivedYes) || 0;
                const noCount = Number(item.arrivedNo) || 0;

                return (
                  <article
                    key={item.id}
                    className={`space-y-2.5 p-4 ${
                      idx < filteredHistory.length - 1 ? 'ios-hairline-b' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="truncate text-[16px] font-semibold text-[#1C1C1E] dark:text-white">
                            {item.barangay}
                          </h3>
                          {item.tanodVerified && (
                            <span className="inline-flex items-center gap-0.5 text-[11.5px] font-semibold text-[#248A3D] dark:text-[#30D158]">
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              {t(lang, 'proof.tanodVerified')}
                            </span>
                          )}
                        </div>
                        <p className="text-[13px] font-normal text-[#6C6C70] dark:text-[#98989D]">
                          {item.purok} · {t(lang, access.shortLabelKey)}
                        </p>
                        <p className="mt-1 text-[12.5px] font-normal text-[#8E8E93] tabular-nums">
                          {t(lang, fleet.labelKey)} · {formatDateTime(item.completedAt)}
                        </p>
                      </div>

                      <div className="shrink-0 text-right tabular-nums">
                        <span className="block text-[15px] font-semibold text-[#1C1C1E] dark:text-white">
                          {Number(item.liters).toLocaleString()} L
                        </span>
                        <span className="block text-[12px] font-normal text-[#6C6C70] dark:text-[#98989D]">
                          {t(lang, 'fair.containersApprox', {
                            count: item.containers,
                          })}
                        </span>
                      </div>
                    </div>

                    {item.photoDataUrl && (
                      <img
                        src={item.photoDataUrl}
                        alt={`Proof of delivery for ${item.barangay}`}
                        className="h-28 w-full rounded-[12px] object-cover ring-1 ring-black/10"
                      />
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                      <span className="text-[12px] font-medium text-[#6C6C70] tabular-nums dark:text-[#98989D]">
                        {t(lang, 'proof.confirmedCount', { count: yesCount })}
                        {noCount > 0 && ` · ${t(lang, 'proof.disputedCount', { count: noCount })}`}
                        {noCount >= 3 && (
                          <span className="ml-1 font-semibold text-[#D70015] dark:text-[#FF453A]">
                            · {t(lang, 'proof.flaggedDispute')}
                          </span>
                        )}
                      </span>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          aria-pressed={myVote === 'yes'}
                          onClick={() => onVoteDelivery?.(item.id, 'yes')}
                          className={`ios-press inline-flex min-h-[34px] items-center gap-1 rounded-full px-2.5 text-[12px] font-semibold ${
                            myVote === 'yes'
                              ? 'bg-[#248A3D] text-white dark:bg-[#30D158] dark:text-black'
                              : 'bg-black/[0.06] text-[#1C1C1E] dark:bg-[#2C2C2E] dark:text-white'
                          }`}
                        >
                          <ThumbsUp className="h-3 w-3" aria-hidden="true" />
                          {t(lang, 'proof.yesBtn')}
                        </button>
                        <button
                          type="button"
                          aria-pressed={myVote === 'no'}
                          onClick={() => onVoteDelivery?.(item.id, 'no')}
                          className={`ios-press inline-flex min-h-[34px] items-center gap-1 rounded-full px-2.5 text-[12px] font-semibold ${
                            myVote === 'no'
                              ? 'bg-[#D70015] text-white dark:bg-[#FF453A] dark:text-white'
                              : 'bg-black/[0.06] text-[#1C1C1E] dark:bg-[#2C2C2E] dark:text-white'
                          }`}
                        >
                          <ThumbsDown className="h-3 w-3" aria-hidden="true" />
                          {t(lang, 'proof.noBtn')}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      <PinVerifyModal
        request={verifyingRequest}
        lang={lang}
        demoMode={demoMode}
        onClose={() => setVerifyingRequest(null)}
        onVerify={onVerifyRequest}
      />
    </main>
  );
}

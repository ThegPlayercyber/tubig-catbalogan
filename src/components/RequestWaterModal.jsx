import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  X,
} from 'lucide-react';
import {
  QUICK_PUROK_CHIPS,
  SEVERITY_OPTIONS,
} from '../data/appConfig.js';
import { BARANGAY_CATALOG } from '../data/catbaloganData.js';
import { t } from '../data/i18n.js';
import { buildReqSms } from '../utils/smsProtocol.js';
import { playLiquidTap } from '../utils/liquidSound.js';
import SmsFallbackCard from './SmsFallbackCard.jsx';

function formatCooldown(remainingMinutes, lang) {
  const hrs = Math.floor(remainingMinutes / 60);
  const mins = remainingMinutes % 60;
  if (hrs > 0) {
    return t(lang, 'req.hoursMinutesLeft', { hours: hrs, mins });
  }
  return t(lang, 'req.minutesLeft', { mins: Math.max(1, mins) });
}

export default function RequestWaterModal({
  isOpen,
  lang,
  defaultBarangay,
  defaultPurok,
  onClose,
  onSubmitRequest,
  onGoToFairness,
}) {
  const [barangay, setBarangay] = useState(
    defaultBarangay || BARANGAY_CATALOG[0]?.name || 'Brgy. Mercedes'
  );
  const [purok, setPurok] = useState(defaultPurok || 'Purok 6');
  const [accessType, setAccessType] = useState('roadside');
  const [severity, setSeverity] = useState('dry_24h');
  const [errorMsg, setErrorMsg] = useState('');
  const [shakeTick, setShakeTick] = useState(0);
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    if (
      defaultBarangay &&
      BARANGAY_CATALOG.some((b) => b.name === defaultBarangay)
    ) {
      setBarangay(defaultBarangay);
    }
    if (defaultPurok) {
      setPurok(defaultPurok);
    }
    setErrorMsg('');
    setResult(null);
  }, [isOpen, defaultBarangay, defaultPurok]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanPurok = purok.trim();
    if (!cleanPurok) {
      setErrorMsg(t(lang, 'req.missingPurok'));
      setShakeTick((n) => n + 1);
      playLiquidTap('error');
      return;
    }

    const res = onSubmitRequest({
      barangay,
      purok: cleanPurok,
      accessType,
      severity,
    });

    if (!res.ok && res.reason === 'rate_limited') {
      setErrorMsg(
        t(lang, 'req.rateLimited', {
          barangay: res.barangay,
          purok: res.purok,
          time: formatCooldown(res.remainingMinutes, lang),
        })
      );
      setShakeTick((n) => n + 1);
      playLiquidTap('error');
      return;
    }

    if (res.ok) {
      playLiquidTap('confirm');
      setResult(res);
    }
  };

  return (
    <div
      className="ios-sheet-backdrop lg-backdrop-in fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="request-modal-title"
      onClick={onClose}
    >
      <div
        className="ios-sheet lg-sheet-in pb-safe max-h-[92dvh] w-full max-w-md overflow-y-auto px-4 pt-2.5 pb-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ios-grabber sm:hidden" aria-hidden="true" />

        {/* Sheet Header */}
        <div className="flex items-start justify-between gap-2 pb-3">
          <div className="min-w-0">
            <h2
              id="request-modal-title"
              className="text-[20px] leading-tight font-bold tracking-[-0.02em] text-[#000000] dark:text-white"
            >
              {t(lang, 'req.title')}
            </h2>
            <p className="mt-0.5 text-[13px] leading-snug text-[#6C6C70] dark:text-[#98989D]">
              {t(lang, 'req.subtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t(lang, 'req.close')}
            className="ios-press flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full text-[#6C6C70] dark:text-[#98989D]"
          >
            <X className="h-5 w-5" strokeWidth={1.9} aria-hidden="true" />
          </button>
        </div>

        {result ? (
          <div className="ios-card space-y-4 p-6 text-center">
            <span className="lg-pop-burst mx-auto inline-flex rounded-full text-[#248A3D] dark:text-[#30D158]">
              <CheckCircle2
                className="h-12 w-12"
                strokeWidth={1.6}
                aria-hidden="true"
              />
            </span>
            <div>
              <h3 className="text-[19px] font-semibold tracking-[-0.015em] text-[#1C1C1E] dark:text-white">
                {t(lang, 'req.successTitle')}
              </h3>
              <p className="mt-1 text-[14px] leading-relaxed text-[#6C6C70] tabular-nums dark:text-[#98989D]">
                {t(lang, 'req.successBody', {
                  barangay: result.barangay,
                  purok: result.purok,
                  count: result.pingCount,
                })}
              </p>
            </div>
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onGoToFairness();
                }}
                className="ios-btn-primary min-h-[50px] w-full text-[16px]"
              >
                {t(lang, 'req.viewQueue')}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="lg-sub-pill ios-press min-h-[44px] w-full rounded-full text-[15px] font-medium text-[#121826] dark:text-white"
              >
                {t(lang, 'req.done')}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Grouped Section 1: Barangay & Purok */}
            <div>
              <p className="ios-section-header">
                1. {t(lang, 'req.barangay')} &amp; {t(lang, 'req.purok')}
              </p>
              <div className="ios-grouped">
                <div className="ios-hairline-b relative px-4 py-1">
                  <label htmlFor="req-barangay" className="sr-only">
                    {t(lang, 'req.barangay')}
                  </label>
                  <select
                    id="req-barangay"
                    value={barangay}
                    onChange={(e) => {
                      setBarangay(e.target.value);
                      setErrorMsg('');
                    }}
                    className="custom-select w-full bg-transparent pr-8 text-[15px] font-medium text-[#1C1C1E] focus:outline-none dark:text-white"
                  >
                    {BARANGAY_CATALOG.map((b) => (
                      <option key={b.name} value={b.name}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute top-1/2 right-4 h-4 w-4 -translate-y-1/2 text-[#8E8E93]"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                </div>

                <div className="px-4 py-3">
                  <label htmlFor="req-purok" className="sr-only">
                    {t(lang, 'req.purok')}
                  </label>
                  <input
                    id="req-purok"
                    type="text"
                    value={purok}
                    onChange={(e) => {
                      setPurok(e.target.value);
                      setErrorMsg('');
                    }}
                    placeholder={t(lang, 'req.purokPlaceholder')}
                    className="ios-input min-h-[44px] w-full px-3.5 text-[15px] font-normal"
                  />
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    {QUICK_PUROK_CHIPS.map((chip) => {
                      const active =
                        purok.trim().toLowerCase() === chip.toLowerCase();
                      return (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => {
                            setPurok(chip);
                            setErrorMsg('');
                          }}
                          className={`ios-press min-h-[36px] shrink-0 rounded-full px-3 text-[13px] font-medium ${
                            active
                              ? 'bg-[#007AFF] text-white dark:bg-[#0A84FF]'
                              : 'lg-sub-pill text-[#121826] dark:text-white'
                          }`}
                        >
                          {chip}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Grouped Section 2: Location Access Type */}
            <div>
              <p className="ios-section-header">
                2. {t(lang, 'access.label')}
              </p>
              <div className="ios-grouped">
                {[
                  {
                    id: 'roadside',
                    title: t(lang, 'access.roadside'),
                    desc: t(lang, 'access.roadsideDesc'),
                  },
                  {
                    id: 'interior',
                    title: t(lang, 'access.interior'),
                    desc: t(lang, 'access.interiorDesc'),
                  },
                ].map((opt, idx) => {
                  const active = accessType === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setAccessType(opt.id)}
                      className={`ios-press flex min-h-[58px] w-full items-center justify-between gap-3 px-4 py-3 text-left ${
                        idx === 0 ? 'ios-hairline-b' : ''
                      }`}
                    >
                      <span className="min-w-0">
                        <span className="block text-[15px] font-medium text-[#1C1C1E] dark:text-white">
                          {opt.title}
                        </span>
                        <span className="mt-0.5 block text-[13px] leading-snug text-[#6C6C70] dark:text-[#98989D]">
                          {opt.desc}
                        </span>
                      </span>
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                          active
                            ? 'bg-[#007AFF] text-white dark:bg-[#0A84FF]'
                            : 'ring-1 ring-[#C7C7CC] dark:ring-[#48484A]'
                        }`}
                        aria-hidden="true"
                      >
                        {active && <Check className="h-3.5 w-3.5" strokeWidth={2.5} />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Grouped Section 3: Water Severity */}
            <div>
              <p className="ios-section-header">
                3. {t(lang, 'severity.label')}
              </p>
              <div className="ios-grouped">
                {SEVERITY_OPTIONS.map((opt, idx) => {
                  const active = severity === opt;
                  const dotColor =
                    opt === 'dry_3d'
                      ? 'bg-[#D70015] dark:bg-[#FF453A]'
                      : opt === 'dry_24h'
                        ? 'bg-[#B25000] dark:bg-[#FF9F0A]'
                        : 'bg-[#8E8E93]';
                  return (
                    <button
                      key={opt}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSeverity(opt)}
                      className={`ios-press flex min-h-[48px] w-full items-center justify-between gap-3 px-4 py-2.5 text-left ${
                        idx < SEVERITY_OPTIONS.length - 1 ? 'ios-hairline-b' : ''
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5 text-[15px] font-normal text-[#1C1C1E] dark:text-white">
                        <span
                          className={`h-[7px] w-[7px] rounded-full ${dotColor}`}
                          aria-hidden="true"
                        />
                        {t(lang, `severity.${opt}`)}
                      </span>
                      {active && (
                        <Check
                          className="h-4 w-4 text-[#007AFF] dark:text-[#0A84FF]"
                          strokeWidth={2.4}
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {errorMsg && (
              <div
                key={shakeTick}
                role="alert"
                className="lg-shake-x flex items-start gap-2 rounded-[14px] bg-[#D70015]/[0.09] px-3.5 py-2.5 text-[13px] font-medium text-[#D70015] dark:bg-[#FF453A]/[0.16] dark:text-[#FF6961]"
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  strokeWidth={1.9}
                  aria-hidden="true"
                />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              className="ios-btn-primary h-[50px] w-full text-[16px]"
            >
              {t(lang, 'req.submit')}
            </button>

            <SmsFallbackCard
              lang={lang}
              smsBody={buildReqSms({
                barangay,
                purok,
                accessType,
                severity,
              })}
            />
          </form>
        )}
      </div>
    </div>
  );
}

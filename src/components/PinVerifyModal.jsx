import { useEffect, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { t } from '../data/i18n.js';
import { UNIVERSAL_BARANGAY_PIN } from '../data/catbaloganData.js';
import { playLiquidTap } from '../utils/liquidSound.js';

export default function PinVerifyModal({ request, lang, demoMode = false, onClose, onVerify }) {
  const [pin, setPin] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [shakeTick, setShakeTick] = useState(0);

  useEffect(() => {
    setPin('');
    setErrorMsg('');
  }, [request?.id]);

  useEffect(() => {
    if (!request) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [request, onClose]);

  if (!request) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const res = onVerify(request.id, pin);
    if (!res.ok) {
      setErrorMsg(t(lang, 'pin.invalid'));
      setShakeTick((n) => n + 1);
      playLiquidTap('error');
      return;
    }
    playLiquidTap('confirm');
    onClose();
  };

  return (
    <div
      className="ios-sheet-backdrop lg-backdrop-in fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pin-modal-title"
      onClick={onClose}
    >
      <div
        className="ios-sheet lg-materialize-in pb-safe w-full max-w-sm px-4 pt-2.5 pb-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ios-grabber sm:hidden" aria-hidden="true" />

        <div className="flex items-start justify-between gap-2 pb-2">
          <div className="min-w-0">
            <h2
              id="pin-modal-title"
              className="text-[20px] leading-tight font-bold tracking-[-0.02em] text-[#000000] dark:text-white"
            >
              {t(lang, 'pin.title')}
            </h2>
            <p className="mt-1 text-[13px] leading-snug text-[#6C6C70] dark:text-[#98989D]">
              {t(lang, 'pin.subtitle', {
                barangay: request.barangay,
                purok: request.purok,
              })}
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

        <form onSubmit={handleSubmit} className="mt-2 space-y-3">
          <div
            key={shakeTick}
            className={`ios-card p-4 ${shakeTick > 0 && errorMsg ? 'lg-shake-x' : ''}`}
          >
            <label
              htmlFor="brgy-pin-input"
              className="mb-2 block text-center text-[13px] font-medium text-[#6C6C70] dark:text-[#98989D]"
            >
              {t(lang, 'pin.label')}
            </label>
            <input
              id="brgy-pin-input"
              type="password"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={4}
              value={pin}
              onChange={(e) => {
                setPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                setErrorMsg('');
              }}
              placeholder={t(lang, 'pin.placeholder')}
              autoFocus
              className="ios-input min-h-[54px] w-full px-4 text-center text-[24px] font-semibold tracking-[0.45em] tabular-nums"
            />
            {demoMode && UNIVERSAL_BARANGAY_PIN === '0000' && (
              <p className="mt-2.5 text-center text-[12px] font-normal text-[#6C6C70] dark:text-[#98989D]">
                {t(lang, 'pin.demoHint')}
              </p>
            )}
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[14px] bg-[#D70015]/[0.09] px-3.5 py-2.5 text-[13px] font-medium text-[#D70015] dark:bg-[#FF453A]/[0.16] dark:text-[#FF6961]"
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
            {t(lang, 'pin.submit')}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="lg-sub-pill ios-press min-h-[44px] w-full rounded-full text-[15px] font-medium text-[#121826] dark:text-white"
          >
            {t(lang, 'pin.cancel')}
          </button>
        </form>
      </div>
    </div>
  );
}

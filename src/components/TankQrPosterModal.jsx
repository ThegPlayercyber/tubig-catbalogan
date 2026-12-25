import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Check, Copy, Cpu, Printer, X } from 'lucide-react';
import { t } from '../data/i18n.js';
import { playLiquidTap } from '../utils/liquidSound.js';

export default function TankQrPosterModal({ tank, lang, onClose }) {
  const [copied, setCopied] = useState(false);

  if (!tank) return null;

  const tankUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}?tank=${encodeURIComponent(tank.id)}`
      : `?tank=${encodeURIComponent(tank.id)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(tankUrl);
      setCopied(true);
      playLiquidTap('confirm');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      className="ios-sheet-backdrop lg-backdrop-in fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-poster-title"
      onClick={onClose}
    >
      <div
        className="ios-sheet lg-sheet-in pb-safe max-h-[92dvh] w-full max-w-sm overflow-y-auto px-4 pt-2.5 pb-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ios-grabber no-print sm:hidden" aria-hidden="true" />

        <div className="no-print flex items-center justify-between gap-2 pb-2.5">
          <span className="text-[15px] font-semibold text-[#1C1C1E] tabular-nums dark:text-white">
            {tank.id}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label={t(lang, 'req.close')}
            className="ios-press flex h-[44px] w-[44px] items-center justify-center rounded-full text-[#6C6C70] dark:text-[#98989D]"
          >
            <X className="h-5 w-5" strokeWidth={1.9} aria-hidden="true" />
          </button>
        </div>

        {/* Pure-white weatherproof mini-poster preserved in Light & Dark Mode */}
        <div className="qr-poster-printable overflow-hidden rounded-[20px] ring-1 ring-black/10">
          <div className="qr-poster-surface bg-white p-5 text-center text-black">
            <p className="text-[12px] font-semibold text-[#007AFF]">
              {t(lang, 'qr.posterSub')}
            </p>
            <h2
              id="qr-poster-title"
              className="mt-1 text-[19px] leading-tight font-bold tracking-[-0.015em] text-black"
            >
              {t(lang, 'qr.posterScanHeading')}
            </h2>

            <div className="mx-auto my-4 inline-flex rounded-[16px] bg-white p-3 ring-2 ring-black">
              <QRCodeSVG
                value={tankUrl}
                size={180}
                level="M"
                includeMargin={false}
                bgColor="#FFFFFF"
                fgColor="#000000"
              />
            </div>

            <p className="text-[16px] font-semibold text-black">
              {tank.barangay} — {tank.purok}
            </p>
            <p className="mt-0.5 text-[13px] font-normal text-[#3A3A3C]">
              {tank.label}
            </p>
            <p className="mt-1.5 inline-block rounded-md bg-black px-2.5 py-0.5 text-[12px] font-semibold tracking-wide text-white tabular-nums">
              {tank.id}
            </p>

            <p className="mt-3 text-[12px] leading-snug text-[#48484A]">
              {t(lang, 'qr.posterHow')}
            </p>

            <div className="mt-3 flex items-center justify-center gap-1.5 border-t border-black/10 pt-2.5 text-[11px] font-medium text-[#48484A]">
              <Cpu className="h-3.5 w-3.5 shrink-0 text-[#007AFF]" strokeWidth={1.75} aria-hidden="true" />
              <span>{t(lang, 'qr.posterHardwareNote')}</span>
            </div>
          </div>
        </div>

        {/* Non-print Actions */}
        <div className="no-print mt-4 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className="lg-sub-pill ios-press inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-full px-3 text-[14px] font-semibold text-[#121826] dark:text-white"
          >
            {copied ? (
              <>
                <Check className="lg-icon-pop h-4 w-4 text-[#248A3D] dark:text-[#30D158]" strokeWidth={2.2} aria-hidden="true" />
                {t(lang, 'qr.copied')}
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                {t(lang, 'qr.copyLinkBtn')}
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="ios-btn-primary inline-flex min-h-[46px] items-center justify-center gap-1.5 px-3 text-[14px]"
          >
            <Printer className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            {t(lang, 'qr.printBtn')}
          </button>
        </div>
      </div>
    </div>
  );
}

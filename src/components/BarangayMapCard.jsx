import { useEffect, useState } from 'react';
import { ChevronRight, ExternalLink, Map as MapIcon, MapPin, WifiOff } from 'lucide-react';
import { t } from '../data/i18n.js';

export default function BarangayMapCard({
  schedule,
  isOnline,
  hideEmbed = false,
  lang,
  onOpenLiveMap,
}) {
  const hasCoords =
    Array.isArray(schedule?.coords) &&
    schedule.coords.length === 2 &&
    Number.isFinite(schedule.coords[0]) &&
    Number.isFinite(schedule.coords[1]);

  const lat = hasCoords ? schedule.coords[0] : 11.7753;
  const lng = hasCoords ? schedule.coords[1] : 124.8829;
  const coordsLabel = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;

  const embedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(
    `${lat},${lng}`
  )}&z=16&output=embed`;
  const externalUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${lat},${lng}`
  )}`;

  const [iframeLoaded, setIframeLoaded] = useState(false);

  useEffect(() => {
    setIframeLoaded(false);
  }, [schedule?.id, lat, lng, hideEmbed, isOnline]);

  return (
    <section
      aria-label={t(lang, 'detail.mapTitle')}
      className="ios-card overflow-hidden"
    >
      {/* Header: Drop-off Landmark + Coords */}
      <div className="flex items-start gap-2.5 px-4 py-3">
        <MapPin
          className="mt-0.5 h-[17px] w-[17px] shrink-0 text-[#007AFF] dark:text-[#0A84FF]"
          strokeWidth={2}
          aria-hidden="true"
        />
        <div className="min-w-0">
          <h3 className="text-[15px] leading-snug font-semibold text-[#1C1C1E] dark:text-white">
            {schedule.dropOff}
          </h3>
          <p className="mt-0.5 text-[12px] font-normal text-[#6C6C70] tabular-nums dark:text-[#98989D]">
            {t(lang, 'detail.mapDropOff')} · {coordsLabel}
          </p>
        </div>
      </div>

      {/* Keyless Google Maps Embed with calm shimmer loading + cross-fade */}
      <div
        className="relative z-0 h-[200px] w-full overflow-hidden bg-[#D3DFEC] dark:bg-[#161C26]"
        style={{ contain: 'layout paint', isolation: 'isolate' }}
      >
        {isOnline && hasCoords && !hideEmbed ? (
          <>
            {!iframeLoaded && (
              <div
                aria-hidden="true"
                className="lg-shimmer absolute inset-0 flex flex-col items-center justify-center gap-1.5"
              >
                <MapPin
                  className="h-5 w-5 text-[#007AFF]/70 dark:text-[#0A84FF]/80"
                  strokeWidth={1.85}
                />
                <span className="text-[11.5px] font-medium text-[#4E5B6E] tabular-nums dark:text-[#A1ACBD]">
                  {coordsLabel}
                </span>
              </div>
            )}
            <iframe
              key={`${schedule.id}-${lat}-${lng}`}
              title={`${schedule.barangay} — ${schedule.dropOff}`}
              src={embedUrl}
              loading="lazy"
              onLoad={() => setIframeLoaded(true)}
              referrerPolicy="no-referrer-when-downgrade"
              className={`relative z-[1] h-[200px] w-full border-0 bg-transparent transition-opacity duration-300 ${
                iframeLoaded ? 'opacity-100' : 'opacity-0'
              }`}
            />
          </>
        ) : hideEmbed ? (
          <div className="flex h-full flex-col items-center justify-center px-5 text-center opacity-70">
            <MapPin
              className="mb-1.5 h-5 w-5 text-[#007AFF] dark:text-[#0A84FF]"
              strokeWidth={1.8}
              aria-hidden="true"
            />
            <p className="text-[12.5px] font-medium text-[#4E5B6E] tabular-nums dark:text-[#A1ACBD]">
              {coordsLabel}
            </p>
          </div>
        ) : (
          <div className="flex h-full flex-col items-center justify-center px-5 text-center">
            <WifiOff
              className="mb-2 h-6 w-6 text-[#6C6C70] dark:text-[#98989D]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <p className="text-[14px] font-semibold text-[#1C1C1E] dark:text-white">
              {t(lang, 'detail.mapOfflineTitle')}
            </p>
            <p className="mt-0.5 text-[12.5px] text-[#6C6C70] tabular-nums dark:text-[#98989D]">
              {coordsLabel}
            </p>
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="ios-hairline-t grid grid-cols-2 divide-x divide-black/[0.08] dark:divide-white/[0.1]">
        <a
          href={externalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="ios-press inline-flex min-h-[46px] items-center justify-center gap-1.5 px-2 text-[13px] font-semibold text-[#007AFF] dark:text-[#0A84FF]"
        >
          <ExternalLink className="h-[15px] w-[15px] shrink-0" strokeWidth={2} aria-hidden="true" />
          <span className="truncate">{t(lang, 'detail.openGoogleMaps')}</span>
        </a>

        <button
          type="button"
          onClick={() => onOpenLiveMap(schedule.id)}
          className="ios-press inline-flex min-h-[46px] items-center justify-center gap-1 px-2 text-[13px] font-semibold text-[#1C1C1E] dark:text-white"
        >
          <MapIcon className="h-[15px] w-[15px] shrink-0 text-[#6C6C70] dark:text-[#98989D]" strokeWidth={1.9} aria-hidden="true" />
          <span className="truncate">{t(lang, 'detail.liveCityMap')}</span>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#8E8E93]" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}

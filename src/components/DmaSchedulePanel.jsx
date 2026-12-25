import { useMemo } from 'react';
import { ChevronRight } from 'lucide-react';
import { DMA_STATUS_META } from '../data/appConfig.js';
import { BARANGAY_CATALOG } from '../data/catbaloganData.js';
import { t } from '../data/i18n.js';

function getDisplayWindow(zone, lang) {
  const raw = zone.window?.[lang] || '';
  if (zone.status === 'active_flow' && /^(paused|low pressure|naka-pausa)/i.test(raw)) {
    return lang === 'war'
      ? 'May Tubig Yana — Normal nga linya han TCC'
      : 'Flowing Now — Active TCC line window';
  }
  return raw;
}

function getDisplayNote(zone, lang) {
  const raw = zone.sourceNote?.[lang] || '';
  if (
    zone.status === 'active_flow' &&
    /(turbidity pause|pump repair|heavy rain turbidity|lubog|uba nga bomba)/i.test(raw)
  ) {
    return lang === 'war' ? 'Normal nga presyon han TCC' : 'Normal TCC line pressure';
  }
  return raw;
}

export default function DmaSchedulePanel({
  lang,
  dmaZones,
  selectedBarangayName = '',
  onClearFilter,
  onSwitchToTrucks,
}) {
  const selectedCatalogEntry = useMemo(
    () =>
      selectedBarangayName
        ? BARANGAY_CATALOG.find(
            (b) => b.name.toLowerCase() === selectedBarangayName.toLowerCase()
          ) || null
        : null,
    [selectedBarangayName]
  );

  const filteredZones = useMemo(() => {
    if (!selectedBarangayName) return dmaZones;
    const lower = selectedBarangayName.toLowerCase();
    const bare = lower.replace(/^brgy\.?\s*/i, '');
    return dmaZones.filter((zone) => {
      const covered = zone.coveredBarangays.some(
        (b) => b.toLowerCase() === lower
      );
      const nameMatch = zone.zoneName.toLowerCase().includes(bare);
      return covered || nameMatch;
    });
  }, [dmaZones, selectedBarangayName]);

  const showNonPiped =
    Boolean(selectedBarangayName) &&
    filteredZones.length === 0 &&
    Boolean(selectedCatalogEntry);

  return (
    <div className="space-y-3">
      {/* Non-Piped Info Card */}
      {showNonPiped && (
        <section className="ios-card space-y-3 p-4">
          <div>
            <h3 className="text-[16px] font-semibold text-[#1C1C1E] dark:text-white">
              {t(lang, 'dma.nonPipedTitle')}
            </h3>
            <p className="mt-1 text-[14px] leading-[1.4] text-[#6C6C70] dark:text-[#98989D]">
              {t(lang, 'dma.nonPipedBody', {
                barangay: selectedCatalogEntry.name,
              })}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSwitchToTrucks(selectedCatalogEntry.name)}
            className="ios-btn-primary min-h-[46px] w-full px-4 text-[15px]"
          >
            {t(lang, 'dma.switchToTrucks')}
          </button>
        </section>
      )}

      {/* Inset Grouped DMA Zone List */}
      {filteredZones.length > 0 ? (
        <section aria-label="TCC DMA piped water schedules" className="ios-grouped">
          {filteredZones.map((zone, idx) => {
            const meta =
              DMA_STATUS_META[zone.status] || DMA_STATUS_META.scheduled_window;

            return (
              <article
                key={zone.id}
                className={`p-4 ${idx < filteredZones.length - 1 ? 'ios-hairline-b' : ''}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-[16px] leading-snug font-semibold tracking-[-0.015em] text-[#1C1C1E] dark:text-white">
                      {zone.zoneName}
                    </h3>
                    <p className="mt-0.5 text-[13px] font-normal text-[#6C6C70] tabular-nums dark:text-[#98989D]">
                      {zone.code} · {zone.coveredBarangays.length} brgy
                    </p>
                  </div>

                  <span
                    className={`mt-0.5 inline-flex shrink-0 items-center gap-1.5 text-[12.5px] font-medium whitespace-nowrap ${meta.textClass}`}
                  >
                    <span
                      className={`h-[7px] w-[7px] rounded-full ${meta.dotClass} ${
                        zone.status === 'active_flow' ? 'status-dot-pulse' : ''
                      }`}
                      aria-hidden="true"
                    />
                    {t(lang, meta.labelKey)}
                  </span>
                </div>

                <p className="mt-2 text-[15px] font-medium text-[#1C1C1E] tabular-nums dark:text-white/95">
                  {getDisplayWindow(zone, lang)}
                </p>
                <p className="mt-0.5 text-[13px] font-normal text-[#6C6C70] dark:text-[#98989D]">
                  {getDisplayNote(zone, lang)} ·{' '}
                  {t(lang, 'card.updated', { time: zone.updatedAt?.[lang] })}
                </p>
              </article>
            );
          })}
        </section>
      ) : (
        !showNonPiped && (
          <div className="ios-card px-4 py-8 text-center">
            <p className="text-[15px] font-medium text-[#1C1C1E] dark:text-white">
              {t(lang, 'dma.emptyTitle')}
            </p>
            <button
              type="button"
              onClick={onClearFilter}
              className="ios-press mt-3 inline-flex min-h-[40px] items-center text-[15px] font-medium text-[#007AFF] dark:text-[#0A84FF]"
            >
              {t(lang, 'empty.reset')}
            </button>
          </div>
        )
      )}

      {/* Calm Footer Row */}
      {!showNonPiped && (
        <div className="ios-card flex items-center justify-between gap-3 px-4 py-3">
          <p className="text-[13px] leading-[1.35] text-[#6C6C70] dark:text-[#98989D]">
            {t(lang, 'dma.footerNotice')}
          </p>
          <button
            type="button"
            onClick={() => onSwitchToTrucks('')}
            className="ios-press inline-flex shrink-0 items-center gap-0.5 text-[14px] font-medium text-[#007AFF] dark:text-[#0A84FF]"
          >
            <span>{t(lang, 'sched.tabTrucks')}</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}

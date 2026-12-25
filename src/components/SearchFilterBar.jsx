import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronRight,
  Home,
  Search,
  X,
} from 'lucide-react';
import { STATUS_META, STATUS_ORDER } from '../data/appConfig.js';
import { t } from '../data/i18n.js';

export default function SearchFilterBar({
  lang,
  searchQuery,
  onResetFilters,
  barangays,
  selectedBarangayId,
  onSelectBarangay,
  browseMode,
  onBrowseModeChange,
  homeBarangayId,
  statusFilter,
  onStatusFilterChange,
  statusCounts,
  activeLiveCount,
}) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetQuery, setSheetQuery] = useState('');

  const selectedEntry = useMemo(
    () => barangays.find((b) => b.id === selectedBarangayId) || null,
    [barangays, selectedBarangayId]
  );

  const hasActiveFilter = Boolean(
    selectedBarangayId ||
      statusFilter !== 'all' ||
      browseMode === 'all' ||
      searchQuery
  );

  const sheetList = useMemo(() => {
    const q = sheetQuery.trim().toLowerCase();
    const sorted = [...barangays].sort((a, b) => {
      if (a.id === homeBarangayId) return -1;
      if (b.id === homeBarangayId) return 1;
      return 0;
    });
    if (!q) return sorted;
    return sorted.filter((b) =>
      `${b.barangay} ${b.purok} ${b.dropOff}`.toLowerCase().includes(q)
    );
  }, [barangays, sheetQuery, homeBarangayId]);

  useEffect(() => {
    if (!sheetOpen) return undefined;
    const handleEsc = (e) => {
      if (e.key === 'Escape') setSheetOpen(false);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [sheetOpen]);

  const handlePickBarangay = (id) => {
    onSelectBarangay(id);
    setSheetOpen(false);
    setSheetQuery('');
  };

  const handlePickMode = (mode) => {
    onBrowseModeChange(mode);
    setSheetOpen(false);
    setSheetQuery('');
  };

  const handlePickStatus = (statusKey) => {
    onStatusFilterChange(statusKey);
    setSheetOpen(false);
    setSheetQuery('');
  };

  const barLabel = selectedEntry
    ? `${selectedEntry.barangay} · ${selectedEntry.purok}`
    : statusFilter !== 'all'
      ? `${t(lang, (STATUS_META[statusFilter] || STATUS_META.scheduled).labelKey)} (${statusCounts[statusFilter] ?? 0})`
      : browseMode === 'all'
        ? t(lang, 'brgy.showAll', { count: barangays.length })
        : searchQuery || t(lang, 'search.placeholder');

  const isFilteredLabel = Boolean(
    selectedEntry || statusFilter !== 'all' || browseMode === 'all' || searchQuery
  );

  return (
    <div>
      {/* Single Unified Barangay Picker Bar */}
      <div className="ios-card flex min-h-[46px] w-full items-center gap-2 pr-2 pl-3.5">
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={sheetOpen}
          className="ios-press flex min-h-[46px] min-w-0 flex-1 items-center gap-2.5 text-left"
        >
          <Search
            className="h-[16px] w-[16px] shrink-0 text-[#8E8E93]"
            strokeWidth={1.9}
            aria-hidden="true"
          />
          <span
            className={`min-w-0 flex-1 truncate text-[15px] ${
              isFilteredLabel
                ? 'font-medium text-[#1C1C1E] dark:text-white'
                : 'font-normal text-[#8E8E93]'
            }`}
          >
            {barLabel}
          </span>
          {!hasActiveFilter && (
            <span className="flex shrink-0 items-center gap-1 text-[13px] font-medium text-[#8E8E93] tabular-nums">
              {barangays.length}
              <ChevronRight className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
            </span>
          )}
        </button>

        {hasActiveFilter && (
          <button
            type="button"
            onClick={onResetFilters}
            aria-label={t(lang, 'search.clear')}
            className="ios-press flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-full bg-black/[0.06] text-[#6C6C70] dark:bg-[#2C2C2E] dark:text-[#98989D]"
          >
            <X className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Slide-Up iOS Bottom Sheet: Search + Live/All + Status Filter + All Barangays */}
      {sheetOpen && (
        <div
          className="ios-sheet-backdrop fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={t(lang, 'brgy.dropdownTitle', { count: barangays.length })}
          onClick={() => setSheetOpen(false)}
        >
          <div
            className="ios-sheet pb-safe flex max-h-[86dvh] w-full max-w-md flex-col px-4 pt-2.5 pb-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ios-grabber shrink-0" aria-hidden="true" />

            <div className="flex items-center justify-between gap-2 pb-3">
              <h2 className="text-[20px] font-bold tracking-[-0.02em] text-[#000000] dark:text-white">
                {t(lang, 'brgy.dropdownTitle', { count: barangays.length })}
              </h2>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                className="ios-press min-h-[36px] px-2 text-[15px] font-semibold text-[#007AFF] dark:text-[#0A84FF]"
              >
                {t(lang, 'req.done')}
              </button>
            </div>

            {/* Inner Filter Search */}
            <div className="relative mb-2.5 shrink-0">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-[16px] w-[16px] -translate-y-1/2 text-[#8E8E93]"
                strokeWidth={1.9}
                aria-hidden="true"
              />
              <input
                type="search"
                value={sheetQuery}
                onChange={(e) => setSheetQuery(e.target.value)}
                placeholder={t(lang, 'brgy.filterPlaceholder')}
                className="ios-input min-h-[42px] w-full pr-9 pl-9 text-[15px]"
              />
            </div>

            {/* Segmented Mode Control */}
            <div className="ios-segmented mb-2.5 grid shrink-0 grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => handlePickMode('active')}
                className={`ios-press min-h-[34px] px-2 text-[13px] font-semibold tabular-nums ${
                  browseMode === 'active' && !selectedBarangayId && statusFilter === 'all'
                    ? 'ios-segmented-thumb'
                    : 'text-[#6C6C70] dark:text-[#98989D]'
                }`}
              >
                {t(lang, 'brgy.liveOnly', { count: activeLiveCount })}
              </button>
              <button
                type="button"
                onClick={() => handlePickMode('all')}
                className={`ios-press min-h-[34px] px-2 text-[13px] font-semibold tabular-nums ${
                  browseMode === 'all' && !selectedBarangayId && statusFilter === 'all'
                    ? 'ios-segmented-thumb'
                    : 'text-[#6C6C70] dark:text-[#98989D]'
                }`}
              >
                {t(lang, 'brgy.showAll', { count: barangays.length })}
              </button>
            </div>

            {/* Status Filter Chips Inside Sheet */}
            <div
              role="group"
              aria-label={t(lang, 'status.all')}
              className="no-scrollbar mb-3 flex shrink-0 items-center gap-1.5 overflow-x-auto pb-0.5"
            >
              {STATUS_ORDER.map((statusKey) => {
                const meta = STATUS_META[statusKey];
                const active = statusFilter === statusKey;
                return (
                  <button
                    key={statusKey}
                    type="button"
                    onClick={() => handlePickStatus(statusKey)}
                    aria-pressed={active}
                    className={`ios-press inline-flex min-h-[32px] shrink-0 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-medium whitespace-nowrap tabular-nums ${
                      active
                        ? 'bg-[#1C1C1E] text-white dark:bg-white dark:text-black'
                        : 'bg-black/[0.06] text-[#1C1C1E] dark:bg-[#2C2C2E] dark:text-white'
                    }`}
                  >
                    {!active && (
                      <span
                        className={`h-[7px] w-[7px] rounded-full ${meta.dotClass}`}
                        aria-hidden="true"
                      />
                    )}
                    <span>{t(lang, meta.labelKey)}</span>
                    <span className="opacity-70">{statusCounts[statusKey] ?? 0}</span>
                  </button>
                );
              })}
            </div>

            {/* Inset Grouped Hairline List */}
            <div className="ios-grouped flex-1 overflow-y-auto">
              {sheetList.length === 0 ? (
                <p className="px-4 py-8 text-center text-[14px] text-[#6C6C70] dark:text-[#98989D]">
                  {t(lang, 'brgy.noFilterMatch', { query: sheetQuery })}
                </p>
              ) : (
                sheetList.map((item, idx) => {
                  const st = STATUS_META[item.status] || STATUS_META.scheduled;
                  const isSelected = item.id === selectedBarangayId;
                  const isHome = item.id === homeBarangayId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handlePickBarangay(item.id)}
                      className={`ios-press flex min-h-[54px] w-full items-center justify-between gap-3 px-4 py-2.5 text-left ${
                        idx < sheetList.length - 1 ? 'ios-hairline-b' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-[15px] font-semibold text-[#1C1C1E] dark:text-white">
                            {item.barangay}
                          </span>
                          {isHome && (
                            <span className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-medium text-[#007AFF] dark:text-[#0A84FF]">
                              <Home className="h-3 w-3" aria-hidden="true" />
                              {t(lang, 'brgy.homeTag')}
                            </span>
                          )}
                        </div>
                        <p className="truncate text-[13px] font-normal text-[#6C6C70] tabular-nums dark:text-[#98989D]">
                          {item.purok} · {item.eta?.[lang]}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 text-[12px] font-medium ${st.textClass}`}
                        >
                          <span
                            className={`h-[7px] w-[7px] rounded-full ${st.dotClass}`}
                            aria-hidden="true"
                          />
                          <span className="hidden min-[380px]:inline">
                            {t(lang, st.labelKey)}
                          </span>
                        </span>
                        {isSelected && (
                          <Check
                            className="h-4 w-4 text-[#007AFF] dark:text-[#0A84FF]"
                            strokeWidth={2.2}
                            aria-hidden="true"
                          />
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

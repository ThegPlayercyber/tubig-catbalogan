import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Home, Search, X } from 'lucide-react';
import { STATUS_META } from '../data/appConfig.js';
import { t } from '../data/i18n.js';
import { searchAndRankBarangays } from '../utils/fuzzyBarangaySearch.js';

const QUICK_STATUS_KEYS = ['distributing', 'en_route', 'delayed'];

export default function SpotlightSearchModal({
  isOpen,
  onClose,
  lang,
  barangays,
  selectedBarangayId,
  onSelectBarangay,
  statusCounts,
  homeBarangayId,
}) {
  const [query, setQuery] = useState('');
  const [localStatusFilter, setLocalStatusFilter] = useState('all');
  const inputRef = useRef(null);

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setLocalStatusFilter('all');
      return undefined;
    }
    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 30);
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, onClose]);

  const pool = useMemo(() => {
    if (localStatusFilter === 'all') return barangays;
    return barangays.filter((b) => b.status === localStatusFilter);
  }, [barangays, localStatusFilter]);

  const { results, isQuery, isNearestFallback } = useMemo(
    () => searchAndRankBarangays(pool, query),
    [pool, query]
  );

  if (!isOpen) return null;

  const handlePick = (id) => {
    onSelectBarangay(id);
    onClose();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && results.length > 0) {
      e.preventDefault();
      handlePick(results[0].id);
    }
  };

  return (
    <div
      className="ios-sheet-backdrop fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t(lang, 'spotlight.title')}
      onClick={onClose}
    >
      <div
        className="ios-card flex max-h-[78dvh] w-full max-w-[356px] flex-col overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.22)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Centered Search Input */}
        <div className="ios-hairline-b flex shrink-0 items-center gap-2 px-3 py-2.5">
          <Search
            className="h-[18px] w-[18px] shrink-0 text-[#007AFF] dark:text-[#0A84FF]"
            strokeWidth={2}
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t(lang, 'spotlight.placeholder')}
            aria-label={t(lang, 'spotlight.placeholder')}
            className="min-h-[38px] min-w-0 flex-1 bg-transparent text-[16px] font-normal text-[#1C1C1E] placeholder:text-[#8E8E93] focus:outline-none dark:text-white"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              aria-label={t(lang, 'search.clear')}
              className="ios-press flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-full bg-black/[0.08] text-[#6C6C70] dark:bg-white/[0.14] dark:text-[#98989D]"
            >
              <X className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="ios-press shrink-0 px-1.5 text-[14px] font-semibold text-[#007AFF] dark:text-[#0A84FF]"
          >
            {t(lang, 'req.done')}
          </button>
        </div>

        {/* Compact Local Filter Pills (filters the picker list itself) */}
        <div className="ios-hairline-b no-scrollbar flex shrink-0 items-center gap-1.5 overflow-x-auto px-3 py-2">
          <button
            type="button"
            onClick={() => setLocalStatusFilter('all')}
            aria-pressed={localStatusFilter === 'all'}
            className={`ios-press min-h-[32px] shrink-0 rounded-full px-3 text-[12px] font-semibold whitespace-nowrap tabular-nums ${
              localStatusFilter === 'all'
                ? 'bg-[#007AFF] text-white dark:bg-[#0A84FF]'
                : 'bg-black/[0.06] text-[#1C1C1E] dark:bg-[#2C2C2E] dark:text-white'
            }`}
          >
            {t(lang, 'spotlight.allAlpha', { count: barangays.length })}
          </button>
          {QUICK_STATUS_KEYS.map((statusKey) => {
            const meta = STATUS_META[statusKey];
            const active = localStatusFilter === statusKey;
            return (
              <button
                key={statusKey}
                type="button"
                onClick={() => setLocalStatusFilter(statusKey)}
                aria-pressed={active}
                className={`ios-press inline-flex min-h-[32px] shrink-0 items-center gap-1 rounded-full px-2.5 text-[12px] font-medium whitespace-nowrap tabular-nums ${
                  active
                    ? 'bg-[#1C1C1E] text-white dark:bg-white dark:text-black'
                    : 'bg-black/[0.06] text-[#1C1C1E] dark:bg-[#2C2C2E] dark:text-white'
                }`}
              >
                <span
                  className={`h-[6px] w-[6px] rounded-full ${meta.dotClass}`}
                  aria-hidden="true"
                />
                <span>{statusCounts?.[statusKey] ?? 0}</span>
                <span>{t(lang, meta.labelKey).split(' / ')[0]}</span>
              </button>
            );
          })}
        </div>

        {/* Section Header */}
        <div className="flex shrink-0 items-center justify-between px-4 pt-2.5 pb-1 text-[12px] font-medium text-[#6C6C70] tabular-nums dark:text-[#98989D]">
          <span>
            {!isQuery
              ? t(lang, 'spotlight.alphaHeader', { count: results.length })
              : isNearestFallback
                ? t(lang, 'spotlight.nearestFallback')
                : t(lang, 'spotlight.matchCount', { count: results.length })}
          </span>
        </div>

        {/* Scrollable Pruned A-Z / Ranked List */}
        <div className="flex-1 overflow-y-auto px-2 pb-2">
          {results.length === 0 ? (
            <p className="px-4 py-8 text-center text-[14px] text-[#6C6C70] dark:text-[#98989D]">
              {t(lang, 'brgy.noFilterMatch', { query })}
            </p>
          ) : (
            results.map((item, idx) => {
              const st = STATUS_META[item.status] || STATUS_META.scheduled;
              const isSelected = item.id === selectedBarangayId;
              const isHome = item.id === homeBarangayId;
              const isTopNearest = isQuery && idx === 0;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handlePick(item.id)}
                  className={`ios-press flex min-h-[52px] w-full items-center justify-between gap-2.5 rounded-[12px] px-3 py-2 text-left ${
                    isTopNearest
                      ? 'bg-[#007AFF]/[0.09] dark:bg-[#0A84FF]/[0.18]'
                      : idx < results.length - 1
                        ? 'ios-hairline-b rounded-none'
                        : ''
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-[15px] font-semibold text-[#1C1C1E] dark:text-white">
                        {item.barangay}
                      </span>
                      {isHome && (
                        <Home
                          className="h-3.5 w-3.5 shrink-0 text-[#007AFF] dark:text-[#0A84FF]"
                          strokeWidth={2}
                          aria-label={t(lang, 'brgy.homeTag')}
                        />
                      )}
                      {isTopNearest && (
                        <span className="shrink-0 rounded-full bg-[#007AFF] px-2 py-0.5 text-[10.5px] font-semibold text-white dark:bg-[#0A84FF]">
                          {t(lang, 'spotlight.nearestBadge')}
                        </span>
                      )}
                    </div>
                    <p className="truncate text-[12.5px] font-normal text-[#6C6C70] tabular-nums dark:text-[#98989D]">
                      {item.purok} · {item.eta?.[lang]}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`h-[7px] w-[7px] rounded-full ${st.dotClass}`}
                      title={t(lang, st.labelKey)}
                      aria-hidden="true"
                    />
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
  );
}

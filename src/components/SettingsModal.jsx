import { useEffect } from 'react';
import {
  ChevronDown,
  ChevronRight,
  MessageSquareText,
  Radio,
  X,
} from 'lucide-react';
import { APP_CONFIG } from '../data/appConfig.js';
import { t } from '../data/i18n.js';
import { playLiquidTap } from '../utils/liquidSound.js';
import LiquidSegmentedControl from './LiquidSegmentedControl.jsx';

export default function SettingsModal({
  isOpen,
  onClose,
  theme,
  onChangeTheme,
  lang,
  onChangeLang,
  barangays,
  homeBarangayId,
  onChangeHomeBarangay,
  isOnline,
  demoMode = false,
  onChangeDemoMode,
  soundEnabled = false,
  onChangeSoundEnabled,
  reduceMotion = false,
  onChangeReduceMotion,
  syncBackend = 'localStorage',
  realtimeStatus = 'local',
  onOpenSmsFallback,
  onOpenDispatcher,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="ios-sheet-backdrop lg-backdrop-in fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={onClose}
    >
      <div
        className="ios-sheet lg-sheet-in pb-safe max-h-[90dvh] w-full max-w-md overflow-y-auto px-4 pt-2.5 pb-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ios-grabber sm:hidden" aria-hidden="true" />

        <div className="flex items-center justify-between gap-2 pb-3">
          <h2
            id="settings-modal-title"
            className="text-[20px] font-bold tracking-[-0.02em] text-[#000000] dark:text-white"
          >
            {t(lang, 'settings.title')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t(lang, 'req.close')}
            className="ios-press flex h-[44px] w-[44px] items-center justify-center rounded-full text-[#6C6C70] dark:text-[#98989D]"
          >
            <X className="h-5 w-5" strokeWidth={1.9} aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-5">
          {/* LGU Dispatcher Portal Entry */}
          <div className="ios-grouped">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenDispatcher?.();
              }}
              className="ios-press flex min-h-[54px] w-full items-center justify-between gap-3 px-4 py-3 text-left"
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <Radio
                  className="h-[18px] w-[18px] shrink-0 text-[#007AFF] dark:text-[#0A84FF]"
                  strokeWidth={1.85}
                  aria-hidden="true"
                />
                <span className="min-w-0">
                  <span className="block truncate text-[15px] font-semibold text-[#1C1C1E] dark:text-white">
                    {t(lang, 'nav.dispatcher')}
                  </span>
                  <span className="block truncate text-[12px] text-[#6C6C70] dark:text-[#98989D]">
                    LGU / CDRRMO PIN
                  </span>
                </span>
              </span>
              <ChevronRight
                className="h-4 w-4 shrink-0 text-[#8E8E93]"
                strokeWidth={2}
                aria-hidden="true"
              />
            </button>
          </div>

          {/* Preferences Group: Appearance + Language */}
          <div className="ios-grouped">
            <div className="ios-hairline-b space-y-2 px-4 py-3">
              <span className="block text-[15px] font-normal text-[#121826] dark:text-white">
                {t(lang, 'settings.appearance')}
              </span>
              <LiquidSegmentedControl
                role="group"
                ariaLabel={t(lang, 'settings.appearance')}
                value={theme}
                onChange={onChangeTheme}
                options={[
                  { id: 'light', label: t(lang, 'settings.light') },
                  { id: 'dark', label: t(lang, 'settings.dark') },
                ]}
              />
            </div>

            <div className="ios-hairline-b flex items-center justify-between gap-3 px-4 py-3">
              <span className="text-[15px] font-normal text-[#121826] dark:text-white">
                {t(lang, 'settings.language')}
              </span>
              <LiquidSegmentedControl
                role="group"
                className="w-[120px] shrink-0"
                buttonClassName="px-2"
                ariaLabel={t(lang, 'settings.language')}
                value={lang}
                onChange={onChangeLang}
                options={[
                  { id: 'war', label: 'WAR' },
                  { id: 'en', label: 'EN' },
                ]}
              />
            </div>

            <div className="ios-hairline-b flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <span className="block text-[15px] font-normal text-[#121826] dark:text-white">
                  {t(lang, 'settings.soundEffects')}
                </span>
                <span className="block text-[11.5px] leading-snug text-[#4E5B6E] dark:text-[#A1ACBD]">
                  {t(lang, 'settings.soundEffectsHint')}
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={soundEnabled}
                aria-label={t(lang, 'settings.soundEffects')}
                onClick={() => onChangeSoundEnabled?.(!soundEnabled)}
                className={`relative inline-flex h-[31px] w-[51px] shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 ${
                  soundEnabled
                    ? 'bg-[#007AFF] dark:bg-[#0A84FF]'
                    : 'bg-black/[0.16] dark:bg-white/[0.22]'
                }`}
              >
                <span
                  className="lg-switch-knob h-[27px] w-[27px] rounded-full bg-white shadow-sm"
                  style={{
                    '--lg-knob-x': soundEnabled ? 'translateX(20px)' : 'translateX(0px)',
                    transform: soundEnabled ? 'translateX(20px)' : 'translateX(0px)',
                  }}
                  aria-hidden="true"
                />
              </button>
            </div>

            <div className="ios-hairline-b flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <span className="block text-[15px] font-normal text-[#121826] dark:text-white">
                  {t(lang, 'settings.reduceMotion')}
                </span>
                <span className="block text-[11.5px] leading-snug text-[#4E5B6E] dark:text-[#A1ACBD]">
                  {t(lang, 'settings.reduceMotionHint')}
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={reduceMotion}
                aria-label={t(lang, 'settings.reduceMotion')}
                onClick={() => {
                  onChangeReduceMotion?.(!reduceMotion);
                  if (reduceMotion) playLiquidTap('toggle');
                }}
                className={`relative inline-flex h-[31px] w-[51px] shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 ${
                  reduceMotion
                    ? 'bg-[#007AFF] dark:bg-[#0A84FF]'
                    : 'bg-black/[0.16] dark:bg-white/[0.22]'
                }`}
              >
                <span
                  className="lg-switch-knob h-[27px] w-[27px] rounded-full bg-white shadow-sm"
                  style={{
                    '--lg-knob-x': reduceMotion ? 'translateX(20px)' : 'translateX(0px)',
                    transform: reduceMotion ? 'translateX(20px)' : 'translateX(0px)',
                  }}
                  aria-hidden="true"
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <span className="block text-[15px] font-normal text-[#121826] dark:text-white">
                  {t(lang, 'settings.demoMode')}
                </span>
                <span className="block text-[11.5px] leading-snug text-[#4E5B6E] dark:text-[#A1ACBD]">
                  {t(lang, 'settings.demoModeHint')}
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={demoMode}
                aria-label={t(lang, 'settings.demoMode')}
                onClick={() => {
                  playLiquidTap('toggle');
                  onChangeDemoMode?.(!demoMode);
                }}
                className={`relative inline-flex h-[31px] w-[51px] shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 ${
                  demoMode
                    ? 'bg-[#248A3D] dark:bg-[#30D158]'
                    : 'bg-black/[0.16] dark:bg-white/[0.22]'
                }`}
              >
                <span
                  className="lg-switch-knob h-[27px] w-[27px] rounded-full bg-white shadow-sm"
                  style={{
                    '--lg-knob-x': demoMode ? 'translateX(20px)' : 'translateX(0px)',
                    transform: demoMode ? 'translateX(20px)' : 'translateX(0px)',
                  }}
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>

          {/* Pinned Home Barangay */}
          <div>
            <p className="ios-section-header">
              {t(lang, 'settings.homeBarangay')}
            </p>
            <div className="ios-grouped">
              <div className="relative px-4 py-1.5">
                <label htmlFor="settings-home-brgy" className="sr-only">
                  {t(lang, 'settings.homeBarangay')}
                </label>
                <select
                  id="settings-home-brgy"
                  value={homeBarangayId}
                  onChange={(e) => onChangeHomeBarangay(e.target.value)}
                  className="custom-select w-full bg-transparent pr-8 text-[15px] font-medium text-[#1C1C1E] focus:outline-none dark:text-white"
                >
                  <option value="">{t(lang, 'settings.homeNone')}</option>
                  {barangays.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.barangay} — {b.purok}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute top-1/2 right-4 h-4 w-4 -translate-y-1/2 text-[#8E8E93]"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              </div>
            </div>
            <p className="mt-1.5 px-4 text-[13px] leading-snug text-[#6C6C70] dark:text-[#98989D]">
              {t(lang, 'settings.homeHint')}
            </p>
          </div>

          {/* Connectivity & SMS Fallback */}
          <div>
            <p className="ios-section-header">
              {t(lang, 'settings.connectivity')}
            </p>
            <div className="ios-grouped">
              <div className="ios-hairline-b flex items-center justify-between gap-3 px-4 py-3">
                <span className="text-[15px] text-[#1C1C1E] dark:text-white">
                  {t(lang, 'settings.connectivity')}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 text-[14px] font-medium ${
                    isOnline
                      ? 'text-[#248A3D] dark:text-[#30D158]'
                      : 'text-[#B25000] dark:text-[#FF9F0A]'
                  }`}
                >
                  <span
                    className={`h-[7px] w-[7px] rounded-full ${
                      isOnline
                        ? 'bg-[#248A3D] dark:bg-[#30D158]'
                        : 'bg-[#B25000] dark:bg-[#FF9F0A]'
                    }`}
                    aria-hidden="true"
                  />
                  {isOnline
                    ? t(lang, 'settings.statusOnline')
                    : t(lang, 'settings.statusOffline')}
                </span>
              </div>

              <div className="ios-hairline-b flex items-center justify-between gap-3 px-4 py-3">
                <span className="text-[15px] text-[#1C1C1E] dark:text-white">
                  {syncBackend === 'supabase'
                    ? t(lang, 'settings.syncCloud')
                    : t(lang, 'settings.syncLocal')}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 text-[13px] font-medium ${
                    syncBackend === 'supabase' && realtimeStatus === 'connected'
                      ? 'text-[#248A3D] dark:text-[#30D158]'
                      : syncBackend === 'supabase' && realtimeStatus === 'connecting'
                        ? 'text-[#007AFF] dark:text-[#0A84FF]'
                        : syncBackend === 'supabase'
                          ? 'text-[#B25000] dark:text-[#FF9F0A]'
                          : 'text-[#6C6C70] dark:text-[#98989D]'
                  }`}
                >
                  {syncBackend === 'supabase'
                    ? realtimeStatus === 'connected'
                      ? t(lang, 'settings.syncConnected')
                      : realtimeStatus === 'connecting'
                        ? t(lang, 'settings.syncConnecting')
                        : t(lang, 'settings.syncError')
                    : t(lang, 'settings.syncLocal')}
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenSmsFallback();
                }}
                className="ios-press flex min-h-[48px] w-full items-center justify-between gap-3 px-4 py-2.5 text-left"
              >
                <span className="inline-flex items-center gap-2 text-[15px] font-medium text-[#007AFF] dark:text-[#0A84FF]">
                  <MessageSquareText
                    className="h-[18px] w-[18px]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  {t(lang, 'settings.openSms')}
                </span>
                <ChevronRight
                  className="h-4 w-4 text-[#8E8E93]"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              </button>
            </div>
            <p className="mt-1.5 px-4 text-[13px] leading-snug text-[#6C6C70] dark:text-[#98989D]">
              {t(lang, 'settings.storageNote')}
            </p>
          </div>

          <p className="text-center text-[12px] font-normal text-[#8E8E93]">
            {APP_CONFIG.name} · {APP_CONFIG.city}
          </p>
        </div>
      </div>
    </div>
  );
}

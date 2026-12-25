import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, RefreshCw, X } from 'lucide-react';
import TopBar from './components/TopBar.jsx';
import OfflineBanner from './components/OfflineBanner.jsx';
import SettingsModal from './components/SettingsModal.jsx';
import BarangayDetailView from './components/BarangayDetailView.jsx';
import FloatingLiveTruckBar from './components/FloatingLiveTruckBar.jsx';
import LiquidSegmentedControl from './components/LiquidSegmentedControl.jsx';
import SpotlightSearchModal from './components/SpotlightSearchModal.jsx';
import RequestWaterModal from './components/RequestWaterModal.jsx';
import SmsFallbackCard from './components/SmsFallbackCard.jsx';
import FairnessView from './components/FairnessView.jsx';
import ReportView from './components/ReportView.jsx';
import DispatcherView from './components/DispatcherView.jsx';
import BottomNav from './components/BottomNav.jsx';
import { APP_CONFIG } from './data/appConfig.js';
import { UNIVERSAL_BARANGAY_PIN } from './data/catbaloganData.js';
import { t } from './data/i18n.js';
import { useWaterStore } from './context/WaterStoreContext.jsx';
import { useScrollChrome } from './hooks/useScrollChrome.js';
import { useLiquidSpecularity } from './hooks/useLiquidSpecularity.js';
import { usePullToRefresh } from './hooks/usePullToRefresh.js';
import { getBarangaySnapshot } from './utils/barangayEstimates.js';
import {
  getSoundEnabled,
  playLiquidTap,
  setSoundEnabled as persistSoundEnabled,
} from './utils/liquidSound.js';
import {
  MOTION_CHANGE_EVENT,
  applyReduceMotionClass,
  getReduceMotion,
  setReduceMotion as persistReduceMotion,
} from './utils/motionPrefs.js';
import {
  buildLeakSms,
  buildReqSms,
  buildTankSms,
} from './utils/smsProtocol.js';

// Lazy-load MapView (and Leaflet + its CSS) so the default Schedule view
// stays ultra-light on slow mobile data connections.
const MapView = lazy(() => import('./components/MapView.jsx'));

export default function App() {
  const {
    schedules,
    fleet,
    activeTrucks,
    rankedRequests,
    deliveryHistory,
    deliveryVotes,
    activeAlerts,
    dmaZones,
    tanks,
    tickets,
    isOnline,
    demoMode,
    setDemoMode,
    syncBackend,
    realtimeStatus,
    lastSyncedAt,
    getRequestPingCount,
    submitResidentRequest,
    verifyRequestWithPin,
    assignTruckToRequest,
    updateTruckStatus,
    updateTruckTankVolume,
    updateTruckRationCap,
    incrementHouseholdsServed,
    updateTruckWaterQuality,
    completeTruckDelivery,
    voteDeliveryArrival,
    submitComplaintTicket,
    submitLeakTicket,
    updateTicketByDispatcher,
    updateDmaStatus,
    updateTankLevelWithPin,
    importIncomingSms,
    refreshFromCloud,
    resetDemoData,
  } = useWaterStore();

  const [lang, setLang] = useState(APP_CONFIG.defaultLang);
  const [theme, setTheme] = useState(() => {
    try {
      return window.localStorage.getItem('tubig_catbalogan_theme') === 'dark'
        ? 'dark'
        : 'light';
    } catch {
      return 'light';
    }
  });
  const [homeBarangayId, setHomeBarangayId] = useState(() => {
    try {
      return window.localStorage.getItem('tubig_catbalogan_home_brgy') || '';
    } catch {
      return '';
    }
  });
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [soundEnabled, setSoundEnabledState] = useState(() => getSoundEnabled());
  const [reduceMotion, setReduceMotionState] = useState(() => getReduceMotion());
  const shellRef = useRef(null);
  useLiquidSpecularity(shellRef);

  useEffect(() => {
    applyReduceMotionClass(reduceMotion);
    try {
      window.dispatchEvent(new Event(MOTION_CHANGE_EVENT));
    } catch {
      // Ignore dispatch errors.
    }
  }, [reduceMotion]);

  useEffect(() => {
    document.documentElement.lang = lang === 'war' ? 'war' : 'en';
  }, [lang]);

  const handleChangeSoundEnabled = useCallback((next) => {
    setSoundEnabledState(next);
    persistSoundEnabled(next);
    if (next) playLiquidTap('toggle', true);
  }, []);

  const handleChangeReduceMotion = useCallback((next) => {
    setReduceMotionState(next);
    persistReduceMotion(next);
  }, []);

  const [activeTab, setActiveTab] = useState('schedule');
  const { isScrolled, isMinimized } = useScrollChrome(activeTab);
  const [activeBarangayId, setActiveBarangayId] = useState(() => {
    try {
      const savedHome = window.localStorage.getItem('tubig_catbalogan_home_brgy');
      if (savedHome) return savedHome;
      const savedLast = window.localStorage.getItem('tubig_catbalogan_last_brgy');
      if (savedLast) return savedLast;
    } catch {
      // Ignore storage errors.
    }
    return 'mercedes-p6';
  });
  const [focusedMapBarangayId, setFocusedMapBarangayId] = useState(null);
  const [isRequestOpen, setIsRequestOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(() => {
    try {
      return window.localStorage.getItem('tubig_catbalogan_onboarding_done') !== '1';
    } catch {
      return true;
    }
  });

  // Offline quick-SMS modal
  const [isQuickSmsOpen, setIsQuickSmsOpen] = useState(false);
  const [quickSmsMode, setQuickSmsMode] = useState('req');

  // Install prompt state (Android / Chrome beforeinstallprompt)
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState(null);
  const [installDismissed, setInstallDismissed] = useState(false);

  // Report deep-link state (e.g. ?tank=BRGY-MERCEDES-T1)
  const [reportSubTab, setReportSubTab] = useState('complaints');
  const [reportTankId, setReportTankId] = useState(null);
  const [fromDeepLink, setFromDeepLink] = useState(false);

  useEffect(() => {
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#070A0F' : '#DFE7F0');
    }
    try {
      window.localStorage.setItem('tubig_catbalogan_theme', theme);
    } catch {
      // Ignore storage errors.
    }
  }, [theme]);

  useEffect(() => {
    try {
      if (homeBarangayId) {
        window.localStorage.setItem('tubig_catbalogan_home_brgy', homeBarangayId);
      } else {
        window.localStorage.removeItem('tubig_catbalogan_home_brgy');
      }
    } catch {
      // Ignore storage errors.
    }
  }, [homeBarangayId]);

  useEffect(() => {
    try {
      if (activeBarangayId) {
        window.localStorage.setItem('tubig_catbalogan_last_brgy', activeBarangayId);
      }
    } catch {
      // Ignore storage errors.
    }
  }, [activeBarangayId]);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const tankParam = params.get('tank');
      if (tankParam) {
        setActiveTab('report');
        setReportSubTab('qr');
        setReportTankId(tankParam);
        setFromDeepLink(true);
        // Clean the query param so ?tank=... doesn't stick across tab switches
        params.delete('tank');
        const nextQuery = params.toString();
        const nextUrl = `${window.location.pathname}${nextQuery ? `?${nextQuery}` : ''}${window.location.hash}`;
        window.history.replaceState({}, '', nextUrl);
      }
    } catch {
      // Ignore URL parsing errors.
    }
  }, []);

  useEffect(() => {
    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredInstallPrompt(e);
    };
    const handleInstalled = () => {
      setDeferredInstallPrompt(null);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const handleInstallApp = useCallback(async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    try {
      await deferredInstallPrompt.userChoice;
    } catch {
      // Ignore prompt errors.
    }
    setDeferredInstallPrompt(null);
  }, [deferredInstallPrompt]);

  const leakTickets = useMemo(
    () => tickets.filter((item) => item.type === 'leak'),
    [tickets]
  );

  const statusCounts = useMemo(() => {
    const counts = {
      all: schedules.length,
      distributing: 0,
      en_route: 0,
      loading: 0,
      scheduled: 0,
      delayed: 0,
    };
    schedules.forEach((item) => {
      counts[item.status] = (counts[item.status] ?? 0) + 1;
    });
    return counts;
  }, [schedules]);

  const activeSchedule = useMemo(
    () =>
      schedules.find((s) => s.id === activeBarangayId) ||
      schedules.find((s) => s.id === homeBarangayId) ||
      schedules[0] ||
      null,
    [schedules, activeBarangayId, homeBarangayId]
  );

  const activeSnapshot = useMemo(
    () =>
      getBarangaySnapshot(activeSchedule, {
        fleet,
        dmaZones,
        tanks,
        rankedRequests,
        deliveryHistory,
        tickets,
      }),
    [activeSchedule, fleet, dmaZones, tanks, rankedRequests, deliveryHistory, tickets]
  );

  const handleDismissOnboarding = useCallback(() => {
    setShowOnboarding(false);
    try {
      window.localStorage.setItem('tubig_catbalogan_onboarding_done', '1');
    } catch {
      // Ignore storage errors.
    }
  }, []);

  const handleSelectBarangay = useCallback((id) => {
    if (!id) return;
    setActiveBarangayId(id);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleResetDemoData = useCallback(() => {
    resetDemoData();
    setHomeBarangayId('');
    setActiveBarangayId('mercedes-p6');
  }, [resetDemoData]);

  const handleToggleHome = useCallback(() => {
    if (!activeSchedule) return;
    setHomeBarangayId((prev) =>
      prev === activeSchedule.id ? '' : activeSchedule.id
    );
  }, [activeSchedule]);

  const handleViewOnMap = useCallback((id) => {
    setFocusedMapBarangayId(id);
    setActiveTab('map');
  }, []);

  const handleInspectBarangayFromMap = useCallback((id) => {
    setActiveBarangayId(id);
    setActiveTab('schedule');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleInspectTankFromMap = useCallback((tankId) => {
    setReportSubTab('qr');
    setReportTankId(tankId);
    setFromDeepLink(false);
    setActiveTab('report');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleTabChange = useCallback((tabId) => {
    setActiveTab(tabId);
    if (tabId !== 'map') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const quickSmsBody =
    quickSmsMode === 'tank'
      ? buildTankSms({
          tankId:
            activeSnapshot.communalTank?.id ||
            tanks[0]?.id ||
            'BRGY-MERCEDES-T1',
          level: 'empty',
          pin:
            demoMode && UNIVERSAL_BARANGAY_PIN === '0000' ? '0000' : 'XXXX',
        })
      : quickSmsMode === 'leak'
        ? buildLeakSms({
            barangay: activeSchedule?.barangay || 'Brgy. 9 (Poblacion)',
            severity: 'burst_pipe',
            landmark: activeSchedule?.dropOff || 'Corner Del Rosario St',
          })
        : buildReqSms({
            barangay: activeSchedule?.barangay || 'Brgy. Mercedes',
            purok: activeSchedule?.purok || 'Purok 6',
            accessType: activeSchedule?.accessType || 'interior',
            severity: 'dry_3d',
          });

  const headerTitle =
    activeTab === 'map'
      ? t(lang, 'nav.map')
      : activeTab === 'fairness'
        ? t(lang, 'nav.fairness')
        : activeTab === 'report'
          ? t(lang, 'nav.report')
          : activeTab === 'dispatcher'
            ? t(lang, 'nav.dispatcher')
            : APP_CONFIG.name;

  const anyModalOpen =
    isSearchOpen || isRequestOpen || isSettingsOpen || isQuickSmsOpen;

  useEffect(() => {
    if (!anyModalOpen) {
      document.body.style.overflow = '';
      return undefined;
    }
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [anyModalOpen]);

  const { pullDistance, isRefreshing, justRefreshed } = usePullToRefresh({
    enabled: activeTab === 'schedule' && !anyModalOpen,
    onRefresh: refreshFromCloud,
  });

  const showFloatingLiveBar =
    activeSchedule &&
    activeTab !== 'map' &&
    activeTab !== 'dispatcher' &&
    !anyModalOpen;

  const handleFocusScheduleFromBar = useCallback(() => {
    if (activeTab !== 'schedule') {
      setActiveTab('schedule');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeTab]);

  return (
    <div className="min-h-dvh bg-[var(--ios-canvas-outer)]">
      <div
        ref={shellRef}
        className="lg-ambient-bg relative mx-auto flex min-h-dvh w-full max-w-md flex-col sm:border-x sm:border-black/[0.08] dark:sm:border-white/[0.1]"
      >
        <div className="no-print">
          <TopBar
            title={headerTitle}
            lang={lang}
            onChangeLang={setLang}
            onOpenSettings={() => setIsSettingsOpen(true)}
            showBack={activeTab === 'dispatcher'}
            onBack={() => handleTabChange('schedule')}
            isScrolled={isScrolled}
          />
          <OfflineBanner
            lang={lang}
            isOnline={isOnline}
            lastSyncedAt={lastSyncedAt}
            onOpenSmsFallback={() => setIsQuickSmsOpen(true)}
            canInstall={Boolean(deferredInstallPrompt) && !installDismissed}
            onInstallApp={handleInstallApp}
            onDismissInstall={() => setInstallDismissed(true)}
          />
        </div>

        {activeTab === 'schedule' && activeSchedule && (
          <main
            key="tab-schedule"
            className="lg-tab-enter flex-1 space-y-3 px-4 pt-2 pb-44"
          >
            {/* Elastic Pull-to-Refresh droplet indicator */}
            {(pullDistance > 0 || isRefreshing || justRefreshed) && (
              <div
                aria-live="polite"
                className="flex items-center justify-center transition-all duration-200"
                style={{
                  height:
                    isRefreshing || justRefreshed
                      ? '38px'
                      : `${Math.max(0, pullDistance * 0.65)}px`,
                }}
              >
                <span className="lg-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold text-[#007AFF] dark:text-[#409CFF]">
                  {justRefreshed ? (
                    <>
                      <Check className="lg-icon-pop h-3.5 w-3.5 text-[#248A3D] dark:text-[#30D158]" strokeWidth={2.4} aria-hidden="true" />
                      <span className="text-[#248A3D] dark:text-[#30D158]">
                        {t(lang, 'ptr.refreshed')}
                      </span>
                    </>
                  ) : (
                    <>
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
                        style={
                          isRefreshing
                            ? undefined
                            : { transform: `rotate(${Math.min(270, pullDistance * 4)}deg)` }
                        }
                        aria-hidden="true"
                      />
                      <span>{t(lang, 'ptr.pulling')}</span>
                    </>
                  )}
                </span>
              </div>
            )}

            {/* Dismissible First-Time Quick-Start Hint */}
            {showOnboarding && (
              <section
                aria-label="Quick start guide"
                className="lg-sub-pill flex items-center justify-between gap-3 rounded-[18px] px-3.5 py-2.5"
              >
                <p className="text-[12.5px] leading-[1.35] font-medium text-[#121826] dark:text-white">
                  {t(lang, 'onboard.text')}
                </p>
                <button
                  type="button"
                  onClick={handleDismissOnboarding}
                  className="ios-press min-h-[34px] shrink-0 rounded-full bg-[#007AFF] px-3 text-[12px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.3)] dark:bg-[#0A84FF]"
                >
                  {t(lang, 'onboard.dismiss')}
                </button>
              </section>
            )}

            <BarangayDetailView
              schedule={activeSchedule}
              snapshot={activeSnapshot}
              pingCount={getRequestPingCount(
                activeSchedule.barangay,
                activeSchedule.purok
              )}
              deliveryVotes={deliveryVotes}
              isHome={homeBarangayId === activeSchedule.id}
              isOnline={isOnline}
              hideMapEmbed={anyModalOpen}
              lang={lang}
              onToggleHome={handleToggleHome}
              onOpenSearch={() => setIsSearchOpen(true)}
              onOpenLiveMap={handleViewOnMap}
              onOpenRequest={() => setIsRequestOpen(true)}
              onOpenSms={() => setIsQuickSmsOpen(true)}
              onOpenTankQr={handleInspectTankFromMap}
              onOpenFairness={() => handleTabChange('fairness')}
              onVoteDelivery={voteDeliveryArrival}
            />
          </main>
        )}

        {activeTab === 'map' && (
          <main className="flex flex-1 flex-col pb-0">
            <Suspense
              fallback={
                <div className="flex flex-1 flex-col space-y-3 p-4 pb-28">
                  <div className="lg-shimmer h-[44px] w-full rounded-full" />
                  <div className="lg-shimmer h-[380px] w-full rounded-[22px]" />
                  <div className="space-y-1 text-center">
                    <p className="text-[14px] font-semibold text-[#121826] dark:text-white">
                      {t(lang, 'map.loading')}
                    </p>
                    <p className="text-[12.5px] text-[#4E5B6E] dark:text-[#A1ACBD]">
                      {t(lang, 'map.loadingSub')}
                    </p>
                  </div>
                </div>
              }
            >
              <MapView
                lang={lang}
                schedules={schedules}
                trucks={activeTrucks}
                tanks={tanks}
                leaks={leakTickets}
                focusedBarangayId={focusedMapBarangayId}
                onClearFocus={() => setFocusedMapBarangayId(null)}
                onBackToSchedule={() => handleTabChange('schedule')}
                onInspectBarangay={handleInspectBarangayFromMap}
                onInspectTank={handleInspectTankFromMap}
              />
            </Suspense>
          </main>
        )}

        {activeTab === 'fairness' && (
          <FairnessView
            lang={lang}
            demoMode={demoMode}
            rankedRequests={rankedRequests}
            deliveryHistory={deliveryHistory}
            deliveryVotes={deliveryVotes}
            onVerifyRequest={verifyRequestWithPin}
            onVoteDelivery={voteDeliveryArrival}
          />
        )}

        {activeTab === 'report' && (
          <ReportView
            lang={lang}
            demoMode={demoMode}
            initialSubTab={reportSubTab}
            initialTankId={reportTankId}
            fromDeepLink={fromDeepLink}
            tickets={tickets}
            tanks={tanks}
            onSubmitComplaint={submitComplaintTicket}
            onSubmitLeak={submitLeakTicket}
            onUpdateTankLevelWithPin={updateTankLevelWithPin}
            onGoToFairness={() => handleTabChange('fairness')}
          />
        )}

        {activeTab === 'dispatcher' && (
          <DispatcherView
            lang={lang}
            demoMode={demoMode}
            schedules={schedules}
            fleet={fleet}
            rankedRequests={rankedRequests}
            deliveryHistory={deliveryHistory}
            tickets={tickets}
            dmaZones={dmaZones}
            onAssignTruck={assignTruckToRequest}
            onUpdateStatus={updateTruckStatus}
            onUpdateTankVolume={updateTruckTankVolume}
            onUpdateRationCap={updateTruckRationCap}
            onIncrementHouseholds={incrementHouseholdsServed}
            onUpdateWaterQuality={updateTruckWaterQuality}
            onCompleteDelivery={completeTruckDelivery}
            onUpdateTicket={updateTicketByDispatcher}
            onUpdateDmaStatus={updateDmaStatus}
            onImportIncomingSms={importIncomingSms}
            onResetDemoData={handleResetDemoData}
          />
        )}

        <SpotlightSearchModal
          isOpen={isSearchOpen}
          onClose={() => setIsSearchOpen(false)}
          lang={lang}
          barangays={schedules}
          selectedBarangayId={activeSchedule?.id || ''}
          onSelectBarangay={handleSelectBarangay}
          statusCounts={statusCounts}
          homeBarangayId={homeBarangayId}
        />

        <RequestWaterModal
          isOpen={isRequestOpen}
          lang={lang}
          defaultBarangay={activeSchedule?.barangay}
          defaultPurok={activeSchedule?.purok}
          onClose={() => setIsRequestOpen(false)}
          onSubmitRequest={submitResidentRequest}
          onGoToFairness={() => handleTabChange('fairness')}
        />

        {/* Quick Offline 1-Line SMS Bottom Sheet */}
        {isQuickSmsOpen && (
          <div
            className="ios-sheet-backdrop lg-backdrop-in fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="quick-sms-title"
            onClick={() => setIsQuickSmsOpen(false)}
          >
            <div
              className="ios-sheet lg-sheet-in pb-safe w-full max-w-md px-4 pt-2.5 pb-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="ios-grabber sm:hidden" aria-hidden="true" />

              <div className="flex items-start justify-between gap-2 pb-2">
                <div className="min-w-0">
                  <h2
                    id="quick-sms-title"
                    className="text-[20px] leading-tight font-bold tracking-[-0.02em] text-[#000000] dark:text-white"
                  >
                    {t(lang, 'sms.quickModalTitle')}
                  </h2>
                  <p className="mt-0.5 text-[13px] text-[#6C6C70] dark:text-[#98989D]">
                    {t(lang, 'sms.quickModalSub')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsQuickSmsOpen(false)}
                  aria-label={t(lang, 'req.close')}
                  className="ios-press flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full text-[#6C6C70] dark:text-[#98989D]"
                >
                  <X className="h-5 w-5" strokeWidth={1.9} aria-hidden="true" />
                </button>
              </div>

              <LiquidSegmentedControl
                className="mt-2"
                ariaLabel={t(lang, 'sms.quickModalTitle')}
                value={quickSmsMode}
                onChange={setQuickSmsMode}
                options={[
                  { id: 'req', label: t(lang, 'sms.quickTabReq') },
                  { id: 'tank', label: t(lang, 'sms.quickTabTank') },
                  { id: 'leak', label: t(lang, 'sms.quickTabLeak') },
                ]}
              />

              <div className="mt-3">
                <SmsFallbackCard
                  lang={lang}
                  smsBody={quickSmsBody}
                  defaultExpanded
                />
              </div>
            </div>
          </div>
        )}

        <SettingsModal
          isOpen={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
          theme={theme}
          onChangeTheme={setTheme}
          lang={lang}
          onChangeLang={setLang}
          barangays={schedules}
          homeBarangayId={homeBarangayId}
          onChangeHomeBarangay={setHomeBarangayId}
          isOnline={isOnline}
          demoMode={demoMode}
          onChangeDemoMode={setDemoMode}
          soundEnabled={soundEnabled}
          onChangeSoundEnabled={handleChangeSoundEnabled}
          reduceMotion={reduceMotion}
          onChangeReduceMotion={handleChangeReduceMotion}
          syncBackend={syncBackend}
          realtimeStatus={realtimeStatus}
          onOpenSmsFallback={() => setIsQuickSmsOpen(true)}
          onOpenDispatcher={() => handleTabChange('dispatcher')}
        />

        {activeTab !== 'dispatcher' && (
          <BottomNav
            activeTab={activeTab}
            onTabChange={handleTabChange}
            onOpenSearch={() => setIsSearchOpen(true)}
            isMinimized={isMinimized && activeTab !== 'map'}
            liveBar={
              showFloatingLiveBar ? (
                <FloatingLiveTruckBar
                  schedule={activeSchedule}
                  snapshot={activeSnapshot}
                  lang={lang}
                  minimized={isMinimized}
                  onFocusSchedule={handleFocusScheduleFromBar}
                  onOpenRequest={() => setIsRequestOpen(true)}
                />
              ) : null
            }
            lang={lang}
          />
        )}
      </div>
    </div>
  );
}

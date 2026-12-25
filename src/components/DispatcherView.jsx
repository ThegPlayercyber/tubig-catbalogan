import { useEffect, useMemo, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Lock,
  MessageSquareText,
  Printer,
  RotateCcw,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import {
  ACCESS_TYPE_META,
  DMA_STATUS_META,
  DMA_STATUS_ORDER,
  FLEET_META,
  LEAK_SEVERITY_META,
  RATION_CAP_OPTIONS,
  STATUS_META,
  TANK_PERCENT_OPTIONS,
  TICKET_STATUS_META,
  TICKET_STATUS_ORDER,
  WATER_QUALITY_META,
  WATER_QUALITY_ORDER,
} from '../data/appConfig.js';
import {
  BARANGAY_CATALOG,
  DISPATCHER_PIN,
  DISPATCHER_SESSION_KEY,
  UNIVERSAL_BARANGAY_PIN,
} from '../data/catbaloganData.js';
import { t } from '../data/i18n.js';
import {
  buildBilingualAdvisory,
  getRemainingContainers,
} from '../utils/advisoryFormatter.js';
import { SAMPLE_SMS_COMMANDS } from '../utils/smsProtocol.js';
import {
  buildSitRepCsv,
  buildSitRepCsvFilename,
  computeNrwLeakImpact,
  computeRationingSitRep,
} from '../utils/impactMetrics.js';
import LiquidSegmentedControl from './LiquidSegmentedControl.jsx';
import AnimatedNumber from './AnimatedNumber.jsx';
import { playLiquidTap } from '../utils/liquidSound.js';

function resizeProofPhoto(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read_failed'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(reader.result);
      img.onload = () => {
        const maxDim = 480;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

const DISPATCH_STATUS_BUTTONS = ['loading', 'en_route', 'distributing', 'delayed'];

export default function DispatcherView({
  lang,
  demoMode = false,
  schedules = [],
  fleet,
  rankedRequests,
  deliveryHistory = [],
  tickets = [],
  dmaZones = [],
  onAssignTruck,
  onUpdateStatus,
  onUpdateTankVolume,
  onUpdateRationCap,
  onIncrementHouseholds,
  onUpdateWaterQuality,
  onCompleteDelivery,
  onUpdateTicket,
  onUpdateDmaStatus,
  onImportIncomingSms,
  onResetDemoData,
}) {
  const [unlocked, setUnlocked] = useState(() => {
    try {
      return window.sessionStorage.getItem(DISPATCHER_SESSION_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [gatePin, setGatePin] = useState('');
  const [gateError, setGateError] = useState('');
  const [gateShakeTick, setGateShakeTick] = useState(0);

  const [dispTab, setDispTab] = useState('fleet');
  const [expandedTruckId, setExpandedTruckId] = useState(null);
  const [replyDrafts, setReplyDrafts] = useState({});

  const [smsOpen, setSmsOpen] = useState(false);
  const [smsInput, setSmsInput] = useState('');
  const [smsError, setSmsError] = useState('');

  const [toast, setToast] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const [delayTruck, setDelayTruck] = useState(null);
  const [delayReason, setDelayReason] = useState('');
  const [delayEta, setDelayEta] = useState('');
  const [delayError, setDelayError] = useState('');

  const [completeTruck, setCompleteTruck] = useState(null);
  const [completeLiters, setCompleteLiters] = useState('6000');
  const [completeContainers, setCompleteContainers] = useState('300');
  const [completeTanodPin, setCompleteTanodPin] = useState('');
  const [completePhoto, setCompletePhoto] = useState(null);
  const [completeError, setCompleteError] = useState('');

  const [assignReq, setAssignReq] = useState(null);
  const [assignTruckId, setAssignTruckId] = useState('');
  const [assignEta, setAssignEta] = useState('');
  const [assignDropOff, setAssignDropOff] = useState('');
  const [assignAccess, setAssignAccess] = useState('roadside');
  const [assignCap, setAssignCap] = useState(5);
  const [assignError, setAssignError] = useState('');

  const availableTrucks = fleet.filter((f) => f.status === 'available');
  const sitRep = useMemo(
    () => computeRationingSitRep(deliveryHistory),
    [deliveryHistory]
  );
  const nrwImpact = useMemo(
    () => computeNrwLeakImpact(tickets),
    [tickets]
  );

  const handleExportCsv = () => {
    const csv = buildSitRepCsv(deliveryHistory, tickets);
    const filename = buildSitRepCsvFilename(new Date());
    try {
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setToast(t(lang, 'impact.csvExported'));
    } catch {
      setToast(t(lang, 'impact.csvError'));
    }
  };

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(''), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const handleUnlock = (e) => {
    e.preventDefault();
    if (gatePin.trim() !== DISPATCHER_PIN) {
      setGateError(t(lang, 'disp.gateInvalid'));
      setGateShakeTick((n) => n + 1);
      playLiquidTap('error');
      return;
    }
    playLiquidTap('confirm');
    setUnlocked(true);
    setGatePin('');
    setGateError('');
    try {
      window.sessionStorage.setItem(DISPATCHER_SESSION_KEY, '1');
    } catch {
      // Ignore restricted sessionStorage.
    }
  };

  const handleLock = () => {
    setUnlocked(false);
    try {
      window.sessionStorage.removeItem(DISPATCHER_SESSION_KEY);
    } catch {
      // Ignore restricted sessionStorage.
    }
  };

  const handleReset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      window.setTimeout(() => setConfirmReset(false), 4000);
      return;
    }
    onResetDemoData();
    setConfirmReset(false);
    setToast(t(lang, 'disp.resetDone'));
  };

  const openDelayModal = (truck) => {
    setDelayTruck(truck);
    setDelayReason('');
    setDelayEta('Rescheduled: Wed, 1:00 PM');
    setDelayError('');
  };

  const handleSaveDelay = (e) => {
    e.preventDefault();
    if (!delayReason.trim() || !delayEta.trim()) {
      setDelayError(t(lang, 'delay.validation'));
      return;
    }
    onUpdateStatus(delayTruck.id, 'delayed', {
      reason: delayReason.trim(),
      eta: delayEta.trim(),
    });
    setToast(t(lang, 'disp.toastUpdated', { unit: delayTruck.unit }));
    setDelayTruck(null);
  };

  const openCompleteModal = (truck) => {
    const defaultLiters = truck.capacityLiters || 5000;
    setCompleteTruck(truck);
    setCompleteLiters(String(defaultLiters));
    setCompleteContainers(String(Math.round(defaultLiters / 20)));
    setCompleteTanodPin('');
    setCompletePhoto(null);
    setCompleteError('');
  };

  const handleSaveComplete = (e) => {
    e.preventDefault();
    setCompleteError('');
    const res = onCompleteDelivery(completeTruck.id, {
      liters: Number(completeLiters) || 4000,
      containers: Number(completeContainers) || 200,
      tanodPin: completeTanodPin.trim(),
      photoDataUrl: completePhoto,
    });
    if (res && !res.ok && res.reason === 'invalid_pin') {
      setCompleteError(t(lang, 'pin.invalid'));
      return;
    }
    setToast(t(lang, 'disp.toastCompleted', { unit: completeTruck.unit }));
    if (expandedTruckId === completeTruck.id) {
      setExpandedTruckId(null);
    }
    setCompleteTruck(null);
  };

  const handleCopyAdvisory = async (truck) => {
    const linkedSchedule =
      schedules.find((s) => s.id === truck.targetScheduleId) || null;
    const text = buildBilingualAdvisory({ truck, schedule: linkedSchedule });
    try {
      await navigator.clipboard.writeText(text);
      setToast(t(lang, 'advisory.copiedToast'));
    } catch {
      if (navigator.share) {
        try {
          await navigator.share({ title: 'Tubig Catbalogan Advisory', text });
          return;
        } catch {
          // Ignore cancelled share.
        }
      }
      setToast(t(lang, 'advisory.copiedToast'));
    }
  };

  const openAssignModal = (req) => {
    const catalog = BARANGAY_CATALOG.find((b) => b.name === req.barangay);
    setAssignReq(req);
    setAssignTruckId(availableTrucks[0]?.id || '');
    setAssignEta('ETA 3:30 PM (Today)');
    setAssignDropOff(
      catalog?.defaultDropOff || `${req.barangay} ${req.purok} Drop-off`
    );
    setAssignAccess(req.accessType || 'roadside');
    setAssignCap(req.accessType === 'interior' ? 5 : 0);
    setAssignError('');
  };

  const handleSaveAssign = (e) => {
    e.preventDefault();
    if (!assignTruckId || !assignEta.trim() || !assignDropOff.trim()) {
      setAssignError(t(lang, 'assign.validation'));
      return;
    }
    const chosen = fleet.find((f) => f.id === assignTruckId);
    onAssignTruck({
      requestId: assignReq.id,
      truckId: assignTruckId,
      etaText: assignEta.trim(),
      dropOff: assignDropOff.trim(),
      accessType: assignAccess,
      rationCap: assignCap,
    });
    setToast(
      t(lang, 'disp.toastAssigned', {
        unit: chosen?.unit || 'Truck',
        barangay: assignReq.barangay,
        purok: assignReq.purok,
      })
    );
    setAssignReq(null);
  };

  // --- Clean iOS PIN Gate ---
  if (!unlocked) {
    return (
      <main className="flex flex-1 flex-col px-4 pt-4 pb-10">
        <section className="ios-card p-5">
          <h2 className="text-[19px] font-semibold tracking-[-0.015em] text-[#1C1C1E] dark:text-white">
            {t(lang, 'disp.gateTitle')}
          </h2>
          <p className="mt-1 text-[14px] leading-[1.4] text-[#6C6C70] dark:text-[#98989D]">
            {t(lang, 'disp.gateSubtitle')}
          </p>

          <form onSubmit={handleUnlock} className="mt-4 space-y-3">
            <div
              key={gateShakeTick}
              className={gateShakeTick > 0 && gateError ? 'lg-shake-x' : ''}
            >
              <input
                id="dispatcher-pin-input"
                type="password"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={4}
                value={gatePin}
                onChange={(e) => {
                  setGatePin(e.target.value.replace(/\D/g, '').slice(0, 4));
                  setGateError('');
                }}
                placeholder="••••"
                aria-label={t(lang, 'disp.gateLabel')}
                className="ios-input min-h-[54px] w-full text-center text-[24px] font-semibold tracking-[0.45em] tabular-nums"
              />
            </div>

            {gateError && (
              <p role="alert" className="text-[13px] font-medium text-[#D70015] dark:text-[#FF453A]">
                {gateError}
              </p>
            )}

            {demoMode && DISPATCHER_PIN === '8888' && (
              <p className="text-center text-[12px] text-[#8E8E93]">
                {t(lang, 'disp.gateHint')}
              </p>
            )}

            <button type="submit" className="ios-btn-primary h-[50px] w-full text-[16px]">
              {t(lang, 'disp.gateSubmit')}
            </button>
          </form>
        </section>
      </main>
    );
  }

  return (
    <main className="flex-1 space-y-3.5 px-4 pt-3.5 pb-12">
      {/* Compact Status, Reset & Lock Row */}
      <div className="no-print flex items-center justify-between gap-2 px-0.5 text-[13px] tabular-nums">
        <span className="font-medium text-[#248A3D] dark:text-[#30D158]">
          {t(lang, 'disp.availableCount', { count: availableTrucks.length })} / {fleet.length}
        </span>
        <div className="flex items-center gap-2.5">
          {demoMode && (
            <button
              type="button"
              onClick={handleReset}
              className={`ios-press inline-flex min-h-[34px] items-center gap-1 text-[13px] font-medium ${
                confirmReset
                  ? 'text-[#D70015] dark:text-[#FF453A]'
                  : 'text-[#6C6C70] dark:text-[#98989D]'
              }`}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{confirmReset ? t(lang, 'disp.resetConfirm') : t(lang, 'disp.resetBtn')}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleLock}
            aria-label={t(lang, 'disp.lockBtn')}
            className="ios-press inline-flex min-h-[34px] items-center gap-1 rounded-full bg-black/[0.06] px-2.5 text-[12.5px] font-medium text-[#1C1C1E] dark:bg-[#2C2C2E] dark:text-white"
          >
            <Lock className="h-3.5 w-3.5" strokeWidth={1.85} aria-hidden="true" />
            <span>{t(lang, 'disp.lockBtn')}</span>
          </button>
        </div>
      </div>

      {toast && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-[12px] bg-[#248A3D]/[0.1] px-3.5 py-2.5 text-[13px] font-medium text-[#248A3D] dark:bg-[#30D158]/[0.18] dark:text-[#30D158]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}

      {/* Collapsible Incoming 1-Line SMS Parser */}
      <section className="ios-grouped no-print">
        <button
          type="button"
          aria-expanded={smsOpen}
          onClick={() => setSmsOpen((v) => !v)}
          className="ios-press flex min-h-[48px] w-full items-center justify-between gap-2 px-4 py-2.5 text-left"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <MessageSquareText
              className="h-[18px] w-[18px] shrink-0 text-[#007AFF] dark:text-[#0A84FF]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span className="truncate text-[15px] font-medium text-[#1C1C1E] dark:text-white">
              {t(lang, 'sms.parserTitle')}
            </span>
          </div>
          {smsOpen ? (
            <ChevronUp className="h-4 w-4 shrink-0 text-[#8E8E93]" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 shrink-0 text-[#8E8E93]" aria-hidden="true" />
          )}
        </button>

        {smsOpen && (
          <div className="ios-hairline-t space-y-2.5 px-4 pt-3 pb-4">
            {demoMode && (
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setSmsInput(SAMPLE_SMS_COMMANDS.req);
                    setSmsError('');
                  }}
                  className="ios-press min-h-[32px] rounded-full bg-black/[0.06] px-3 text-[12px] font-medium text-[#007AFF] dark:bg-[#2C2C2E] dark:text-[#0A84FF]"
                >
                  {t(lang, 'sms.sampleReq')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSmsInput(SAMPLE_SMS_COMMANDS.tank);
                    setSmsError('');
                  }}
                  className="ios-press min-h-[32px] rounded-full bg-black/[0.06] px-3 text-[12px] font-medium text-[#D70015] dark:bg-[#2C2C2E] dark:text-[#FF453A]"
                >
                  {t(lang, 'sms.sampleTank')}
                </button>
              </div>
            )}

            <textarea
              id="disp-sms-input"
              rows={2}
              value={smsInput}
              onChange={(e) => {
                setSmsInput(e.target.value);
                setSmsError('');
              }}
              placeholder={t(lang, 'sms.inputPlaceholder')}
              aria-label={t(lang, 'sms.inputLabel')}
              className="ios-input w-full p-3 font-mono text-[12.5px]"
            />

            {smsError && (
              <p role="alert" className="text-[12.5px] font-medium text-[#D70015] dark:text-[#FF453A]">
                {smsError}
              </p>
            )}

            <button
              type="button"
              onClick={() => {
                setSmsError('');
                const res = onImportIncomingSms?.(smsInput);
                if (!res?.ok) {
                  setSmsError(
                    t(lang, res?.errorKey || 'sms.err.invalidFormat', res?.errorVars)
                  );
                  return;
                }
                if (res.command === 'REQ') {
                  setToast(
                    t(lang, 'sms.okReq', {
                      barangay: res.barangay,
                      purok: res.purok,
                    })
                  );
                } else if (res.command === 'TANK') {
                  setToast(
                    res.boostedFairness
                      ? t(lang, 'sms.okTankBoost', { id: res.tankId })
                      : t(lang, 'sms.okTank', { id: res.tankId, level: res.level })
                  );
                } else if (res.command === 'LEAK') {
                  setToast(
                    t(lang, 'sms.okLeak', {
                      id: res.ticketId,
                      barangay: res.barangay,
                      landmark: res.landmark,
                    })
                  );
                }
                setSmsInput('');
              }}
              className="ios-btn-primary h-[44px] w-full text-[14px]"
            >
              {t(lang, 'sms.parseApply')}
            </button>
          </div>
        )}
      </section>

      {/* True iOS 4-Way Sliding Liquid Glass Segmented Control (fits cleanly at 360px) */}
      <LiquidSegmentedControl
        className="no-print"
        ariaLabel={t(lang, 'disp.title')}
        value={dispTab}
        onChange={setDispTab}
        buttonClassName="px-1 text-[11.5px]"
        options={[
          { id: 'fleet', label: t(lang, 'disp.tabFleetShort') },
          { id: 'queue', label: t(lang, 'disp.tabQueueShort') },
          { id: 'tickets_dma', label: t(lang, 'disp.tabTicketsShort') },
          { id: 'impact', label: t(lang, 'disp.tabImpact') },
        ]}
      />

      {/* Panel 1: Active Fleet Control (Compact Expandable Summary Rows) */}
      {dispTab === 'fleet' && (
        <section aria-label={t(lang, 'disp.fleetHeading')} className="ios-grouped">
          {fleet.map((truck, idx) => {
            const fleetMeta = FLEET_META[truck.fleet] || FLEET_META.LGU;
            const statusMeta = STATUS_META[truck.status] || STATUS_META.available;
            const isAssigned = truck.status !== 'available';
            const isExpanded = isAssigned && expandedTruckId === truck.id;
            const hasHairline = idx < fleet.length - 1;

            return (
              <article
                key={truck.id}
                className={hasHairline ? 'ios-hairline-b' : ''}
              >
                {isAssigned ? (
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() =>
                      setExpandedTruckId((curr) =>
                        curr === truck.id ? null : truck.id
                      )
                    }
                    className="ios-press flex min-h-[64px] w-full items-center justify-between gap-3 px-4 py-3 text-left"
                  >
                    <div className="min-w-0">
                      <h3 className="truncate text-[16px] font-semibold tracking-[-0.015em] text-[#1C1C1E] dark:text-white">
                        {truck.unit}
                      </h3>
                      <p className="truncate text-[13px] text-[#6C6C70] tabular-nums dark:text-[#98989D]">
                        {fleetMeta.shortLabel} · {truck.barangay} {truck.purok} · {truck.tankPercent}%
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1.5 text-[12.5px] font-medium whitespace-nowrap ${statusMeta.textClass}`}
                      >
                        <span
                          className={`h-[7px] w-[7px] rounded-full ${statusMeta.dotClass}`}
                          aria-hidden="true"
                        />
                        {t(lang, statusMeta.labelKey)}
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4 text-[#8E8E93]" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-[#8E8E93]" aria-hidden="true" />
                      )}
                    </div>
                  </button>
                ) : (
                  <div className="flex min-h-[64px] w-full items-center justify-between gap-3 px-4 py-3">
                    <div className="min-w-0">
                      <h3 className="truncate text-[16px] font-semibold tracking-[-0.015em] text-[#1C1C1E] dark:text-white">
                        {truck.unit}
                      </h3>
                      <p className="truncate text-[13px] text-[#6C6C70] dark:text-[#98989D]">
                        {fleetMeta.shortLabel} · {t(lang, 'disp.unassignedDesc')}
                      </p>
                    </div>

                    <span
                      className={`inline-flex shrink-0 items-center gap-1.5 text-[12.5px] font-medium whitespace-nowrap ${statusMeta.textClass}`}
                    >
                      <span
                        className={`h-[7px] w-[7px] rounded-full ${statusMeta.dotClass}`}
                        aria-hidden="true"
                      />
                      {t(lang, statusMeta.labelKey)}
                    </span>
                  </div>
                )}

                {isExpanded && (
                  <div className="ios-hairline-t space-y-3 px-4 pt-3 pb-4">
                    {/* Status grid */}
                    <div className="grid grid-cols-2 gap-1.5">
                      {DISPATCH_STATUS_BUTTONS.map((stKey) => {
                        const meta = STATUS_META[stKey];
                        const active = truck.status === stKey;
                        return (
                          <button
                            key={stKey}
                            type="button"
                            aria-pressed={active}
                            onClick={() => {
                              if (stKey === 'delayed') {
                                openDelayModal(truck);
                              } else {
                                onUpdateStatus(truck.id, stKey);
                                setToast(
                                  t(lang, 'disp.toastUpdated', { unit: truck.unit })
                                );
                              }
                            }}
                            className={`ios-press min-h-[42px] rounded-[10px] px-2 text-[12.5px] font-semibold ${
                              active
                                ? meta.chipActiveClass
                                : 'bg-black/[0.06] text-[#1C1C1E] dark:bg-[#2C2C2E] dark:text-white'
                            }`}
                          >
                            {t(lang, meta.labelKey)}
                          </button>
                        );
                      })}
                    </div>

                    {/* Tank Volume Buttons (instant switch, zero slow color fade) */}
                    <div>
                      <p className="mb-1.5 text-[12px] font-medium text-[#6C6C70] dark:text-[#98989D]">
                        {t(lang, 'disp.tankLabel')}
                      </p>
                      <div className="grid grid-cols-4 gap-1.5">
                        {TANK_PERCENT_OPTIONS.map((pct) => {
                          const active = Number(truck.tankPercent) === pct;
                          const activeClass =
                            pct <= 25
                              ? 'bg-[#D70015] text-white dark:bg-[#FF453A]'
                              : pct === 50
                                ? 'bg-[#B25000] text-white dark:bg-[#FF9F0A] dark:text-black'
                                : 'bg-[#248A3D] text-white dark:bg-[#30D158] dark:text-black';
                          return (
                            <button
                              key={pct}
                              type="button"
                              aria-pressed={active}
                              onClick={() => {
                                onUpdateTankVolume(truck.id, pct);
                                setToast(
                                  t(lang, 'disp.toastUpdated', { unit: truck.unit })
                                );
                              }}
                              className={`min-h-[42px] rounded-[10px] text-[13px] font-semibold tabular-nums ${
                                active
                                  ? activeClass
                                  : 'bg-black/[0.06] text-[#1C1C1E] dark:bg-[#2C2C2E] dark:text-white'
                              }`}
                            >
                              {pct}%
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Ration Cap Segmented */}
                    <div className="ios-segmented grid grid-cols-3 gap-1">
                      {RATION_CAP_OPTIONS.map((cap) => {
                        const active = Number(truck.rationCap) === cap;
                        return (
                          <button
                            key={cap}
                            type="button"
                            aria-pressed={active}
                            aria-label={
                              cap === 0
                                ? t(lang, 'cap.none')
                                : t(lang, 'cap.option', { cap })
                            }
                            onClick={() => {
                              onUpdateRationCap(truck.id, cap);
                              setToast(
                                t(lang, 'disp.toastUpdated', { unit: truck.unit })
                              );
                            }}
                            className={`ios-press min-h-[36px] px-1 text-[12px] font-semibold whitespace-nowrap tabular-nums ${
                              active
                                ? 'ios-segmented-thumb'
                                : 'text-[#6C6C70] dark:text-[#98989D]'
                            }`}
                          >
                            {cap === 0 ? t(lang, 'cap.none') : `${cap} / HH`}
                          </button>
                        );
                      })}
                    </div>

                    {/* Household Cap Tally Counter */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[12px] font-medium text-[#6C6C70] tabular-nums dark:text-[#98989D]">
                        <span>{t(lang, 'tally.label')}</span>
                        <span>
                          {t(lang, 'tally.served', {
                            count: truck.householdsServed || 0,
                          })}{' '}
                          ·{' '}
                          {t(lang, 'tally.containersLeft', {
                            count: getRemainingContainers(
                              truck.tankPercent,
                              truck.capacityLiters
                            ),
                          })}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onIncrementHouseholds?.(truck.id, -1)}
                          aria-label="Subtract household served"
                          className="ios-press min-h-[42px] w-[48px] shrink-0 rounded-[10px] bg-black/[0.06] text-[14px] font-semibold text-[#1C1C1E] tabular-nums dark:bg-[#2C2C2E] dark:text-white"
                        >
                          −1
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onIncrementHouseholds?.(truck.id, 1);
                            setToast(
                              t(lang, 'disp.toastUpdated', { unit: truck.unit })
                            );
                          }}
                          className="ios-press min-h-[42px] flex-1 rounded-[10px] bg-[#007AFF]/[0.12] px-3 text-[13.5px] font-semibold text-[#007AFF] dark:bg-[#0A84FF]/[0.2] dark:text-[#0A84FF]"
                        >
                          {t(lang, 'tally.addBtn')}
                        </button>
                      </div>
                    </div>

                    {/* Water Safety Advisory 3-Segment Control */}
                    <div className="space-y-1.5">
                      <p className="text-[12px] font-medium text-[#6C6C70] dark:text-[#98989D]">
                        {t(lang, 'quality.label')}
                      </p>
                      <div className="ios-segmented grid grid-cols-3 gap-1">
                        {WATER_QUALITY_ORDER.map((qKey) => {
                          const active = (truck.waterQuality || 'potable') === qKey;
                          const qMeta = WATER_QUALITY_META[qKey];
                          return (
                            <button
                              key={qKey}
                              type="button"
                              aria-pressed={active}
                              onClick={() => {
                                onUpdateWaterQuality?.(truck.id, qKey);
                                setToast(
                                  t(lang, 'disp.toastUpdated', { unit: truck.unit })
                                );
                              }}
                              className={`ios-press min-h-[36px] px-1 text-[11.5px] font-semibold whitespace-nowrap ${
                                active
                                  ? 'ios-segmented-thumb'
                                  : 'text-[#6C6C70] dark:text-[#98989D]'
                              }`}
                            >
                              <span className={active ? qMeta.textClass : ''}>
                                {t(lang, qMeta.shortLabelKey)}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 1-Tap Bilingual FB / Messenger Advisory Button */}
                    <button
                      type="button"
                      onClick={() => handleCopyAdvisory(truck)}
                      className="ios-press inline-flex h-[44px] w-full items-center justify-center gap-1.5 rounded-[12px] bg-black/[0.06] px-3 text-[13.5px] font-semibold text-[#1C1C1E] dark:bg-[#2C2C2E] dark:text-white"
                    >
                      <Share2 className="h-4 w-4 text-[#007AFF] dark:text-[#0A84FF]" strokeWidth={2} aria-hidden="true" />
                      <span>{t(lang, 'advisory.copyBtn')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openCompleteModal(truck)}
                      className="ios-press h-[46px] w-full rounded-[12px] bg-[#248A3D] text-[14px] font-semibold text-white dark:bg-[#30D158] dark:text-black"
                    >
                      {t(lang, 'disp.markCompleted')}
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </section>
      )}

      {/* Panel 2: Incoming Priority Queue */}
      {dispTab === 'queue' && (
        <section aria-label={t(lang, 'disp.queueHeading')} className="ios-grouped">
          {rankedRequests.map((req, index) => {
            const access = ACCESS_TYPE_META[req.accessType] || ACCESS_TYPE_META.roadside;
            const assignedTruck = fleet.find((f) => f.id === req.assignedTruckId);

            return (
              <article
                key={req.id}
                className={`flex items-center justify-between gap-3 px-4 py-3 ${
                  index < rankedRequests.length - 1 ? 'ios-hairline-b' : ''
                }`}
              >
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-semibold text-[#1C1C1E] dark:text-white">
                    <span className="mr-1.5 text-[#8E8E93] tabular-nums">
                      #{index + 1}
                    </span>
                    {req.barangay}
                  </p>
                  <p className="text-[12.5px] text-[#6C6C70] tabular-nums dark:text-[#98989D]">
                    {req.purok} · {t(lang, access.shortLabelKey)} ·{' '}
                    {req.fairness?.score ?? 0} {t(lang, 'disp.pts')}
                  </p>
                </div>

                {assignedTruck ? (
                  <span className="shrink-0 text-[12.5px] font-medium text-[#248A3D] dark:text-[#30D158]">
                    {t(lang, 'disp.alreadyAssigned')}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => openAssignModal(req)}
                    className="ios-press shrink-0 rounded-full bg-[#007AFF] px-3.5 py-2 text-[12.5px] font-semibold text-white dark:bg-[#0A84FF]"
                  >
                    {t(lang, 'disp.assignBtn')}
                  </button>
                )}
              </article>
            );
          })}
        </section>
      )}

      {/* Panel 3: Tickets & DMA */}
      {dispTab === 'tickets_dma' && (
        <div className="space-y-5">
          <section>
            <h2 className="ios-section-header">
              {t(lang, 'disp.ticketsHeading')} ({tickets.length})
            </h2>
            {tickets.length === 0 ? (
              <div className="ios-card px-4 py-6 text-center text-[14px] text-[#6C6C70] dark:text-[#98989D]">
                {t(lang, 'ticket.empty')}
              </div>
            ) : (
              <div className="space-y-3">
                {tickets.map((ticket) => {
                  const stMeta = TICKET_STATUS_META[ticket.status] || TICKET_STATUS_META.open;
                  const isLeak = ticket.type === 'leak';
                  const sevMeta = isLeak ? LEAK_SEVERITY_META[ticket.severity] : null;
                  const draftVal =
                    replyDrafts[ticket.id] !== undefined
                      ? replyDrafts[ticket.id]
                      : ticket.officialReply || '';

                  return (
                    <article key={ticket.id} className="ios-card space-y-2.5 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="truncate text-[15px] font-semibold text-[#1C1C1E] dark:text-white">
                            {ticket.barangay} — {isLeak ? ticket.landmark : ticket.purok}
                          </h3>
                          <p className="text-[12.5px] text-[#6C6C70] tabular-nums dark:text-[#98989D]">
                            {ticket.id} ·{' '}
                            {isLeak && sevMeta
                              ? t(lang, sevMeta.labelKey)
                              : t(lang, `comp.cat.${ticket.category}`)}
                          </p>
                        </div>
                        <span
                          className={`inline-flex shrink-0 items-center gap-1.5 text-[12px] font-medium ${stMeta.textClass}`}
                        >
                          <span
                            className={`h-[7px] w-[7px] rounded-full ${stMeta.dotClass}`}
                            aria-hidden="true"
                          />
                          {t(lang, stMeta.labelKey)}
                        </span>
                      </div>

                      {ticket.message && (
                        <p className="text-[14px] leading-[1.4] text-[#1C1C1E] dark:text-white/90">
                          {ticket.message}
                        </p>
                      )}

                      {ticket.photoDataUrl && (
                        <img
                          src={ticket.photoDataUrl}
                          alt={`Attached ${ticket.id}`}
                          className="h-24 w-36 rounded-[10px] object-cover"
                        />
                      )}

                      <div className="ios-segmented grid grid-cols-3 gap-1">
                        {TICKET_STATUS_ORDER.map((stKey) => {
                          const meta = TICKET_STATUS_META[stKey];
                          const active = ticket.status === stKey;
                          return (
                            <button
                              key={stKey}
                              type="button"
                              aria-pressed={active}
                              onClick={() => {
                                onUpdateTicket?.(ticket.id, {
                                  status: stKey,
                                  officialReply: draftVal,
                                });
                                setToast(t(lang, 'disp.ticketSaved', { id: ticket.id }));
                              }}
                              className={`ios-press min-h-[36px] px-1 text-[11px] leading-tight font-semibold ${
                                active
                                  ? 'ios-segmented-thumb'
                                  : 'text-[#6C6C70] dark:text-[#98989D]'
                              }`}
                            >
                              {t(lang, meta.labelKey)}
                            </button>
                          );
                        })}
                      </div>

                      <div className="space-y-2">
                        <textarea
                          rows={2}
                          value={draftVal}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({
                              ...prev,
                              [ticket.id]: e.target.value,
                            }))
                          }
                          placeholder={t(lang, 'disp.replyPlaceholder')}
                          className="ios-input w-full p-2.5 text-[13.5px]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateTicket?.(ticket.id, {
                              status: ticket.status,
                              officialReply: draftVal,
                            });
                            setReplyDrafts((prev) => {
                              const next = { ...prev };
                              delete next[ticket.id];
                              return next;
                            });
                            setToast(t(lang, 'disp.ticketSaved', { id: ticket.id }));
                          }}
                          className="ios-btn-primary h-[42px] w-full text-[13.5px]"
                        >
                          {t(lang, 'disp.saveReply')}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <section>
            <h2 className="ios-section-header">{t(lang, 'disp.dmaHeading')}</h2>
            <div className="ios-grouped">
              {dmaZones.map((zone, idx) => {
                const curMeta =
                  DMA_STATUS_META[zone.status] || DMA_STATUS_META.scheduled_window;
                return (
                  <article
                    key={zone.id}
                    className={`space-y-2 p-4 ${
                      idx < dmaZones.length - 1 ? 'ios-hairline-b' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="truncate text-[15px] font-semibold text-[#1C1C1E] dark:text-white">
                          {zone.zoneName}
                        </h3>
                        <p className="text-[12px] text-[#6C6C70] tabular-nums dark:text-[#98989D]">
                          {zone.code}
                        </p>
                      </div>
                      <span
                        className={`inline-flex shrink-0 items-center gap-1.5 text-[12px] font-medium ${curMeta.textClass}`}
                      >
                        <span
                          className={`h-[7px] w-[7px] rounded-full ${curMeta.dotClass}`}
                          aria-hidden="true"
                        />
                        {t(lang, curMeta.labelKey)}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5">
                      {DMA_STATUS_ORDER.map((stKey) => {
                        const meta = DMA_STATUS_META[stKey];
                        const active = zone.status === stKey;
                        return (
                          <button
                            key={stKey}
                            type="button"
                            aria-pressed={active}
                            onClick={() => {
                              onUpdateDmaStatus?.(zone.id, stKey);
                              setToast(
                                t(lang, 'disp.dmaSaved', {
                                  code: zone.code,
                                  status: t(lang, meta.labelKey),
                                })
                              );
                            }}
                            className={`ios-press min-h-[38px] rounded-[10px] px-1 text-[11px] leading-tight font-semibold ${
                              active
                                ? meta.btnActiveClass
                                : 'bg-black/[0.06] text-[#1C1C1E] dark:bg-[#2C2C2E] dark:text-white'
                            }`}
                          >
                            {stKey === 'turbidity_pause'
                              ? t(lang, 'dma.status.turbidity_pauseShort')
                              : t(lang, meta.labelKey)}
                          </button>
                        );
                      })}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* Panel 4: Impact Suite (CDRRMO SitRep + TCC NRW Leak Impact) */}
      {dispTab === 'impact' && (
        <div className="sitrep-printable space-y-4">
          {/* Card 1: CDRRMO Rationing Situation Report */}
          <section className="ios-card space-y-3 p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-[17px] leading-snug font-bold tracking-[-0.015em] text-[#1C1C1E] dark:text-white">
                  {t(lang, 'impact.sitrepTitle')}
                </h2>
                <p className="mt-0.5 text-[12.5px] text-[#6C6C70] dark:text-[#98989D]">
                  {t(lang, 'impact.sitrepSub')}
                </p>
              </div>
            </div>

            <div className="no-print grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleExportCsv}
                className="ios-btn-primary inline-flex min-h-[42px] items-center justify-center gap-1.5 px-3 text-[13px]"
              >
                <Download className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                <span className="truncate">{t(lang, 'impact.exportCsv')}</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="ios-press inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-[14px] bg-black/[0.06] px-3 text-[13px] font-semibold text-[#1C1C1E] dark:bg-[#2C2C2E] dark:text-white"
              >
                <Printer className="h-4 w-4 shrink-0 text-[#007AFF] dark:text-[#0A84FF]" strokeWidth={2} aria-hidden="true" />
                <span className="truncate">{t(lang, 'impact.printSitrep')}</span>
              </button>
            </div>

            {/* KPI Grid */}
            <div className="grid grid-cols-2 gap-2 pt-1 tabular-nums">
              <div className="lg-sub-pill rounded-[14px] p-3">
                <p className="text-[11.5px] font-medium text-[#6C6C70] dark:text-[#98989D]">
                  {t(lang, 'impact.totalLiters')}
                </p>
                <p className="mt-0.5 text-[20px] font-bold text-[#007AFF] dark:text-[#0A84FF]">
                  <span className="no-print"><AnimatedNumber value={sitRep.totalLiters} /></span>
                  <span className="hidden print:inline">{sitRep.totalLiters.toLocaleString()}</span> L
                </p>
              </div>
              <div className="lg-sub-pill rounded-[14px] p-3">
                <p className="text-[11.5px] font-medium text-[#6C6C70] dark:text-[#98989D]">
                  {t(lang, 'impact.totalContainers')}
                </p>
                <p className="mt-0.5 text-[20px] font-bold text-[#1C1C1E] dark:text-white">
                  <span className="no-print"><AnimatedNumber value={sitRep.totalContainers} /></span>
                  <span className="hidden print:inline">{sitRep.totalContainers.toLocaleString()}</span>
                </p>
              </div>
              <div className="lg-sub-pill rounded-[14px] p-3">
                <p className="text-[11.5px] font-medium text-[#6C6C70] dark:text-[#98989D]">
                  {t(lang, 'impact.verifiedDrops')}
                </p>
                <p className="mt-0.5 text-[18px] font-bold text-[#248A3D] dark:text-[#30D158]">
                  <span className="no-print"><AnimatedNumber value={sitRep.verifiedDrops} /></span>
                  <span className="hidden print:inline">{sitRep.verifiedDrops}</span> / {sitRep.totalDrops}
                </p>
              </div>
              <div className="lg-sub-pill rounded-[14px] p-3">
                <p className="text-[11.5px] font-medium text-[#6C6C70] dark:text-[#98989D]">
                  {t(lang, 'impact.residentConfirms')}
                </p>
                <p className="mt-0.5 text-[18px] font-bold text-[#1C1C1E] dark:text-white">
                  <span className="text-[#248A3D] dark:text-[#30D158]">
                    <span className="no-print"><AnimatedNumber value={sitRep.totalConfirmedYes} /></span>
                    <span className="hidden print:inline">{sitRep.totalConfirmedYes}</span>
                  </span>
                  {' / '}
                  <span className="text-[#D70015] dark:text-[#FF453A]">
                    <span className="no-print"><AnimatedNumber value={sitRep.totalDisputedNo} /></span>
                    <span className="hidden print:inline">{sitRep.totalDisputedNo}</span>
                  </span>
                </p>
              </div>
            </div>

            {/* Agency Breakdown */}
            <div className="ios-hairline-t space-y-2 pt-3">
              <h3 className="text-[12.5px] font-semibold text-[#6C6C70] dark:text-[#98989D]">
                {t(lang, 'impact.agencyBreakdown')}
              </h3>
              <div className="space-y-1.5">
                {sitRep.agencies.map((ag) => {
                  const meta = FLEET_META[ag.key] || FLEET_META.LGU;
                  const pct =
                    sitRep.totalLiters > 0
                      ? Math.round((ag.liters / sitRep.totalLiters) * 100)
                      : 0;
                  return (
                    <div key={ag.key} className="space-y-1 text-[13px] tabular-nums">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-[#1C1C1E] dark:text-white">
                          {t(lang, meta.labelKey)}
                        </span>
                        <span className="text-[#6C6C70] dark:text-[#98989D]">
                          {ag.liters.toLocaleString()} L ·{' '}
                          {t(lang, 'impact.dropsCount', { count: ag.drops })}
                        </span>
                      </div>
                      <div className="h-[6px] w-full overflow-hidden rounded-full bg-black/[0.08] dark:bg-white/[0.14]">
                        <div
                          className="lg-progress-fill h-full rounded-full"
                          style={{
                            width: `${Math.max(ag.liters > 0 ? 4 : 0, pct)}%`,
                            backgroundColor: meta.truckColor,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Top Barangays Served */}
            <div className="ios-hairline-t space-y-2 pt-3">
              <h3 className="text-[12.5px] font-semibold text-[#6C6C70] dark:text-[#98989D]">
                {t(lang, 'impact.topBarangays')}
              </h3>
              {sitRep.topBarangays.length === 0 ? (
                <p className="text-[13px] text-[#8E8E93]">
                  {t(lang, 'impact.noDeliveries')}
                </p>
              ) : (
                <div className="space-y-1.5">
                  {sitRep.topBarangays.map((b, idx) => (
                    <div
                      key={b.barangay}
                      className="flex items-center justify-between gap-2 text-[13px] tabular-nums"
                    >
                      <span className="min-w-0 truncate text-[#1C1C1E] dark:text-white">
                        <span className="mr-1.5 text-[#8E8E93]">#{idx + 1}</span>
                        {b.barangay}
                      </span>
                      <span className="shrink-0 font-semibold text-[#1C1C1E] dark:text-white">
                        {b.liters.toLocaleString()} L
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Card 2: TCC Non-Revenue Water (NRW) Leak Impact */}
          <section className="ios-card space-y-3 p-4">
            <div>
              <h2 className="text-[17px] leading-snug font-bold tracking-[-0.015em] text-[#1C1C1E] dark:text-white">
                {t(lang, 'impact.nrwTitle')}
              </h2>
              <p className="mt-0.5 text-[12.5px] text-[#6C6C70] dark:text-[#98989D]">
                {t(lang, 'impact.nrwSub')}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
              <div className="rounded-[12px] bg-[#C93400]/[0.09] p-2.5 dark:bg-[#FF9F0A]/[0.16]">
                <p className="text-[18px] font-bold text-[#B25000] dark:text-[#FF9F0A]">
                  {nrwImpact.openCount}
                </p>
                <p className="text-[11px] font-medium text-[#6C6C70] dark:text-[#98989D]">
                  {t(lang, 'impact.leaksOpen')}
                </p>
              </div>
              <div className="rounded-[12px] bg-[#007AFF]/[0.09] p-2.5 dark:bg-[#0A84FF]/[0.16]">
                <p className="text-[18px] font-bold text-[#007AFF] dark:text-[#0A84FF]">
                  {nrwImpact.inReviewCount}
                </p>
                <p className="text-[11px] font-medium text-[#6C6C70] dark:text-[#98989D]">
                  {t(lang, 'impact.leaksReview')}
                </p>
              </div>
              <div className="rounded-[12px] bg-[#248A3D]/[0.09] p-2.5 dark:bg-[#30D158]/[0.16]">
                <p className="text-[18px] font-bold text-[#248A3D] dark:text-[#30D158]">
                  {nrwImpact.resolvedCount}
                </p>
                <p className="text-[11px] font-medium text-[#6C6C70] dark:text-[#98989D]">
                  {t(lang, 'impact.leaksResolved')}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 tabular-nums">
              <div className="rounded-[12px] bg-[#D70015]/[0.08] p-3 dark:bg-[#FF453A]/[0.16]">
                <p className="text-[11.5px] font-medium text-[#6C6C70] dark:text-[#98989D]">
                  {t(lang, 'impact.estActiveLoss')}
                </p>
                <p className="mt-0.5 text-[18px] font-bold text-[#D70015] dark:text-[#FF453A]">
                  {t(lang, 'impact.perDay', {
                    liters: nrwImpact.activeLossLPerDay.toLocaleString(),
                  })}
                </p>
              </div>
              <div className="rounded-[12px] bg-[#248A3D]/[0.08] p-3 dark:bg-[#30D158]/[0.16]">
                <p className="text-[11.5px] font-medium text-[#6C6C70] dark:text-[#98989D]">
                  {t(lang, 'impact.estSaved')}
                </p>
                <p className="mt-0.5 text-[18px] font-bold text-[#248A3D] dark:text-[#30D158]">
                  {t(lang, 'impact.perDay', {
                    liters: nrwImpact.savedLPerDay.toLocaleString(),
                  })}
                </p>
              </div>
            </div>

            <p className="text-[11.5px] text-[#8E8E93] tabular-nums">
              {t(lang, 'impact.lossAssumption')}
            </p>

            <div className="ios-hairline-t space-y-2 pt-3">
              <h3 className="text-[12.5px] font-semibold text-[#6C6C70] dark:text-[#98989D]">
                {t(lang, 'impact.topHotspots')}
              </h3>
              {nrwImpact.hotspots.length === 0 ? (
                <p className="text-[13px] text-[#8E8E93]">
                  {t(lang, 'impact.noLeaks')}
                </p>
              ) : (
                <div className="space-y-1.5">
                  {nrwImpact.hotspots.map((hs, idx) => (
                    <div
                      key={hs.barangay}
                      className="flex items-center justify-between gap-2 text-[13px] tabular-nums"
                    >
                      <span className="min-w-0 truncate text-[#1C1C1E] dark:text-white">
                        <span className="mr-1.5 text-[#8E8E93]">#{idx + 1}</span>
                        {hs.barangay}
                        <span className="ml-1.5 text-[11.5px] text-[#8E8E93]">
                          (
                          {hs.activeCount > 0
                            ? t(lang, 'impact.activeCount', { count: hs.activeCount })
                            : t(lang, 'impact.allResolved')}
                          )
                        </span>
                      </span>
                      <span className="shrink-0 font-semibold text-[#D70015] dark:text-[#FF453A]">
                        {t(lang, 'impact.perDay', {
                          liters: (hs.activeLossLPerDay || hs.totalLossLPerDay).toLocaleString(),
                        })}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          <p className="text-center text-[11.5px] text-[#8E8E93] tabular-nums">
            {t(lang, 'impact.generatedAt', {
              date: new Date().toLocaleDateString('en-PH', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
              }),
            })}
          </p>
        </div>
      )}

      {/* Delay Sheet */}
      {delayTruck && (
        <div
          className="ios-sheet-backdrop fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setDelayTruck(null)}
        >
          <div
            className="ios-sheet pb-safe w-full max-w-md px-5 pt-2.5 pb-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ios-grabber" aria-hidden="true" />
            <div className="flex items-center justify-between gap-2 pb-2">
              <h3 className="text-[20px] font-bold tracking-[-0.02em] text-[#000000] dark:text-white">
                {t(lang, 'delay.title')}
              </h3>
              <button
                type="button"
                onClick={() => setDelayTruck(null)}
                aria-label={t(lang, 'req.close')}
                className="flex h-[36px] w-[36px] items-center justify-center rounded-full bg-black/[0.06] text-[#6C6C70] dark:bg-[#2C2C2E] dark:text-[#98989D]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={handleSaveDelay} className="mt-2 space-y-3">
              <div className="ios-grouped">
                <div className="ios-hairline-b px-4 py-3">
                  <textarea
                    rows={2}
                    value={delayReason}
                    onChange={(e) => {
                      setDelayReason(e.target.value);
                      setDelayError('');
                    }}
                    placeholder={t(lang, 'delay.reasonPlaceholder')}
                    className="w-full resize-none bg-transparent text-[15px] text-[#1C1C1E] placeholder:text-[#8E8E93] focus:outline-none dark:text-white"
                  />
                </div>
                <div className="px-4 py-2.5">
                  <input
                    type="text"
                    value={delayEta}
                    onChange={(e) => {
                      setDelayEta(e.target.value);
                      setDelayError('');
                    }}
                    placeholder={t(lang, 'delay.etaPlaceholder')}
                    className="min-h-[34px] w-full bg-transparent text-[15px] font-medium text-[#1C1C1E] placeholder:text-[#8E8E93] focus:outline-none dark:text-white"
                  />
                </div>
              </div>
              {delayError && (
                <p className="text-[13px] font-medium text-[#D70015] dark:text-[#FF453A]">
                  {delayError}
                </p>
              )}
              <button
                type="submit"
                className="ios-press h-[50px] w-full rounded-[14px] bg-[#D70015] text-[16px] font-semibold text-white dark:bg-[#FF453A]"
              >
                {t(lang, 'delay.save')}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Mark Completed Sheet */}
      {completeTruck && (
        <div
          className="ios-sheet-backdrop fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setCompleteTruck(null)}
        >
          <div
            className="ios-sheet pb-safe w-full max-w-md px-5 pt-2.5 pb-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ios-grabber" aria-hidden="true" />
            <div className="flex items-center justify-between gap-2 pb-2">
              <h3 className="text-[20px] font-bold tracking-[-0.02em] text-[#000000] dark:text-white">
                {t(lang, 'complete.title')}
              </h3>
              <button
                type="button"
                onClick={() => setCompleteTruck(null)}
                aria-label={t(lang, 'req.close')}
                className="flex h-[36px] w-[36px] items-center justify-center rounded-full bg-black/[0.06] text-[#6C6C70] dark:bg-[#2C2C2E] dark:text-[#98989D]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <p className="text-[14px] text-[#6C6C70] dark:text-[#98989D]">
              {t(lang, 'complete.subtitle', {
                barangay: completeTruck.barangay,
                purok: completeTruck.purok,
                unit: completeTruck.unit,
              })}
            </p>
            <form onSubmit={handleSaveComplete} className="mt-3 space-y-3">
              <div className="ios-grouped">
                <div className="ios-hairline-b flex items-center justify-between gap-3 px-4 py-2.5">
                  <label className="text-[14px] font-medium text-[#1C1C1E] dark:text-white">
                    {t(lang, 'complete.litersLabel')}
                  </label>
                  <input
                    type="number"
                    min={100}
                    step={100}
                    value={completeLiters}
                    onChange={(e) => {
                      setCompleteLiters(e.target.value);
                      const n = Number(e.target.value);
                      if (n > 0) setCompleteContainers(String(Math.round(n / 20)));
                    }}
                    className="ios-input min-h-[38px] w-24 px-2.5 text-right text-[15px] font-semibold tabular-nums"
                  />
                </div>
                <div className="ios-hairline-b flex items-center justify-between gap-3 px-4 py-2.5">
                  <label className="text-[14px] font-medium text-[#1C1C1E] dark:text-white">
                    {t(lang, 'complete.containersLabel')}
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={completeContainers}
                    onChange={(e) => setCompleteContainers(e.target.value)}
                    className="ios-input min-h-[38px] w-24 px-2.5 text-right text-[15px] font-semibold tabular-nums"
                  />
                </div>
                <div className="ios-hairline-b flex items-center justify-between gap-3 px-4 py-2.5">
                  <div className="min-w-0">
                    <label
                      htmlFor="complete-tanod-pin"
                      className="block text-[14px] font-medium text-[#1C1C1E] dark:text-white"
                    >
                      {t(lang, 'proof.tanodPinLabel')}
                    </label>
                    {demoMode && UNIVERSAL_BARANGAY_PIN === '0000' && (
                      <p className="text-[11.5px] text-[#6C6C70] dark:text-[#98989D]">
                        {t(lang, 'proof.tanodPinHint')}
                      </p>
                    )}
                  </div>
                  <input
                    id="complete-tanod-pin"
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={completeTanodPin}
                    onChange={(e) => {
                      setCompleteTanodPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                      setCompleteError('');
                    }}
                    placeholder="••••"
                    className="ios-input min-h-[38px] w-20 px-2.5 text-center text-[15px] font-semibold tracking-[0.25em] tabular-nums"
                  />
                </div>
                <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <span className="text-[14px] font-medium text-[#1C1C1E] dark:text-white">
                    {t(lang, 'proof.photoLabel')}
                  </span>
                  {completePhoto ? (
                    <div className="flex items-center gap-2">
                      <img
                        src={completePhoto}
                        alt="Delivery proof"
                        className="h-9 w-9 rounded-[8px] object-cover ring-1 ring-black/10"
                      />
                      <button
                        type="button"
                        onClick={() => setCompletePhoto(null)}
                        aria-label="Remove photo"
                        className="flex h-[32px] w-[32px] items-center justify-center rounded-full bg-black/[0.06] text-[#D70015] dark:bg-[#2C2C2E] dark:text-[#FF453A]"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  ) : (
                    <label className="ios-press inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full bg-black/[0.06] px-3 text-[12.5px] font-medium text-[#007AFF] dark:bg-[#2C2C2E] dark:text-[#0A84FF]">
                      <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t(lang, 'proof.photoAdd')}</span>
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          try {
                            const dataUrl = await resizeProofPhoto(file);
                            setCompletePhoto(dataUrl);
                          } catch {
                            // Ignore photo read failure.
                          }
                        }}
                      />
                    </label>
                  )}
                </div>
              </div>
              {completeError && (
                <p role="alert" className="text-[13px] font-medium text-[#D70015] dark:text-[#FF453A]">
                  {completeError}
                </p>
              )}
              <button
                type="submit"
                className="ios-press h-[50px] w-full rounded-[14px] bg-[#248A3D] text-[16px] font-semibold text-white dark:bg-[#30D158] dark:text-black"
              >
                {t(lang, 'complete.save')}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Assign Truck Sheet */}
      {assignReq && (
        <div
          className="ios-sheet-backdrop fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setAssignReq(null)}
        >
          <div
            className="ios-sheet pb-safe max-h-[88dvh] w-full max-w-md overflow-y-auto px-5 pt-2.5 pb-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ios-grabber" aria-hidden="true" />
            <div className="flex items-center justify-between gap-2 pb-2">
              <h3 className="text-[20px] font-bold tracking-[-0.02em] text-[#000000] dark:text-white">
                {t(lang, 'assign.title')}
              </h3>
              <button
                type="button"
                onClick={() => setAssignReq(null)}
                aria-label={t(lang, 'req.close')}
                className="flex h-[36px] w-[36px] items-center justify-center rounded-full bg-black/[0.06] text-[#6C6C70] dark:bg-[#2C2C2E] dark:text-[#98989D]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <p className="text-[14px] text-[#6C6C70] tabular-nums dark:text-[#98989D]">
              {t(lang, 'assign.subtitle', {
                barangay: assignReq.barangay,
                purok: assignReq.purok,
                score: assignReq.fairness?.score ?? 0,
              })}
            </p>

            {availableTrucks.length === 0 ? (
              <p className="mt-4 rounded-[12px] bg-[#C93400]/[0.1] p-3 text-[14px] font-medium text-[#B25000] dark:bg-[#FF9F0A]/[0.16] dark:text-[#FF9F0A]">
                {t(lang, 'disp.noTrucksAvailable')}
              </p>
            ) : (
              <form onSubmit={handleSaveAssign} className="mt-3 space-y-3">
                <div className="ios-grouped">
                  <div className="ios-hairline-b relative">
                    <select
                      value={assignTruckId}
                      onChange={(e) => setAssignTruckId(e.target.value)}
                      className="custom-select w-full bg-transparent pr-10 pl-4 text-[15px] font-medium text-[#1C1C1E] focus:outline-none dark:text-white"
                    >
                      {availableTrucks.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.unit} ({f.fleet}) — {f.tankPercent}%
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-[#8E8E93]"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="ios-hairline-b px-4 py-2.5">
                    <input
                      type="text"
                      value={assignEta}
                      onChange={(e) => setAssignEta(e.target.value)}
                      placeholder={t(lang, 'assign.etaPlaceholder')}
                      className="min-h-[34px] w-full bg-transparent text-[15px] font-medium text-[#1C1C1E] placeholder:text-[#8E8E93] focus:outline-none dark:text-white"
                    />
                  </div>
                  <div className="px-4 py-2.5">
                    <input
                      type="text"
                      value={assignDropOff}
                      onChange={(e) => setAssignDropOff(e.target.value)}
                      placeholder={t(lang, 'assign.dropOffPlaceholder')}
                      className="min-h-[34px] w-full bg-transparent text-[15px] text-[#1C1C1E] placeholder:text-[#8E8E93] focus:outline-none dark:text-white"
                    />
                  </div>
                </div>

                <div className="ios-segmented grid grid-cols-2 gap-1">
                  {['roadside', 'interior'].map((type) => (
                    <button
                      key={type}
                      type="button"
                      aria-pressed={assignAccess === type}
                      onClick={() => setAssignAccess(type)}
                      className={`ios-press min-h-[36px] text-[13px] font-semibold ${
                        assignAccess === type
                          ? 'ios-segmented-thumb'
                          : 'text-[#6C6C70] dark:text-[#98989D]'
                      }`}
                    >
                      {t(lang, `access.${type}Short`)}
                    </button>
                  ))}
                </div>

                <div className="ios-segmented grid grid-cols-3 gap-1">
                  {RATION_CAP_OPTIONS.map((cap) => (
                    <button
                      key={cap}
                      type="button"
                      aria-pressed={assignCap === cap}
                      onClick={() => setAssignCap(cap)}
                      className={`ios-press min-h-[36px] text-[12px] font-semibold ${
                        assignCap === cap
                          ? 'ios-segmented-thumb'
                          : 'text-[#6C6C70] dark:text-[#98989D]'
                      }`}
                    >
                      {cap === 0 ? t(lang, 'cap.none') : t(lang, 'cap.option', { cap })}
                    </button>
                  ))}
                </div>

                {assignError && (
                  <p className="text-[13px] font-medium text-[#D70015] dark:text-[#FF453A]">
                    {assignError}
                  </p>
                )}

                <button type="submit" className="ios-btn-primary h-[50px] w-full text-[16px]">
                  {t(lang, 'assign.save')}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </main>
  );
}

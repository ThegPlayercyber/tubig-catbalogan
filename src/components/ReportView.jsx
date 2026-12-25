import { useEffect, useState } from 'react';
import {
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  LocateFixed,
  QrCode,
  Trash2,
  X,
} from 'lucide-react';
import AnimatedNumber from './AnimatedNumber.jsx';
import {
  COMPLAINT_CATEGORIES,
  LEAK_SEVERITIES,
  LEAK_SEVERITY_META,
  QR_TANK_LEVEL_META,
  QUICK_PUROK_CHIPS,
  TICKET_STATUS_META,
} from '../data/appConfig.js';
import {
  BARANGAY_CATALOG,
  OFFICIAL_EMERGENCY_CONTACTS,
  UNIVERSAL_BARANGAY_PIN,
} from '../data/catbaloganData.js';
import { t } from '../data/i18n.js';
import { buildLeakSms, buildTankSms } from '../utils/smsProtocol.js';
import SmsFallbackCard from './SmsFallbackCard.jsx';
import TankQrPosterModal from './TankQrPosterModal.jsx';
import LiquidSegmentedControl from './LiquidSegmentedControl.jsx';
import { playLiquidTap } from '../utils/liquidSound.js';

function formatTicketTime(iso) {
  try {
    return new Date(iso).toLocaleString('en-PH', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

function resizePhotoFile(file) {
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

export default function ReportView({
  lang,
  demoMode = false,
  initialSubTab = 'complaints',
  initialTankId = null,
  fromDeepLink = false,
  tickets,
  tanks,
  onSubmitComplaint,
  onSubmitLeak,
  onUpdateTankLevelWithPin,
  onGoToFairness,
}) {
  const [subTab, setSubTab] = useState(initialSubTab);

  // Complaint state
  const [compCategory, setCompCategory] = useState('missed_delivery');
  const [compBarangay, setCompBarangay] = useState(BARANGAY_CATALOG[0]?.name || 'Brgy. Mercedes');
  const [compPurok, setCompPurok] = useState('Purok 6');
  const [compMessage, setCompMessage] = useState('');
  const [compContact, setCompContact] = useState('');
  const [compError, setCompError] = useState('');
  const [compShakeTick, setCompShakeTick] = useState(0);
  const [compSuccess, setCompSuccess] = useState(null);

  // Leak state
  const [leakBarangay, setLeakBarangay] = useState('Brgy. 9 (Poblacion)');
  const [leakLandmark, setLeakLandmark] = useState('');
  const [leakSeverity, setLeakSeverity] = useState('burst_pipe');
  const [leakMessage, setLeakMessage] = useState('');
  const [leakPhoto, setLeakPhoto] = useState(null);
  const [leakCoords, setLeakCoords] = useState(null);
  const [leakGpsUsed, setLeakGpsUsed] = useState(false);
  const [leakGpsNote, setLeakGpsNote] = useState('');
  const [leakError, setLeakError] = useState('');
  const [leakShakeTick, setLeakShakeTick] = useState(0);
  const [leakSuccess, setLeakSuccess] = useState(null);

  // Tank QR state
  const [selectedTankId, setSelectedTankId] = useState(
    initialTankId || tanks[0]?.id || 'BRGY-MERCEDES-T1'
  );
  const [posterTank, setPosterTank] = useState(null);
  const [tankPinTarget, setTankPinTarget] = useState(null);
  const [tankPin, setTankPin] = useState('');
  const [tankPinError, setTankPinError] = useState('');
  const [tankShakeTick, setTankShakeTick] = useState(0);
  const [tankFeedback, setTankFeedback] = useState(null);
  const [tankUndo, setTankUndo] = useState(null);

  useEffect(() => {
    if (!tankUndo) return undefined;
    const timer = window.setTimeout(() => setTankUndo(null), 4000);
    return () => window.clearTimeout(timer);
  }, [tankUndo]);

  useEffect(() => {
    if (initialSubTab) setSubTab(initialSubTab);
  }, [initialSubTab]);

  useEffect(() => {
    if (initialTankId && tanks.some((tk) => tk.id === initialTankId)) {
      setSelectedTankId(initialTankId);
    }
  }, [initialTankId, tanks]);

  const activeTank = tanks.find((tk) => tk.id === selectedTankId) || tanks[0];

  const handleComplaintSubmit = (e) => {
    e.preventDefault();
    setCompError('');
    setCompSuccess(null);

    if (!compMessage.trim()) {
      setCompError(t(lang, 'comp.missingMessage'));
      setCompShakeTick((n) => n + 1);
      playLiquidTap('error');
      return;
    }

    const res = onSubmitComplaint({
      category: compCategory,
      barangay: compBarangay,
      purok: compPurok,
      message: compMessage,
      contact: compContact,
    });

    if (res.ok) {
      playLiquidTap('confirm');
      setCompSuccess(res.ticket);
      setCompMessage('');
      setCompContact('');
    }
  };

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const thumb = await resizePhotoFile(file);
      setLeakPhoto(thumb);
    } catch {
      setLeakPhoto(null);
    }
  };

  const handleUseGps = () => {
    setLeakGpsNote('');
    const fallbackEntry = BARANGAY_CATALOG.find((b) => b.name === leakBarangay);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLeakCoords(fallbackEntry?.coords || [11.7753, 124.8861]);
      setLeakGpsUsed(false);
      setLeakGpsNote(t(lang, 'leak.gpsFallback', { barangay: leakBarangay }));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(5));
        const lng = Number(pos.coords.longitude.toFixed(5));
        setLeakCoords([lat, lng]);
        setLeakGpsUsed(true);
        setLeakGpsNote(t(lang, 'leak.gpsLocked', { lat, lng }));
      },
      () => {
        setLeakCoords(fallbackEntry?.coords || [11.7753, 124.8861]);
        setLeakGpsUsed(false);
        setLeakGpsNote(t(lang, 'leak.gpsFallback', { barangay: leakBarangay }));
      },
      { timeout: 6000 }
    );
  };

  const handleLeakSubmit = (e) => {
    e.preventDefault();
    setLeakError('');
    setLeakSuccess(null);

    if (!leakLandmark.trim()) {
      setLeakError(t(lang, 'leak.missingLandmark'));
      setLeakShakeTick((n) => n + 1);
      playLiquidTap('error');
      return;
    }

    const res = onSubmitLeak({
      barangay: leakBarangay,
      landmark: leakLandmark,
      severity: leakSeverity,
      message: leakMessage,
      photoDataUrl: leakPhoto,
      coords: leakCoords,
      gpsUsed: leakGpsUsed,
    });

    if (res.ok) {
      playLiquidTap('confirm');
      setLeakSuccess(res.ticket);
      setLeakLandmark('');
      setLeakMessage('');
      setLeakPhoto(null);
      setLeakCoords(null);
      setLeakGpsUsed(false);
      setLeakGpsNote('');
    }
  };

  const openTankPinModal = (tank, newLevel) => {
    setTankPinTarget({ tank, newLevel });
    setTankPin('');
    setTankPinError('');
    setTankFeedback(null);
  };

  const handleConfirmTankPin = (e) => {
    e.preventDefault();
    if (!tankPinTarget) return;
    const res = onUpdateTankLevelWithPin(
      tankPinTarget.tank.id,
      tankPinTarget.newLevel,
      tankPin
    );
    if (!res.ok) {
      setTankPinError(t(lang, 'pin.invalid'));
      setTankShakeTick((n) => n + 1);
      playLiquidTap('error');
      return;
    }
    playLiquidTap('confirm');

    const prevLevel = tankPinTarget.tank.level;
    const confirmedPin = tankPin;
    setTankFeedback({
      boosted: res.boostedFairness,
      message: res.boostedFairness
        ? t(lang, 'qr.boostedToast', { id: res.tankId })
        : t(lang, 'qr.updatedToast', {
            id: res.tankId,
            level: t(lang, QR_TANK_LEVEL_META[res.newLevel].labelKey),
          }),
    });
    if (prevLevel !== res.newLevel) {
      setTankUndo({
        tankId: res.tankId,
        prevLevel,
        pin: confirmedPin,
      });
    } else {
      setTankUndo(null);
    }
    setTankPinTarget(null);
  };

  return (
    <main className="lg-tab-enter flex-1 space-y-4 px-4 pt-2.5 pb-44">
      {/* True iOS 3-Way Sliding Liquid Glass Segmented Control */}
      <LiquidSegmentedControl
        ariaLabel={t(lang, 'rep.title')}
        value={subTab}
        onChange={setSubTab}
        buttonClassName="px-1.5 text-[12.5px]"
        options={[
          { id: 'complaints', label: t(lang, 'rep.tabComplaints') },
          { id: 'leaks', label: t(lang, 'rep.tabLeaks') },
          { id: 'qr', label: t(lang, 'rep.tabQr') },
        ]}
      />

      {/* --- SUB-TAB 1: COMPLAINTS --- */}
      {subTab === 'complaints' && (
        <div className="space-y-5">
          <form onSubmit={handleComplaintSubmit} className="space-y-3">
            <div className="ios-grouped">
              <div className="ios-hairline-b relative pt-2">
                <label
                  htmlFor="comp-cat"
                  className="block px-4 text-[12px] font-medium text-[#6C6C70] dark:text-[#98989D]"
                >
                  {t(lang, 'comp.category')}
                </label>
                <select
                  id="comp-cat"
                  value={compCategory}
                  onChange={(e) => setCompCategory(e.target.value)}
                  className="custom-select w-full bg-transparent pr-10 pl-4 text-[15px] font-medium text-[#1C1C1E] focus:outline-none dark:text-white"
                >
                  {COMPLAINT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {t(lang, `comp.cat.${cat}`)}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute top-[62%] right-3.5 h-4 w-4 -translate-y-1/2 text-[#8E8E93]"
                  aria-hidden="true"
                />
              </div>

              <div className="ios-hairline-b relative pt-2">
                <label
                  htmlFor="comp-brgy"
                  className="block px-4 text-[12px] font-medium text-[#6C6C70] dark:text-[#98989D]"
                >
                  {t(lang, 'req.barangay')}
                </label>
                <select
                  id="comp-brgy"
                  value={compBarangay}
                  onChange={(e) => setCompBarangay(e.target.value)}
                  className="custom-select w-full bg-transparent pr-10 pl-4 text-[15px] font-medium text-[#1C1C1E] focus:outline-none dark:text-white"
                >
                  {BARANGAY_CATALOG.map((b) => (
                    <option key={b.name} value={b.name}>
                      {b.name}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute top-[62%] right-3.5 h-4 w-4 -translate-y-1/2 text-[#8E8E93]"
                  aria-hidden="true"
                />
              </div>

              <div className="ios-hairline-b px-4 py-2.5">
                <label
                  htmlFor="comp-purok"
                  className="mb-1 block text-[12px] font-medium text-[#6C6C70] dark:text-[#98989D]"
                >
                  {t(lang, 'req.purok')}
                </label>
                <input
                  id="comp-purok"
                  type="text"
                  value={compPurok}
                  onChange={(e) => setCompPurok(e.target.value)}
                  placeholder={t(lang, 'req.purokPlaceholder')}
                  className="w-full bg-transparent text-[15px] text-[#1C1C1E] placeholder:text-[#8E8E93] focus:outline-none dark:text-white"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {QUICK_PUROK_CHIPS.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => setCompPurok(chip)}
                      className={`ios-press min-h-[30px] rounded-full px-2.5 text-[12px] font-medium ${
                        compPurok.trim().toLowerCase() === chip.toLowerCase()
                          ? 'bg-[#007AFF] text-white dark:bg-[#0A84FF]'
                          : 'lg-sub-pill text-[#121826] dark:text-white'
                      }`}
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>

              <div className="ios-hairline-b px-4 py-3">
                <label
                  htmlFor="comp-message"
                  className="mb-1 block text-[12px] font-medium text-[#6C6C70] dark:text-[#98989D]"
                >
                  {t(lang, 'comp.message')}
                </label>
                <textarea
                  id="comp-message"
                  rows={3}
                  value={compMessage}
                  onChange={(e) => {
                    setCompMessage(e.target.value);
                    setCompError('');
                  }}
                  placeholder={t(lang, 'comp.messagePlaceholder')}
                  className="w-full resize-none bg-transparent text-[15px] leading-[1.4] text-[#1C1C1E] placeholder:text-[#8E8E93] focus:outline-none dark:text-white"
                />
              </div>

              <div className="px-4 py-2.5">
                <label
                  htmlFor="comp-contact"
                  className="mb-1 block text-[12px] font-medium text-[#6C6C70] dark:text-[#98989D]"
                >
                  {t(lang, 'comp.contact')}
                </label>
                <input
                  id="comp-contact"
                  type="tel"
                  value={compContact}
                  onChange={(e) => setCompContact(e.target.value)}
                  placeholder={t(lang, 'comp.contactPlaceholder')}
                  className="min-h-[34px] w-full bg-transparent text-[15px] text-[#1C1C1E] placeholder:text-[#8E8E93] focus:outline-none dark:text-white"
                />
              </div>
            </div>

            {compError && (
              <p
                key={compShakeTick}
                role="alert"
                className="lg-shake-x px-1 text-[13px] font-medium text-[#D70015] dark:text-[#FF453A]"
              >
                {compError}
              </p>
            )}

            {compSuccess && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-[12px] bg-[#248A3D]/[0.1] px-3.5 py-2.5 text-[13px] text-[#1C1C1E] dark:bg-[#30D158]/[0.18] dark:text-white"
              >
                <span className="lg-pop-burst mt-0.5 inline-flex shrink-0 rounded-full text-[#248A3D] dark:text-[#30D158]">
                  <CheckCircle2
                    className="h-4 w-4"
                    aria-hidden="true"
                  />
                </span>
                <span>
                  <strong className="font-semibold">
                    {t(lang, 'comp.createdTitle', { id: compSuccess.id })}
                  </strong>{' '}
                  — {t(lang, 'comp.createdBody')}
                </span>
              </div>
            )}

            <button type="submit" className="ios-btn-primary h-[50px] w-full text-[16px]">
              {t(lang, 'comp.submit')}
            </button>
          </form>

          <MySubmittedTickets tickets={tickets} lang={lang} />

          {/* Official Emergency Contacts (clean grouped list) */}
          <section>
            <h2 className="ios-section-header">{t(lang, 'contacts.heading')}</h2>
            <div className="ios-grouped">
              {OFFICIAL_EMERGENCY_CONTACTS.map((c, idx) => (
                <div
                  key={c.id}
                  className={`px-4 py-3 ${
                    idx < OFFICIAL_EMERGENCY_CONTACTS.length - 1 ? 'ios-hairline-b' : ''
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-[15px] font-semibold text-[#1C1C1E] dark:text-white">
                      {c.label[lang]}
                    </p>
                    <p className="shrink-0 text-[13px] font-medium text-[#007AFF] tabular-nums dark:text-[#0A84FF]">
                      {demoMode
                        ? c.number
                        : c.number.replace(/\s*\(Placeholder\)/gi, '')}
                    </p>
                  </div>
                  <p className="mt-0.5 text-[12.5px] font-normal text-[#6C6C70] dark:text-[#98989D]">
                    {demoMode
                      ? c.note[lang]
                      : (c.note[lang] || '')
                          .replace(/\s*\(sample hotline\)/gi, '')
                          .replace(/\s*\(sample nga numero\)/gi, '')}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* --- SUB-TAB 2: BROKEN-PIPE LEAKS --- */}
      {subTab === 'leaks' && (
        <div className="space-y-5">
          <form onSubmit={handleLeakSubmit} className="space-y-3">
            <div className="ios-grouped">
              <div className="ios-hairline-b relative pt-2">
                <label
                  htmlFor="leak-brgy"
                  className="block px-4 text-[12px] font-medium text-[#6C6C70] dark:text-[#98989D]"
                >
                  {t(lang, 'req.barangay')}
                </label>
                <select
                  id="leak-brgy"
                  value={leakBarangay}
                  onChange={(e) => setLeakBarangay(e.target.value)}
                  className="custom-select w-full bg-transparent pr-10 pl-4 text-[15px] font-medium text-[#1C1C1E] focus:outline-none dark:text-white"
                >
                  {BARANGAY_CATALOG.map((b) => (
                    <option key={b.name} value={b.name}>
                      {b.name}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute top-[62%] right-3.5 h-4 w-4 -translate-y-1/2 text-[#8E8E93]"
                  aria-hidden="true"
                />
              </div>

              <div className="ios-hairline-b px-4 py-2.5">
                <label
                  htmlFor="leak-landmark"
                  className="mb-1 block text-[12px] font-medium text-[#6C6C70] dark:text-[#98989D]"
                >
                  {t(lang, 'leak.landmark')}
                </label>
                <input
                  id="leak-landmark"
                  type="text"
                  value={leakLandmark}
                  onChange={(e) => {
                    setLeakLandmark(e.target.value);
                    setLeakError('');
                  }}
                  placeholder={t(lang, 'leak.landmarkPlaceholder')}
                  className="min-h-[34px] w-full bg-transparent text-[15px] text-[#1C1C1E] placeholder:text-[#8E8E93] focus:outline-none dark:text-white"
                />
              </div>

              <div className="ios-hairline-b px-4 py-3">
                <p className="mb-2 text-[13px] font-medium text-[#6C6C70] dark:text-[#98989D]">
                  {t(lang, 'leak.severity')}
                </p>
                <div className="ios-segmented grid grid-cols-3 gap-1">
                  {LEAK_SEVERITIES.map((sev) => {
                    const meta = LEAK_SEVERITY_META[sev];
                    const active = leakSeverity === sev;
                    return (
                      <button
                        key={sev}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setLeakSeverity(sev)}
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
              </div>

              <div className="ios-hairline-b px-4 py-3">
                <label
                  htmlFor="leak-message"
                  className="mb-1 block text-[12px] font-medium text-[#6C6C70] dark:text-[#98989D]"
                >
                  {t(lang, 'comp.message')}
                </label>
                <textarea
                  id="leak-message"
                  rows={2}
                  value={leakMessage}
                  onChange={(e) => setLeakMessage(e.target.value)}
                  placeholder={t(lang, 'comp.messagePlaceholder')}
                  className="w-full resize-none bg-transparent text-[15px] leading-[1.4] text-[#1C1C1E] placeholder:text-[#8E8E93] focus:outline-none dark:text-white"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 px-4 py-3">
                <label className="ios-press inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full bg-black/[0.06] px-3.5 text-[13px] font-medium text-[#1C1C1E] dark:bg-[#2C2C2E] dark:text-white">
                  <Camera className="h-4 w-4 text-[#007AFF] dark:text-[#0A84FF]" strokeWidth={1.8} aria-hidden="true" />
                  {t(lang, 'leak.photoBtn')}
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handlePhotoChange}
                    className="sr-only"
                  />
                </label>

                <button
                  type="button"
                  onClick={handleUseGps}
                  className="ios-press inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-black/[0.06] px-3.5 text-[13px] font-medium text-[#1C1C1E] dark:bg-[#2C2C2E] dark:text-white"
                >
                  <LocateFixed className="h-4 w-4 text-[#248A3D] dark:text-[#30D158]" strokeWidth={1.8} aria-hidden="true" />
                  {t(lang, 'leak.gpsBtn')}
                </button>

                {leakGpsNote && (
                  <p className="w-full text-[12px] text-[#6C6C70] tabular-nums dark:text-[#98989D]">
                    {leakGpsNote}
                  </p>
                )}

                {leakPhoto && (
                  <div className="relative mt-1 overflow-hidden rounded-[12px]">
                    <img
                      src={leakPhoto}
                      alt="Attached leak preview"
                      className="h-24 w-36 object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setLeakPhoto(null)}
                      aria-label={t(lang, 'leak.photoRemove')}
                      className="absolute top-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-white"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {leakError && (
              <p
                key={leakShakeTick}
                role="alert"
                className="lg-shake-x px-1 text-[13px] font-medium text-[#D70015] dark:text-[#FF453A]"
              >
                {leakError}
              </p>
            )}

            {leakSuccess && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-[12px] bg-[#248A3D]/[0.1] px-3.5 py-2.5 text-[13px] text-[#1C1C1E] dark:bg-[#30D158]/[0.18] dark:text-white"
              >
                <span className="lg-pop-burst mt-0.5 inline-flex shrink-0 rounded-full text-[#248A3D] dark:text-[#30D158]">
                  <CheckCircle2
                    className="h-4 w-4"
                    aria-hidden="true"
                  />
                </span>
                <span>
                  <strong className="font-semibold">
                    {t(lang, 'leak.createdTitle', { id: leakSuccess.id })}
                  </strong>{' '}
                  — {t(lang, 'leak.createdBody')}
                </span>
              </div>
            )}

            <button
              type="submit"
              className="ios-btn-primary h-[50px] w-full bg-[#C93400] text-[16px] hover:bg-[#a62b00] dark:bg-[#FF9F0A] dark:text-black"
            >
              {t(lang, 'leak.submit')}
            </button>

            <SmsFallbackCard
              lang={lang}
              smsBody={buildLeakSms({
                barangay: leakBarangay,
                severity: leakSeverity,
                landmark: leakLandmark,
              })}
            />
          </form>

          <MySubmittedTickets tickets={tickets} lang={lang} />
        </div>
      )}

      {/* --- SUB-TAB 3: TANK QR CHECK-IN --- */}
      {subTab === 'qr' && activeTank && (
        <div className="space-y-4">
          {/* Select / Simulate QR Scan row + QR Poster shortcut */}
          <div className="flex items-center gap-2">
            <div className="ios-card relative min-w-0 flex-1 overflow-hidden">
              <label htmlFor="tank-qr-select" className="sr-only">
                {t(lang, 'qr.selectLabel')}
              </label>
              <select
                id="tank-qr-select"
                value={activeTank.id}
                onChange={(e) => {
                  setSelectedTankId(e.target.value);
                  setTankFeedback(null);
                  setTankUndo(null);
                }}
                className="custom-select block w-full min-w-0 bg-transparent pr-11 pl-4 text-[14px] font-medium text-[#1C1C1E] focus:outline-none dark:text-white"
              >
                {tanks.map((tk) => (
                  <option key={tk.id} value={tk.id}>
                    {tk.barangay} ({tk.purok}) · {tk.id.replace(/^BRGY-/, '')}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-[#8E8E93]"
                aria-hidden="true"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                playLiquidTap('tap');
                setPosterTank(activeTank);
              }}
              aria-label={t(lang, 'qr.viewPoster')}
              title={t(lang, 'qr.viewPoster')}
              className="lg-sub-pill ios-press flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-full text-[#007AFF] dark:text-[#409CFF]"
            >
              <QrCode className="h-[19px] w-[19px]" strokeWidth={1.9} aria-hidden="true" />
            </button>
          </div>

          {/* Active Tank Card with Animated Vertical Liquid Wave Tank Gauge */}
          <section className="ios-card lg-specular space-y-3.5 p-4">
            {(() => {
              const curLevel = activeTank.level || 'half';
              const curMeta = QR_TANK_LEVEL_META[curLevel] || QR_TANK_LEVEL_META.half;
              const tankPct = curLevel === 'full' ? 100 : curLevel === 'half' ? 50 : 0;
              const fillVisualHeight = curLevel === 'full' ? 100 : curLevel === 'half' ? 52 : 6;
              const fillGradient =
                curLevel === 'full'
                  ? 'linear-gradient(180deg, #34C759 0%, #248A3D 100%)'
                  : curLevel === 'half'
                    ? 'linear-gradient(180deg, #FFB340 0%, #C93400 100%)'
                    : 'linear-gradient(180deg, #FF6961 0%, #D70015 100%)';
              const waveFill =
                curLevel === 'full' ? '#34C759' : curLevel === 'half' ? '#FFB340' : '#FF6961';

              return (
                <div className="flex items-center gap-3.5">
                  {/* Rounded Vertical Liquid Wave Tank Vessel */}
                  <div
                    role="img"
                    aria-label={`${activeTank.barangay} tank level ${tankPct}%`}
                    className="relative h-[86px] w-[58px] shrink-0 overflow-hidden rounded-[16px] bg-[#0F2342]/[0.08] shadow-[inset_0_2px_6px_rgba(15,23,42,0.12)] ring-1 ring-black/[0.1] dark:bg-white/[0.08] dark:ring-white/[0.18]"
                  >
                    <div
                      className="absolute inset-x-0 bottom-0 transition-all duration-500"
                      style={{
                        height: `${fillVisualHeight}%`,
                        background: fillGradient,
                        transitionTimingFunction: 'var(--lg-spring)',
                      }}
                    >
                      {tankPct > 10 && (
                        <div className="pointer-events-none absolute -top-[8px] left-0 h-[10px] w-[200%] overflow-hidden">
                          <svg
                            viewBox="0 0 120 12"
                            preserveAspectRatio="none"
                            className="lg-wave-slosh block h-full w-full"
                            aria-hidden="true"
                          >
                            <path
                              d="M0 6 Q 15 0, 30 6 T 60 6 T 90 6 T 120 6 V 12 H 0 Z"
                              fill={waveFill}
                            />
                          </svg>
                        </div>
                      )}
                    </div>
                    <span
                      className={`relative z-10 flex h-full w-full items-center justify-center text-[13px] font-bold tabular-nums ${
                        tankPct >= 50
                          ? 'text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]'
                          : 'text-[#121826] dark:text-white'
                      }`}
                    >
                      <AnimatedNumber value={tankPct} />%
                    </span>
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="truncate text-[18px] leading-snug font-semibold tracking-[-0.015em] text-[#1C1C1E] dark:text-white">
                        {activeTank.barangay}
                      </h2>
                      <span
                        className={`mt-0.5 inline-flex shrink-0 items-center gap-1.5 text-[12.5px] font-semibold ${curMeta.textClass}`}
                      >
                        <span
                          className={`h-[7px] w-[7px] rounded-full ${curMeta.dotClass}`}
                          aria-hidden="true"
                        />
                        {t(lang, curMeta.shortLabelKey)}
                      </span>
                    </div>
                    <p className="text-[12.5px] text-[#6C6C70] tabular-nums dark:text-[#98989D]">
                      {activeTank.purok} · {activeTank.id} ·{' '}
                      <span className="whitespace-nowrap">
                        {activeTank.capacityLiters.toLocaleString()} L
                      </span>
                    </p>
                    <p className="text-[12px] text-[#8E8E93] tabular-nums">
                      {activeTank.label} ·{' '}
                      {t(lang, 'qr.lastUpdated', {
                        time: formatTicketTime(activeTank.lastUpdated),
                      })}
                      {activeTank.syncState === 'pending' && ` · ${t(lang, 'sync.pending')}`}
                      {activeTank.syncState === 'synced' && ` · ${t(lang, 'sync.synced')}`}
                    </p>
                    {fromDeepLink && initialTankId === activeTank.id && (
                      <p className="text-[12px] font-medium text-[#007AFF] dark:text-[#0A84FF]">
                        {t(lang, 'qr.deepLinkBadge')}
                      </p>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* 3 Tactile Check-In Buttons (Active level de-emphasized with checkmark) */}
            <div className="space-y-2 pt-0.5">
              {['full', 'half', 'empty'].map((lvl) => {
                const meta = QR_TANK_LEVEL_META[lvl];
                const isCurrent = activeTank.level === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    disabled={isCurrent}
                    aria-pressed={isCurrent}
                    onClick={() => openTankPinModal(activeTank, lvl)}
                    className={`inline-flex h-[48px] w-full items-center justify-center gap-1.5 rounded-full text-[15px] font-semibold ${
                      isCurrent
                        ? 'lg-sub-pill cursor-default text-[#4E5B6E] opacity-80 dark:text-[#A1ACBD]'
                        : `ios-press ${meta.btnClass} shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]`
                    }`}
                  >
                    {isCurrent && (
                      <Check className="h-4 w-4" strokeWidth={2.3} aria-hidden="true" />
                    )}
                    <span>
                      {t(lang, meta.labelKey)}
                      {isCurrent ? ` · ${t(lang, 'qr.currentBadge')}` : ''}
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setPosterTank(activeTank)}
              className="lg-sub-pill ios-press inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full text-[14px] font-semibold text-[#007AFF] dark:text-[#409CFF]"
            >
              <QrCode className="h-4 w-4" strokeWidth={1.85} aria-hidden="true" />
              {t(lang, 'qr.viewPoster')}
            </button>
          </section>

          {tankFeedback && (
            <div
              role="status"
              className={`lg-reveal-up flex flex-wrap items-center justify-between gap-2 rounded-[16px] px-3.5 py-3 text-[13px] font-medium ${
                tankFeedback.boosted
                  ? 'bg-[#D70015]/[0.1] text-[#D70015] dark:bg-[#FF453A]/[0.18] dark:text-[#FF6961]'
                  : 'bg-[#248A3D]/[0.1] text-[#248A3D] dark:bg-[#30D158]/[0.18] dark:text-[#30D158]'
              }`}
            >
              <div className="min-w-0 flex-1">
                <p>{tankFeedback.message}</p>
                {tankFeedback.boosted && onGoToFairness && (
                  <button
                    type="button"
                    onClick={onGoToFairness}
                    className="ios-press mt-1 text-[12.5px] font-semibold text-[#007AFF] dark:text-[#409CFF]"
                  >
                    {t(lang, 'qr.viewFairness')} ›
                  </button>
                )}
              </div>
              {tankUndo && (
                <button
                  type="button"
                  onClick={() => {
                    onUpdateTankLevelWithPin(
                      tankUndo.tankId,
                      tankUndo.prevLevel,
                      tankUndo.pin
                    );
                    playLiquidTap('tap');
                    setTankFeedback({
                      boosted: false,
                      message: t(lang, 'qr.undoneToast', {
                        id: tankUndo.tankId,
                        level: t(lang, QR_TANK_LEVEL_META[tankUndo.prevLevel].shortLabelKey),
                      }),
                    });
                    setTankUndo(null);
                  }}
                  className="lg-sub-pill ios-press min-h-[34px] shrink-0 rounded-full px-3 text-[12.5px] font-semibold text-[#121826] dark:text-white"
                >
                  {t(lang, 'qr.undoBtn')}
                </button>
              )}
            </div>
          )}

          <SmsFallbackCard
            lang={lang}
            smsBody={buildTankSms({
              tankId: activeTank.id,
              level: activeTank.level,
              pin:
                demoMode && UNIVERSAL_BARANGAY_PIN === '0000' ? '0000' : 'XXXX',
            })}
          />

          {/* Inset Grouped Tank Directory */}
          <section>
            <h3 className="ios-section-header">
              {t(lang, 'qr.allTanksHeading', { count: tanks.length })}
            </h3>
            <div className="ios-grouped">
              {tanks.map((tk, idx) => {
                const meta = QR_TANK_LEVEL_META[tk.level] || QR_TANK_LEVEL_META.half;
                return (
                  <div
                    key={tk.id}
                    className={`flex items-center justify-between gap-2 px-4 py-2.5 ${
                      idx < tanks.length - 1 ? 'ios-hairline-b' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTankId(tk.id);
                        setTankFeedback(null);
                      }}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="truncate text-[15px] font-semibold text-[#1C1C1E] dark:text-white">
                        {tk.barangay}
                      </p>
                      <p className="text-[12.5px] text-[#6C6C70] tabular-nums dark:text-[#98989D]">
                        {tk.purok} · {tk.id}
                      </p>
                    </button>

                    <span
                      className={`inline-flex shrink-0 items-center gap-1.5 text-[12.5px] font-medium ${meta.textClass}`}
                    >
                      <span
                        className={`h-[7px] w-[7px] rounded-full ${meta.dotClass}`}
                        aria-hidden="true"
                      />
                      {t(lang, meta.shortLabelKey)}
                    </span>

                    <button
                      type="button"
                      onClick={() => setPosterTank(tk)}
                      aria-label={t(lang, 'qr.viewPoster')}
                      className="ios-press flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full text-[#007AFF] dark:text-[#0A84FF]"
                    >
                      <QrCode className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* Tank PIN Bottom Sheet */}
      {tankPinTarget && (
        <div
          className="ios-sheet-backdrop fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setTankPinTarget(null)}
        >
          <div
            className="ios-sheet pb-safe w-full max-w-md px-5 pt-2.5 pb-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ios-grabber" aria-hidden="true" />
            <div className="flex items-center justify-between gap-2 pb-2">
              <h3 className="text-[20px] font-bold tracking-[-0.02em] text-[#000000] dark:text-white">
                {t(lang, 'pin.title')}
              </h3>
              <button
                type="button"
                onClick={() => setTankPinTarget(null)}
                aria-label={t(lang, 'req.close')}
                className="flex h-[36px] w-[36px] items-center justify-center rounded-full bg-black/[0.06] text-[#6C6C70] dark:bg-[#2C2C2E] dark:text-[#98989D]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <p className="text-[14px] text-[#6C6C70] dark:text-[#98989D]">
              {tankPinTarget.tank.id} →{' '}
              <span className="font-semibold text-[#1C1C1E] dark:text-white">
                {t(lang, QR_TANK_LEVEL_META[tankPinTarget.newLevel].labelKey)}
              </span>
            </p>
            <form onSubmit={handleConfirmTankPin} className="mt-4 space-y-3">
              <div
                key={tankShakeTick}
                className={tankShakeTick > 0 && tankPinError ? 'lg-shake-x' : ''}
              >
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  autoFocus
                  value={tankPin}
                  onChange={(e) => {
                    setTankPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                    setTankPinError('');
                  }}
                  placeholder="••••"
                  className="ios-input min-h-[54px] w-full bg-white text-center text-[24px] font-semibold tracking-[0.45em] tabular-nums dark:bg-[#2C2C2E]"
                />
              </div>
              {tankPinError && (
                <p className="text-[13px] font-medium text-[#D70015] dark:text-[#FF453A]">
                  {tankPinError}
                </p>
              )}
              {demoMode && UNIVERSAL_BARANGAY_PIN === '0000' && (
                <p className="text-center text-[12px] text-[#8E8E93]">
                  {t(lang, 'pin.demoHint')}
                </p>
              )}
              <button type="submit" className="ios-btn-primary h-[50px] w-full text-[16px]">
                {t(lang, 'qr.confirmTankSubmit')}
              </button>
            </form>
          </div>
        </div>
      )}

      <TankQrPosterModal
        tank={posterTank}
        lang={lang}
        onClose={() => setPosterTank(null)}
      />
    </main>
  );
}

function MySubmittedTickets({ tickets, lang }) {
  return (
    <section aria-label={t(lang, 'ticket.myHeading')}>
      <h2 className="ios-section-header">
        {t(lang, 'ticket.myHeading')} ({tickets.length})
      </h2>

      {tickets.length === 0 ? (
        <div className="ios-card px-4 py-6 text-center text-[14px] text-[#6C6C70] dark:text-[#98989D]">
          <span className="lg-idle-float inline-block">{t(lang, 'ticket.empty')}</span>
        </div>
      ) : (
        <div className="ios-grouped">
          {tickets.map((ticket, idx) => {
            const stMeta = TICKET_STATUS_META[ticket.status] || TICKET_STATUS_META.open;
            const isLeak = ticket.type === 'leak';
            const sevMeta = isLeak ? LEAK_SEVERITY_META[ticket.severity] : null;

            return (
              <article
                key={ticket.id}
                className={`p-4 ${idx < tickets.length - 1 ? 'ios-hairline-b' : ''}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate text-[16px] font-semibold text-[#1C1C1E] dark:text-white">
                      {ticket.barangay} — {isLeak ? ticket.landmark : ticket.purok}
                    </h3>
                    <p className="text-[13px] text-[#6C6C70] tabular-nums dark:text-[#98989D]">
                      {ticket.id} ·{' '}
                      {isLeak && sevMeta
                        ? t(lang, sevMeta.labelKey)
                        : t(lang, `comp.cat.${ticket.category}`)}
                    </p>
                  </div>

                  <span
                    className={`mt-0.5 inline-flex shrink-0 items-center gap-1.5 text-[12.5px] font-medium ${stMeta.textClass}`}
                  >
                    <span
                      className={`h-[7px] w-[7px] rounded-full ${stMeta.dotClass}`}
                      aria-hidden="true"
                    />
                    {t(lang, stMeta.labelKey)}
                  </span>
                </div>

                {ticket.message && (
                  <p className="mt-1.5 text-[14px] leading-[1.4] text-[#1C1C1E] dark:text-white/90">
                    {ticket.message}
                  </p>
                )}

                {ticket.photoDataUrl && (
                  <img
                    src={ticket.photoDataUrl}
                    alt={`Leak ${ticket.id}`}
                    className="mt-2 h-24 w-36 rounded-[10px] object-cover"
                  />
                )}

                {ticket.officialReply && (
                  <p className="mt-2 text-[13px] leading-[1.35] font-medium text-[#007AFF] dark:text-[#0A84FF]">
                    {t(lang, 'ticket.replyLabel')}: {ticket.officialReply}
                  </p>
                )}

                <p className="mt-1.5 text-[12px] text-[#8E8E93] tabular-nums">
                  {formatTicketTime(ticket.updatedAt || ticket.createdAt)}
                  {ticket.syncState === 'pending' && ` · ${t(lang, 'sync.pending')}`}
                  {ticket.syncState === 'synced' && ` · ${t(lang, 'sync.synced')}`}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

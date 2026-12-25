import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  AlertTriangle,
  ArrowLeft,
  Crosshair,
  Database,
  Truck,
} from 'lucide-react';
import {
  ACCESS_TYPE_META,
  APP_CONFIG,
  FLEET_META,
  LEAK_SEVERITY_META,
  QR_TANK_LEVEL_META,
  STATUS_META,
  STATUS_ORDER,
  TANK_LEVEL_META,
  TICKET_STATUS_META,
} from '../data/appConfig.js';
import { t } from '../data/i18n.js';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function createPinIcon(pinColor, isFocused) {
  const size = isFocused ? 34 : 26;
  const strokeWidth = isFocused ? 3 : 2.25;
  const shadow = isFocused
    ? 'drop-shadow(0 3px 6px rgba(15,23,42,0.45))'
    : 'drop-shadow(0 2px 3px rgba(15,23,42,0.3))';

  return L.divIcon({
    className: 'custom-map-icon',
    iconSize: [size, size],
    iconAnchor: [size / 2, size - 2],
    popupAnchor: [0, -(size - 4)],
    html: `<svg width="${size}" height="${size}" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter:${shadow};display:block;">
      <path d="M14 2.5C8.75 2.5 4.5 6.75 4.5 12C4.5 18.65 14 25.5 14 25.5C14 25.5 23.5 18.65 23.5 12C23.5 6.75 19.25 2.5 14 2.5Z" fill="${escapeHtml(pinColor)}" stroke="#FFFFFF" stroke-width="${strokeWidth}"/>
      <circle cx="14" cy="11.75" r="4" fill="#FFFFFF"/>
    </svg>`,
  });
}

function createTruckIcon(color) {
  return L.divIcon({
    className: 'custom-map-icon',
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -16],
    html: `<div style="width:34px;height:34px;border-radius:10px;background:${escapeHtml(color)};border:2.5px solid #FFFFFF;box-shadow:0 3px 10px rgba(15,23,42,0.38);display:flex;align-items:center;justify-content:center;">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/>
        <path d="M15 18H9"/>
        <path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/>
        <circle cx="17" cy="18" r="2"/>
        <circle cx="7" cy="18" r="2"/>
      </svg>
    </div>`,
  });
}

function createTankIcon(color) {
  return L.divIcon({
    className: 'custom-map-icon',
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -15],
    html: `<div style="width:30px;height:30px;border-radius:999px;background:${escapeHtml(color)};border:2.5px solid #FFFFFF;box-shadow:0 3px 8px rgba(15,23,42,0.35);display:flex;align-items:center;justify-content:center;">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <ellipse cx="12" cy="5" rx="9" ry="3"/>
        <path d="M3 5v14a9 3 0 0 0 18 0V5"/>
        <path d="M3 12a9 3 0 0 0 18 0"/>
      </svg>
    </div>`,
  });
}

function createLeakIcon(color) {
  return L.divIcon({
    className: 'custom-map-icon',
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -15],
    html: `<div style="width:30px;height:30px;border-radius:8px;background:${escapeHtml(color)};border:2.5px solid #FFFFFF;box-shadow:0 3px 8px rgba(15,23,42,0.4);transform:rotate(45deg);display:flex;align-items:center;justify-content:center;">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" style="transform:rotate(-45deg);" aria-hidden="true">
        <path d="M12 9v4"/>
        <path d="M12 17h.01"/>
      </svg>
    </div>`,
  });
}

function buildBarangayPopup(item, lang) {
  const status = STATUS_META[item.status] || STATUS_META.scheduled;
  const fleet = FLEET_META[item.fleet] || FLEET_META.LGU;
  const tank = TANK_LEVEL_META[item.tankLevel] || TANK_LEVEL_META.half;
  const access = ACCESS_TYPE_META[item.accessType] || ACCESS_TYPE_META.roadside;
  const borderStyle = status.popupBadgeBorder
    ? `border:1px solid ${status.popupBadgeBorder};`
    : '';

  const capBlock =
    Number(item.rationCap) > 0
      ? `<div style="margin-top:4px;display:inline-block;padding:2px 6px;border-radius:6px;background:#FEF3C7;border:1px solid #F59E0B;color:#78350F;font-size:11px;font-weight:700;">${escapeHtml(t(lang, 'cap.short', { cap: item.rationCap }))}</div>`
      : '';

  const delayBlock = item.delayReason?.[lang]
    ? `<div style="margin-top:8px;padding:6px 8px;border-radius:8px;background:#FEF2F2;border:1px solid #FCA5A5;color:#7F1D1D;font-size:12px;font-weight:600;">${escapeHtml(item.delayReason[lang])}</div>`
    : '';

  const tankText =
    typeof item.tankPercent === 'number'
      ? `${item.tankPercent}% (${t(lang, tank.labelKey)})`
      : t(lang, tank.labelKey);

  return `<div style="min-width:210px;max-width:240px;">
    <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;margin-bottom:6px;">
      <div>
        <div style="font-size:14px;font-weight:700;color:#0F172A;">${escapeHtml(item.barangay)}</div>
        <div style="font-size:11px;font-weight:700;color:#475569;">${escapeHtml(item.purok)} · ${escapeHtml(t(lang, access.shortLabelKey))}</div>
      </div>
      <span style="flex-shrink:0;display:inline-block;padding:3px 8px;border-radius:999px;font-size:10px;font-weight:700;background:${status.popupBadgeBg};color:${status.popupBadgeText};${borderStyle}">${escapeHtml(t(lang, status.labelKey))}</span>
    </div>
    <div style="font-size:12px;color:#0F172A;margin-top:6px;">
      <div><strong>${escapeHtml(t(lang, 'card.fleet'))}:</strong> ${escapeHtml(t(lang, fleet.labelKey))}</div>
      <div style="margin-top:2px;"><strong>${escapeHtml(t(lang, 'card.eta'))}:</strong> ${escapeHtml(item.eta?.[lang])}</div>
      <div style="margin-top:2px;"><strong>${escapeHtml(t(lang, 'card.dropOff'))}:</strong> ${escapeHtml(item.dropOff)}</div>
      <div style="margin-top:2px;"><strong>${escapeHtml(t(lang, 'card.tankLevel'))}:</strong> ${escapeHtml(tankText)}</div>
      ${capBlock}
    </div>
    ${delayBlock}
    <button type="button" data-view-schedule="${escapeHtml(item.id)}" style="margin-top:10px;width:100%;min-height:36px;border-radius:8px;border:1px solid #0369A1;background:#F0F9FF;color:#0C4A6E;font-size:12px;font-weight:700;cursor:pointer;">
      ${escapeHtml(t(lang, 'map.viewDetails'))}
    </button>
  </div>`;
}

function buildTruckPopup(truck, target, lang) {
  const status = STATUS_META[truck.status] || STATUS_META.en_route;
  const fleet = FLEET_META[truck.fleet] || FLEET_META.LGU;
  const tank = TANK_LEVEL_META[truck.tankLevel] || TANK_LEVEL_META.half;

  return `<div style="min-width:200px;max-width:230px;">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
      <div style="font-size:14px;font-weight:700;color:#0F172A;">${escapeHtml(truck.unit)}</div>
      <span style="flex-shrink:0;display:inline-block;padding:3px 8px;border-radius:999px;font-size:10px;font-weight:700;background:${status.popupBadgeBg};color:${status.popupBadgeText};">${escapeHtml(t(lang, status.labelKey))}</span>
    </div>
    <div style="font-size:12px;color:#0F172A;">
      <div><strong>${escapeHtml(t(lang, 'card.fleet'))}:</strong> ${escapeHtml(t(lang, fleet.labelKey))}</div>
      ${target ? `<div style="margin-top:2px;"><strong>${escapeHtml(t(lang, 'map.serving'))}:</strong> ${escapeHtml(target.barangay)} ${escapeHtml(target.purok)}</div>` : ''}
      <div style="margin-top:2px;"><strong>${escapeHtml(t(lang, 'card.tankLevel'))}:</strong> ${escapeHtml(t(lang, tank.labelKey))}</div>
    </div>
  </div>`;
}

function buildTankPopup(tank, lang) {
  const meta = QR_TANK_LEVEL_META[tank.level] || QR_TANK_LEVEL_META.half;
  const bg = meta.pinColor;
  return `<div style="min-width:200px;max-width:240px;">
    <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;margin-bottom:6px;">
      <div>
        <div style="font-size:13px;font-weight:700;color:#0F172A;">${escapeHtml(tank.id)}</div>
        <div style="font-size:11px;font-weight:700;color:#475569;">${escapeHtml(tank.barangay)} · ${escapeHtml(tank.purok)}</div>
      </div>
      <span style="flex-shrink:0;display:inline-block;padding:3px 8px;border-radius:999px;font-size:10px;font-weight:700;background:${bg};color:#FFFFFF;">${escapeHtml(t(lang, meta.shortLabelKey))}</span>
    </div>
    <div style="font-size:12px;color:#0F172A;">
      <div>${escapeHtml(tank.label)}</div>
      <div style="margin-top:2px;color:#475569;font-size:11px;">${escapeHtml(tank.updatedBy)}</div>
    </div>
    <button type="button" data-update-tank="${escapeHtml(tank.id)}" style="margin-top:8px;width:100%;min-height:36px;border-radius:8px;border:1px solid #0F172A;background:#F8FAFC;color:#0F172A;font-size:12px;font-weight:700;cursor:pointer;">
      ${escapeHtml(t(lang, 'map.updateTankBtn'))}
    </button>
  </div>`;
}

function buildLeakPopup(leak, lang) {
  const sev = LEAK_SEVERITY_META[leak.severity] || LEAK_SEVERITY_META.burst_pipe;
  const st = TICKET_STATUS_META[leak.status] || TICKET_STATUS_META.open;
  return `<div style="min-width:200px;max-width:240px;">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:6px;">
      <div style="font-size:13px;font-weight:700;color:#0F172A;">${escapeHtml(leak.id)} · ${escapeHtml(t(lang, 'map.leakPin'))}</div>
      <span style="flex-shrink:0;display:inline-block;padding:2px 7px;border-radius:999px;font-size:10px;font-weight:700;background:${sev.pinColor};color:#FFFFFF;">${escapeHtml(t(lang, st.labelKey))}</span>
    </div>
    <div style="font-size:12px;color:#0F172A;">
      <div><strong>${escapeHtml(leak.barangay)}</strong></div>
      <div style="margin-top:2px;">${escapeHtml(leak.landmark || leak.purok)}</div>
      <div style="margin-top:2px;"><strong>${escapeHtml(t(lang, 'leak.severity'))}:</strong> ${escapeHtml(t(lang, sev.labelKey))}</div>
    </div>
  </div>`;
}

export default function MapView({
  lang,
  schedules,
  trucks,
  tanks = [],
  leaks = [],
  focusedBarangayId,
  onClearFocus,
  onBackToSchedule,
  onInspectBarangay,
  onInspectTank,
}) {
  const [showTrucks, setShowTrucks] = useState(true);
  const [showTanks, setShowTanks] = useState(true);
  const [showLeaks, setShowLeaks] = useState(true);

  const visibleLeaks = useMemo(
    () => leaks.filter((l) => l.status !== 'resolved' && Array.isArray(l.coords)),
    [leaks]
  );

  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);
  const barangayMarkersRef = useRef(new Map());
  const entityMarkersRef = useRef(new Map());
  const openPopupRef = useRef(null);
  const isRebuildingRef = useRef(false);

  // Initialize Leaflet map once; guard StrictMode double-mount cleanly.
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return undefined;

    const map = L.map(el, {
      center: APP_CONFIG.mapCenter,
      zoom: APP_CONFIG.mapDefaultZoom,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = layerGroup;

    const handlePopupOpen = (event) => {
      const marker = event.popup?._source;
      if (marker?._entityKey) {
        openPopupRef.current = marker._entityKey;
      }
      const popupEl = event.popup?.getElement();
      if (!popupEl) return;
      const schedBtn = popupEl.querySelector('[data-view-schedule]');
      if (schedBtn) {
        schedBtn.onclick = () => {
          const id = schedBtn.getAttribute('data-view-schedule');
          if (id && onInspectBarangay) onInspectBarangay(id);
        };
      }
      const tankBtn = popupEl.querySelector('[data-update-tank]');
      if (tankBtn) {
        tankBtn.onclick = () => {
          const id = tankBtn.getAttribute('data-update-tank');
          if (id && onInspectTank) onInspectTank(id);
        };
      }
    };

    const handlePopupClose = () => {
      if (!isRebuildingRef.current) {
        openPopupRef.current = null;
      }
    };

    map.on('popupopen', handlePopupOpen);
    map.on('popupclose', handlePopupClose);

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            map.invalidateSize({ animate: false });
          })
        : null;
    if (resizeObserver) resizeObserver.observe(el);

    const timer = window.setTimeout(() => {
      map.invalidateSize({ animate: false });
    }, 120);

    return () => {
      window.clearTimeout(timer);
      if (resizeObserver) resizeObserver.disconnect();
      map.off('popupopen', handlePopupOpen);
      map.off('popupclose', handlePopupClose);
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
      barangayMarkersRef.current.clear();
      entityMarkersRef.current.clear();
      openPopupRef.current = null;
    };
  }, [onInspectBarangay, onInspectTank]);

  // Render markers honoring filter chips (Trucks, Barangay Tanks, Pipe Leaks).
  useEffect(() => {
    const layerGroup = layerGroupRef.current;
    if (!layerGroup) return;

    const previouslyOpenKey = openPopupRef.current;
    isRebuildingRef.current = true;
    layerGroup.clearLayers();
    barangayMarkersRef.current.clear();
    entityMarkersRef.current.clear();

    const byId = new Map(schedules.map((s) => [s.id, s]));
    const popupOpts = {
      maxWidth: 256,
      autoPan: true,
      autoPanPaddingTopLeft: L.point(56, 20),
      autoPanPaddingBottomRight: L.point(16, 20),
    };

    if (showTrucks) {
      schedules.forEach((item) => {
        const status = STATUS_META[item.status] || STATUS_META.scheduled;
        const isFocused = item.id === focusedBarangayId;
        const label = `${item.barangay} (${item.purok}) — ${t(lang, status.labelKey)}`;
        const marker = L.marker(item.coords, {
          icon: createPinIcon(status.pinColor, isFocused),
          title: label,
          alt: label,
          zIndexOffset: isFocused ? 600 : 100,
        }).bindPopup(buildBarangayPopup(item, lang), popupOpts);
        marker._entityKey = `barangay:${item.id}`;
        marker.addTo(layerGroup);
        barangayMarkersRef.current.set(item.id, marker);
        entityMarkersRef.current.set(marker._entityKey, marker);
      });

      trucks.forEach((truck) => {
        const fleet = FLEET_META[truck.fleet] || FLEET_META.LGU;
        const target = byId.get(truck.targetId);
        const status = STATUS_META[truck.status] || STATUS_META.en_route;
        const label = `${truck.unit} — ${t(lang, status.labelKey)}${target ? ` (${target.barangay})` : ''}`;
        const marker = L.marker(truck.coords, {
          icon: createTruckIcon(fleet.truckColor),
          title: label,
          alt: label,
          zIndexOffset: 500,
        }).bindPopup(buildTruckPopup(truck, target, lang), popupOpts);
        marker._entityKey = `truck:${truck.id}`;
        marker.addTo(layerGroup);
        entityMarkersRef.current.set(marker._entityKey, marker);
      });
    }

    if (showTanks) {
      tanks.forEach((tank) => {
        const meta = QR_TANK_LEVEL_META[tank.level] || QR_TANK_LEVEL_META.half;
        const label = `${tank.barangay} ${tank.purok} Tank (${tank.id}) — ${t(lang, meta.shortLabelKey)}`;
        const marker = L.marker(tank.coords, {
          icon: createTankIcon(meta.pinColor),
          title: label,
          alt: label,
          zIndexOffset: 350,
        }).bindPopup(buildTankPopup(tank, lang), popupOpts);
        marker._entityKey = `tank:${tank.id}`;
        marker.addTo(layerGroup);
        entityMarkersRef.current.set(marker._entityKey, marker);
      });
    }

    if (showLeaks) {
      visibleLeaks.forEach((leak) => {
        const sev = LEAK_SEVERITY_META[leak.severity] || LEAK_SEVERITY_META.burst_pipe;
        const label = `${leak.id} ${t(lang, 'map.leakPin')} — ${leak.barangay} (${t(lang, sev.labelKey)})`;
        const marker = L.marker(leak.coords, {
          icon: createLeakIcon(sev.pinColor),
          title: label,
          alt: label,
          zIndexOffset: 550,
        }).bindPopup(buildLeakPopup(leak, lang), popupOpts);
        marker._entityKey = `leak:${leak.id}`;
        marker.addTo(layerGroup);
        entityMarkersRef.current.set(marker._entityKey, marker);
      });
    }

    if (previouslyOpenKey) {
      const targetMarker = entityMarkersRef.current.get(previouslyOpenKey);
      if (targetMarker) targetMarker.openPopup();
    }
    isRebuildingRef.current = false;
  }, [
    schedules,
    trucks,
    tanks,
    visibleLeaks,
    showTrucks,
    showTanks,
    showLeaks,
    lang,
    focusedBarangayId,
  ]);

  // Fly to focused barangay and open its localized popup once animation finishes.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusedBarangayId) return;

    const target = schedules.find((s) => s.id === focusedBarangayId);
    const marker = barangayMarkersRef.current.get(focusedBarangayId);
    if (!target || !marker) return;

    const handleMoveEnd = () => {
      marker.openPopup();
    };

    map.once('moveend', handleMoveEnd);
    map.flyTo(target.coords, APP_CONFIG.mapFocusedZoom, { duration: 0.45 });

    return () => {
      map.off('moveend', handleMoveEnd);
    };
  }, [focusedBarangayId, schedules]);

  const handleRecenter = () => {
    const map = mapRef.current;
    if (!map) return;
    map.closePopup();
    openPopupRef.current = null;
    if (onClearFocus) onClearFocus();
    map.flyTo(APP_CONFIG.mapCenter, APP_CONFIG.mapDefaultZoom, { duration: 0.45 });
  };

  return (
    <div className="catbalogan-map flex flex-1 flex-col">
      {/* Frosted Liquid Glass Controls + Filter Chips */}
      <div className="space-y-2 border-b border-black/[0.08] bg-[var(--ios-glass-chrome)] px-3 py-2 backdrop-blur-xl dark:border-white/[0.1]">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex shrink-0 items-center gap-1.5 text-[13px] font-semibold text-[#121826] tabular-nums dark:text-white">
            <Truck className="h-4 w-4 text-[#007AFF] dark:text-[#0A84FF]" strokeWidth={1.8} aria-hidden="true" />
            {t(lang, 'map.activeTrucks', { count: trucks.length })}
          </span>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={handleRecenter}
              className="lg-sub-pill ios-press inline-flex min-h-[34px] items-center gap-1 rounded-full px-3 text-[12.5px] font-semibold text-[#007AFF] dark:text-[#409CFF]"
            >
              <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
              {t(lang, 'map.centerBtn')}
            </button>

            <button
              type="button"
              onClick={onBackToSchedule}
              aria-label={t(lang, 'map.backToSchedule')}
              className="lg-sub-pill ios-press inline-flex h-[34px] w-[34px] items-center justify-center rounded-full text-[#121826] dark:text-white"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pb-0.5">
          <button
            type="button"
            aria-pressed={showTrucks}
            onClick={() => setShowTrucks((v) => !v)}
            className={`ios-press inline-flex min-h-[32px] shrink-0 items-center gap-1 rounded-full px-2.5 text-[11.5px] font-semibold whitespace-nowrap tabular-nums sm:px-3 sm:text-[12px] ${
              showTrucks
                ? 'bg-[#007AFF] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28)] dark:bg-[#0A84FF]'
                : 'lg-sub-pill text-[#121826] dark:text-white'
            }`}
          >
            <Truck className="h-3 w-3 shrink-0" aria-hidden="true" />
            {t(lang, 'map.filterTrucks')} ({schedules.length + trucks.length})
          </button>

          <button
            type="button"
            aria-pressed={showTanks}
            onClick={() => setShowTanks((v) => !v)}
            className={`ios-press inline-flex min-h-[32px] shrink-0 items-center gap-1 rounded-full px-2.5 text-[11.5px] font-semibold whitespace-nowrap tabular-nums sm:px-3 sm:text-[12px] ${
              showTanks
                ? 'bg-[#248A3D] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.24)] dark:bg-[#30D158] dark:text-black'
                : 'lg-sub-pill text-[#121826] dark:text-white'
            }`}
          >
            <Database className="h-3 w-3 shrink-0" aria-hidden="true" />
            {t(lang, 'map.filterTanks')} ({tanks.length})
          </button>

          <button
            type="button"
            aria-pressed={showLeaks}
            onClick={() => setShowLeaks((v) => !v)}
            className={`ios-press inline-flex min-h-[32px] shrink-0 items-center gap-1 rounded-full px-2.5 text-[11.5px] font-semibold whitespace-nowrap tabular-nums sm:px-3 sm:text-[12px] ${
              showLeaks
                ? 'bg-[#C93400] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.24)] dark:bg-[#FF9F0A] dark:text-black'
                : 'lg-sub-pill text-[#121826] dark:text-white'
            }`}
          >
            <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
            {t(lang, 'map.filterLeaks')} ({visibleLeaks.length})
          </button>
        </div>
      </div>

      {/* Leaflet Canvas */}
      <div className="relative min-h-[400px] flex-1">
        <div
          ref={containerRef}
          className="absolute inset-0 z-0 h-full w-full"
          aria-label="Catbalogan City water rationing map"
        />
      </div>

      {/* Frosted Liquid Glass Map Key (clears floating BottomNav capsule) */}
      <div className="border-t border-black/[0.08] bg-[var(--ios-glass-chrome)] px-3 pt-2 pb-[86px] backdrop-blur-xl dark:border-white/[0.1]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium text-[#6C6C70] dark:text-[#98989D]">
          {STATUS_ORDER.map((statusKey) => {
            const meta = STATUS_META[statusKey];
            return (
              <span key={statusKey} className="inline-flex items-center gap-1.5">
                <span
                  className="h-[8px] w-[8px] rounded-full ring-1 ring-white dark:ring-black/50"
                  style={{ backgroundColor: meta.pinColor }}
                  aria-hidden="true"
                />
                {t(lang, meta.labelKey)}
              </span>
            );
          })}
          <span className="inline-flex items-center gap-1">
            <span
              className="inline-flex h-[12px] w-[12px] items-center justify-center rounded-[3px] bg-[#007AFF] text-white"
              aria-hidden="true"
            >
              <Truck className="h-2 w-2" strokeWidth={2.6} />
            </span>
            {t(lang, 'map.truckPin')}
          </span>
          <span className="inline-flex items-center gap-1">
            <span
              className="inline-flex h-[12px] w-[12px] items-center justify-center rounded-full bg-[#248A3D] text-white"
              aria-hidden="true"
            >
              <Database className="h-2 w-2" strokeWidth={2.6} />
            </span>
            {t(lang, 'map.tankPin')}
          </span>
          <span className="inline-flex items-center gap-1">
            <span
              className="inline-flex h-[11px] w-[11px] rotate-45 items-center justify-center rounded-[2px] bg-[#D70015] text-white"
              aria-hidden="true"
            >
              <AlertTriangle className="h-2 w-2 -rotate-45" strokeWidth={2.8} />
            </span>
            {t(lang, 'map.leakPin')}
          </span>
        </div>
      </div>
    </div>
  );
}

export const APP_CONFIG = {
  name: 'Tubig Catbalogan',
  city: 'Catbalogan City, Samar',
  mapCenter: [11.7753, 124.8829],
  mapDefaultZoom: 13,
  mapFocusedZoom: 15,
  defaultLang: 'en',
};

export const STATUS_ORDER = [
  'distributing',
  'en_route',
  'loading',
  'scheduled',
  'delayed',
];

// Apple HIG outdoor-readable semantic tokens (2% color discipline)
export const STATUS_META = {
  distributing: {
    key: 'distributing',
    labelKey: 'status.distributing',
    dotColor: '#248A3D',
    textClass: 'text-[#248A3D] dark:text-[#30D158]',
    dotClass: 'bg-[#248A3D] dark:bg-[#30D158]',
    chipActiveClass: 'bg-[#248A3D] text-white dark:bg-[#30D158] dark:text-black',
    badgeClass: 'bg-[#248A3D] text-white dark:bg-[#30D158] dark:text-black',
    pinColor: '#248A3D',
    popupBadgeBg: '#248A3D',
    popupBadgeText: '#FFFFFF',
  },
  en_route: {
    key: 'en_route',
    labelKey: 'status.en_route',
    dotColor: '#007AFF',
    textClass: 'text-[#007AFF] dark:text-[#0A84FF]',
    dotClass: 'bg-[#007AFF] dark:bg-[#0A84FF]',
    chipActiveClass: 'bg-[#007AFF] text-white dark:bg-[#0A84FF] dark:text-white',
    badgeClass: 'bg-[#007AFF] text-white dark:bg-[#0A84FF] dark:text-white',
    pinColor: '#007AFF',
    popupBadgeBg: '#007AFF',
    popupBadgeText: '#FFFFFF',
  },
  loading: {
    key: 'loading',
    labelKey: 'status.loading',
    dotColor: '#0071A4',
    textClass: 'text-[#0071A4] dark:text-[#64D2FF]',
    dotClass: 'bg-[#0071A4] dark:bg-[#64D2FF]',
    chipActiveClass: 'bg-[#0071A4] text-white dark:bg-[#64D2FF] dark:text-black',
    badgeClass: 'bg-[#0071A4] text-white dark:bg-[#64D2FF] dark:text-black',
    pinColor: '#0071A4',
    popupBadgeBg: '#0071A4',
    popupBadgeText: '#FFFFFF',
  },
  scheduled: {
    key: 'scheduled',
    labelKey: 'status.scheduled',
    dotColor: '#B25000',
    textClass: 'text-[#B25000] dark:text-[#FF9F0A]',
    dotClass: 'bg-[#B25000] dark:bg-[#FF9F0A]',
    chipActiveClass: 'bg-[#B25000] text-white dark:bg-[#FF9F0A] dark:text-black',
    badgeClass: 'bg-[#B25000] text-white dark:bg-[#FF9F0A] dark:text-black',
    pinColor: '#C93400',
    popupBadgeBg: '#FEF3C7',
    popupBadgeText: '#78350F',
    popupBadgeBorder: '#D97706',
  },
  delayed: {
    key: 'delayed',
    labelKey: 'status.delayed',
    dotColor: '#D70015',
    textClass: 'text-[#D70015] dark:text-[#FF453A]',
    dotClass: 'bg-[#D70015] dark:bg-[#FF453A]',
    chipActiveClass: 'bg-[#D70015] text-white dark:bg-[#FF453A] dark:text-white',
    badgeClass: 'bg-[#D70015] text-white dark:bg-[#FF453A] dark:text-white',
    pinColor: '#D70015',
    popupBadgeBg: '#D70015',
    popupBadgeText: '#FFFFFF',
  },
  available: {
    key: 'available',
    labelKey: 'status.available',
    dotColor: '#8E8E93',
    textClass: 'text-[#6C6C70] dark:text-[#98989D]',
    dotClass: 'bg-[#8E8E93]',
    chipActiveClass: 'bg-[#1C1C1E] text-white dark:bg-white dark:text-black',
    badgeClass: 'bg-black/[0.08] text-[#1C1C1E] dark:bg-white/[0.14] dark:text-white',
    pinColor: '#8E8E93',
    popupBadgeBg: '#1C1C1E',
    popupBadgeText: '#FFFFFF',
  },
};

export const FLEET_META = {
  LGU: {
    key: 'LGU',
    labelKey: 'fleet.LGU',
    shortLabel: 'LGU',
    truckColor: '#007AFF',
  },
  BFP: {
    key: 'BFP',
    labelKey: 'fleet.BFP',
    shortLabel: 'BFP',
    truckColor: '#D70015',
  },
  FilChi: {
    key: 'FilChi',
    labelKey: 'fleet.FilChi',
    shortLabel: 'FilChi',
    truckColor: '#248A3D',
  },
};

export const TANK_LEVEL_META = {
  full: {
    key: 'full',
    labelKey: 'tank.full',
    segments: 3,
    barClass: 'bg-[#248A3D] dark:bg-[#30D158]',
    textClass: 'text-[#248A3D] dark:text-[#30D158]',
  },
  half: {
    key: 'half',
    labelKey: 'tank.half',
    segments: 2,
    barClass: 'bg-[#C93400] dark:bg-[#FF9F0A]',
    textClass: 'text-[#B25000] dark:text-[#FF9F0A]',
  },
  almost_empty: {
    key: 'almost_empty',
    labelKey: 'tank.almost_empty',
    segments: 1,
    barClass: 'bg-[#D70015] dark:bg-[#FF453A]',
    textClass: 'text-[#D70015] dark:text-[#FF453A]',
  },
  empty: {
    key: 'empty',
    labelKey: 'tank.empty',
    segments: 0,
    barClass: 'bg-[#D70015] dark:bg-[#FF453A]',
    textClass: 'text-[#D70015] dark:text-[#FF453A]',
  },
};

export const ACCESS_TYPE_META = {
  roadside: {
    key: 'roadside',
    labelKey: 'access.roadside',
    shortLabelKey: 'access.roadsideShort',
    descKey: 'access.roadsideDesc',
  },
  interior: {
    key: 'interior',
    labelKey: 'access.interior',
    shortLabelKey: 'access.interiorShort',
    descKey: 'access.interiorDesc',
  },
};

export const SEVERITY_OPTIONS = ['low_pressure', 'dry_24h', 'dry_3d'];
export const RATION_CAP_OPTIONS = [0, 5, 10];
export const TANK_PERCENT_OPTIONS = [100, 50, 25, 0];
export const QUICK_PUROK_CHIPS = [
  'Purok 1',
  'Purok 2',
  'Purok 3',
  'Purok 4',
  'Purok 5',
  'Purok 6',
];

export function tankPercentToLevel(percent) {
  const num = Number(percent);
  if (num <= 0) return 'empty';
  if (num < 40) return 'almost_empty';
  if (num < 75) return 'half';
  return 'full';
}

export const DMA_STATUS_ORDER = [
  'active_flow',
  'scheduled_window',
  'turbidity_pause',
];

export const DMA_STATUS_META = {
  active_flow: {
    key: 'active_flow',
    labelKey: 'dma.status.active_flow',
    dotClass: 'bg-[#248A3D] dark:bg-[#30D158]',
    textClass: 'text-[#248A3D] dark:text-[#30D158]',
    btnActiveClass: 'bg-[#248A3D] text-white dark:bg-[#30D158] dark:text-black',
  },
  scheduled_window: {
    key: 'scheduled_window',
    labelKey: 'dma.status.scheduled_window',
    dotClass: 'bg-[#B25000] dark:bg-[#FF9F0A]',
    textClass: 'text-[#B25000] dark:text-[#FF9F0A]',
    btnActiveClass: 'bg-[#B25000] text-white dark:bg-[#FF9F0A] dark:text-black',
  },
  turbidity_pause: {
    key: 'turbidity_pause',
    labelKey: 'dma.status.turbidity_pause',
    dotClass: 'bg-[#D70015] dark:bg-[#FF453A]',
    textClass: 'text-[#D70015] dark:text-[#FF453A]',
    btnActiveClass: 'bg-[#D70015] text-white dark:bg-[#FF453A] dark:text-white',
  },
};

export const TICKET_STATUS_ORDER = ['open', 'in_review', 'resolved'];

export const TICKET_STATUS_META = {
  open: {
    key: 'open',
    labelKey: 'ticket.status.open',
    dotClass: 'bg-[#B25000] dark:bg-[#FF9F0A]',
    textClass: 'text-[#B25000] dark:text-[#FF9F0A]',
    btnActiveClass: 'bg-[#B25000] text-white dark:bg-[#FF9F0A] dark:text-black',
  },
  in_review: {
    key: 'in_review',
    labelKey: 'ticket.status.in_review',
    dotClass: 'bg-[#007AFF] dark:bg-[#0A84FF]',
    textClass: 'text-[#007AFF] dark:text-[#0A84FF]',
    btnActiveClass: 'bg-[#007AFF] text-white dark:bg-[#0A84FF] dark:text-white',
  },
  resolved: {
    key: 'resolved',
    labelKey: 'ticket.status.resolved',
    dotClass: 'bg-[#248A3D] dark:bg-[#30D158]',
    textClass: 'text-[#248A3D] dark:text-[#30D158]',
    btnActiveClass: 'bg-[#248A3D] text-white dark:bg-[#30D158] dark:text-black',
  },
};

export const COMPLAINT_CATEGORIES = [
  'missed_delivery',
  'unfair_rationing',
  'water_quality',
  'general_inquiry',
];

export const LEAK_SEVERITIES = [
  'minor_drip',
  'burst_pipe',
  'illegal_booster',
];

export const LEAK_SEVERITY_META = {
  minor_drip: {
    key: 'minor_drip',
    labelKey: 'leak.sev.minor_drip',
    activeClass: 'bg-[#B25000] text-white dark:bg-[#FF9F0A] dark:text-black',
    pinColor: '#C93400',
  },
  burst_pipe: {
    key: 'burst_pipe',
    labelKey: 'leak.sev.burst_pipe',
    activeClass: 'bg-[#D70015] text-white dark:bg-[#FF453A] dark:text-white',
    pinColor: '#D70015',
  },
  illegal_booster: {
    key: 'illegal_booster',
    labelKey: 'leak.sev.illegal_booster',
    activeClass: 'bg-[#C93400] text-white dark:bg-[#FF9F0A] dark:text-black',
    pinColor: '#C93400',
  },
};

export const QR_TANK_LEVEL_META = {
  full: {
    key: 'full',
    labelKey: 'qr.level.full',
    shortLabelKey: 'tank.full',
    dotClass: 'bg-[#248A3D] dark:bg-[#30D158]',
    textClass: 'text-[#248A3D] dark:text-[#30D158]',
    btnClass: 'bg-[#248A3D] text-white dark:bg-[#30D158] dark:text-black',
    pinColor: '#248A3D',
    percent: 100,
  },
  half: {
    key: 'half',
    labelKey: 'qr.level.half',
    shortLabelKey: 'tank.half',
    dotClass: 'bg-[#B25000] dark:bg-[#FF9F0A]',
    textClass: 'text-[#B25000] dark:text-[#FF9F0A]',
    btnClass: 'bg-[#B25000] text-white dark:bg-[#FF9F0A] dark:text-black',
    pinColor: '#C93400',
    percent: 50,
  },
  empty: {
    key: 'empty',
    labelKey: 'qr.level.empty',
    shortLabelKey: 'qr.emptyShort',
    dotClass: 'bg-[#D70015] dark:bg-[#FF453A]',
    textClass: 'text-[#D70015] dark:text-[#FF453A]',
    btnClass: 'bg-[#D70015] text-white dark:bg-[#FF453A] dark:text-white',
    pinColor: '#D70015',
    percent: 0,
  },
};

export const WATER_QUALITY_ORDER = ['potable', 'boil_first', 'washing_only'];

export const WATER_QUALITY_META = {
  potable: {
    key: 'potable',
    labelKey: 'quality.potable',
    shortLabelKey: 'quality.potableShort',
    dotClass: 'bg-[#248A3D] dark:bg-[#30D158]',
    textClass: 'text-[#248A3D] dark:text-[#30D158]',
  },
  boil_first: {
    key: 'boil_first',
    labelKey: 'quality.boil_first',
    shortLabelKey: 'quality.boil_firstShort',
    dotClass: 'bg-[#B25000] dark:bg-[#FF9F0A]',
    textClass: 'text-[#B25000] dark:text-[#FF9F0A]',
  },
  washing_only: {
    key: 'washing_only',
    labelKey: 'quality.washing_only',
    shortLabelKey: 'quality.washing_onlyShort',
    dotClass: 'bg-[#D70015] dark:bg-[#FF453A]',
    textClass: 'text-[#D70015] dark:text-[#FF453A]',
  },
};

export const NAV_TABS = [
  { id: 'schedule', labelKey: 'nav.schedule' },
  { id: 'map', labelKey: 'nav.map' },
  { id: 'fairness', labelKey: 'nav.fairness' },
  { id: 'report', labelKey: 'nav.report' },
];

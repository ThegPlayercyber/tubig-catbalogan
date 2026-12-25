// 1-Tap Bilingual (Waray-Waray + English) Facebook / Messenger / Viber Advisory Formatter

const STATUS_HEADER = {
  distributing: { war: 'NAGPAPANGHATAG YANA', en: 'DISTRIBUTING NOW' },
  en_route: { war: 'TIPAKADTO NA', en: 'EN ROUTE' },
  loading: { war: 'NAGKAKARGA PA', en: 'LOADING / REFILLING' },
  delayed: { war: 'NA-DELAY / GINBALHIN', en: 'DELAYED / RESCHEDULED' },
  scheduled: { war: 'NAKA-SCHEDULE', en: 'SCHEDULED' },
  available: { war: 'BAKANTE', en: 'AVAILABLE' },
};

const QUALITY_TEXT = {
  potable: {
    war: 'Pwede imnon (Potable)',
    en: 'Safe to drink (Potable)',
  },
  boil_first: {
    war: 'Pakulua anay antes imnon',
    en: 'Boil before drinking',
  },
  washing_only: {
    war: 'Para laba/limpyo la (Diri imnon)',
    en: 'For washing/cleaning only (Not potable)',
  },
};

export function getRemainingContainers(tankPercent = 100, capacityLiters = 5000) {
  const safePct = Math.max(0, Math.min(100, Number(tankPercent) || 0));
  const safeCap = Math.max(0, Number(capacityLiters) || 5000);
  const remainingLiters = (safeCap * safePct) / 100;
  return Math.max(0, Math.round(remainingLiters / 20));
}

export function buildBilingualAdvisory({ truck, schedule }) {
  const status = truck?.status || schedule?.status || 'scheduled';
  const hdr = STATUS_HEADER[status] || STATUS_HEADER.scheduled;
  const barangay = truck?.barangay || schedule?.barangay || 'Catbalogan City';
  const purok = truck?.purok || schedule?.purok || '';
  const dropOff = truck?.dropOff || schedule?.dropOff || '';
  const unit = truck?.unit || 'LGU Water Tanker';
  const capacity = truck?.capacityLiters || 5000;
  const pct =
    typeof truck?.tankPercent === 'number'
      ? truck.tankPercent
      : typeof schedule?.tankPercent === 'number'
        ? schedule.tankPercent
        : 100;
  const containersLeft = getRemainingContainers(pct, capacity);
  const rationCap = Number(truck?.rationCap ?? schedule?.rationCap ?? 0);
  const qualityKey = truck?.waterQuality || schedule?.waterQuality || 'potable';
  const qText = QUALITY_TEXT[qualityKey] || QUALITY_TEXT.potable;
  const etaEn = schedule?.eta?.en || 'TBA';
  const etaWar = schedule?.eta?.war || etaEn;
  const delayEn = schedule?.delayReason?.en || '';
  const delayWar = schedule?.delayReason?.war || delayEn;

  const capLineWar =
    rationCap > 0
      ? `Limitasyon: ${rationCap} ka galon kada balay`
      : 'Limitasyon: Waray limit (open)';
  const capLineEn =
    rationCap > 0
      ? `Ration cap: ${rationCap} containers / household`
      : 'Ration cap: No cap';

  const lines = [
    `[TUBIG CATBALOGAN ADVISORY — ${hdr.war} / ${hdr.en}]`,
    '',
    `WAR: ${barangay}${purok ? ` (${purok})` : ''}`,
    `Hunongan: ${dropOff}`,
    `Iskedyul/Pag-abot: ${etaWar}`,
    ...(delayWar ? [`Rason: ${delayWar}`] : []),
    `Trak: ${unit} · Tangke: ${pct}% (~${containersLeft} galon an nahibilin)`,
    capLineWar,
    `Kalidad han Tubig: ${qText.war}`,
    '',
    `EN: ${barangay}${purok ? ` (${purok})` : ''}`,
    `Drop-off: ${dropOff}`,
    `Schedule/ETA: ${etaEn}`,
    ...(delayEn ? [`Reason: ${delayEn}`] : []),
    `Unit: ${unit} · Tank: ${pct}% (~${containersLeft} containers left)`,
    capLineEn,
    `Water Safety: ${qText.en}`,
  ];

  return lines.join('\n');
}

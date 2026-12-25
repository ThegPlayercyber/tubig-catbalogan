// Pure metrics & RFC-4180 CSV export helpers for Dispatcher → Impact
// (CDRRMO Rationing SitRep & TCC Non-Revenue Water Leak Impact)

export const LEAK_LOSS_L_PER_DAY = {
  minor_drip: 1500,
  illegal_booster: 4000,
  burst_pipe: 18000,
};

export function getLeakLossPerDay(severity) {
  return LEAK_LOSS_L_PER_DAY[severity] ?? LEAK_LOSS_L_PER_DAY.minor_drip;
}

export function computeRationingSitRep(deliveryHistory = []) {
  const list = Array.isArray(deliveryHistory) ? deliveryHistory : [];
  let totalLiters = 0;
  let totalContainers = 0;
  let verifiedDrops = 0;
  let totalConfirmedYes = 0;
  let totalDisputedNo = 0;

  const agencyMap = {
    LGU: { key: 'LGU', drops: 0, liters: 0, containers: 0 },
    BFP: { key: 'BFP', drops: 0, liters: 0, containers: 0 },
    FilChi: { key: 'FilChi', drops: 0, liters: 0, containers: 0 },
  };
  const brgyMap = new Map();

  for (const item of list) {
    const liters = Math.max(0, Number(item?.liters) || 0);
    const containers = Math.max(0, Number(item?.containers) || Math.round(liters / 20));
    const yes = Math.max(0, Number(item?.arrivedYes) || 0);
    const no = Math.max(0, Number(item?.arrivedNo) || 0);
    const fleetKey = agencyMap[item?.fleet] ? item.fleet : 'LGU';
    const barangay = String(item?.barangay || 'Unknown').trim();

    totalLiters += liters;
    totalContainers += containers;
    if (item?.tanodVerified) verifiedDrops += 1;
    totalConfirmedYes += yes;
    totalDisputedNo += no;

    agencyMap[fleetKey].drops += 1;
    agencyMap[fleetKey].liters += liters;
    agencyMap[fleetKey].containers += containers;

    const curBrgy = brgyMap.get(barangay) || {
      barangay,
      drops: 0,
      liters: 0,
      containers: 0,
    };
    curBrgy.drops += 1;
    curBrgy.liters += liters;
    curBrgy.containers += containers;
    brgyMap.set(barangay, curBrgy);
  }

  const topBarangays = Array.from(brgyMap.values())
    .sort((a, b) => b.liters - a.liters || b.drops - a.drops)
    .slice(0, 5);

  return {
    totalDrops: list.length,
    totalLiters,
    totalContainers,
    verifiedDrops,
    totalConfirmedYes,
    totalDisputedNo,
    agencies: [agencyMap.LGU, agencyMap.BFP, agencyMap.FilChi],
    topBarangays,
  };
}

export function computeNrwLeakImpact(tickets = []) {
  const leaks = (Array.isArray(tickets) ? tickets : []).filter(
    (tk) => tk?.type === 'leak'
  );

  let openCount = 0;
  let inReviewCount = 0;
  let resolvedCount = 0;
  let activeLossLPerDay = 0;
  let savedLPerDay = 0;

  const hotspotMap = new Map();

  for (const leak of leaks) {
    const loss = getLeakLossPerDay(leak.severity);
    const barangay = String(leak.barangay || 'Unknown').trim();

    if (leak.status === 'resolved') {
      resolvedCount += 1;
      savedLPerDay += loss;
    } else {
      if (leak.status === 'in_review') inReviewCount += 1;
      else openCount += 1;
      activeLossLPerDay += loss;
    }

    const cur = hotspotMap.get(barangay) || {
      barangay,
      totalCount: 0,
      activeCount: 0,
      activeLossLPerDay: 0,
      totalLossLPerDay: 0,
    };
    cur.totalCount += 1;
    cur.totalLossLPerDay += loss;
    if (leak.status !== 'resolved') {
      cur.activeCount += 1;
      cur.activeLossLPerDay += loss;
    }
    hotspotMap.set(barangay, cur);
  }

  const hotspots = Array.from(hotspotMap.values())
    .sort(
      (a, b) =>
        b.activeLossLPerDay - a.activeLossLPerDay ||
        b.totalLossLPerDay - a.totalLossLPerDay ||
        b.totalCount - a.totalCount
    )
    .slice(0, 5);

  return {
    totalLeaks: leaks.length,
    openCount,
    inReviewCount,
    resolvedCount,
    activeCount: openCount + inReviewCount,
    activeLossLPerDay,
    savedLPerDay,
    hotspots,
  };
}

function escapeCsvCell(value) {
  let str = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildSitRepCsvFilename(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `tubig-catbalogan-sitrep-${y}-${m}-${d}.csv`;
}

export function buildSitRepCsv(deliveryHistory = [], tickets = []) {
  const sitRep = computeRationingSitRep(deliveryHistory);
  const nrw = computeNrwLeakImpact(tickets);

  const rows = [
    ['Section', 'Field1', 'Field2', 'Field3', 'Field4', 'Field5', 'Field6', 'Field7'],
    [
      'SUMMARY_RATIONING',
      'Total Drops',
      sitRep.totalDrops,
      'Total Liters',
      sitRep.totalLiters,
      'Total Containers (20L)',
      sitRep.totalContainers,
      `Verified Drops: ${sitRep.verifiedDrops}`,
    ],
    [
      'SUMMARY_NRW',
      'Open Leaks',
      nrw.openCount,
      'In Review Leaks',
      nrw.inReviewCount,
      'Resolved Leaks',
      nrw.resolvedCount,
      `Active Loss L/day: ${nrw.activeLossLPerDay} | Saved L/day: ${nrw.savedLPerDay}`,
    ],
    ['', '', '', '', '', '', '', ''],
    [
      'DELIVERY_ID',
      'Completed At',
      'Barangay',
      'Purok',
      'Fleet',
      'Unit',
      'Liters',
      'Containers | Verified | Yes/No',
    ],
  ];

  for (const item of Array.isArray(deliveryHistory) ? deliveryHistory : []) {
    rows.push([
      item.id || '',
      item.completedAt || '',
      item.barangay || '',
      item.purok || '',
      item.fleet || '',
      item.truckUnit || '',
      Number(item.liters) || 0,
      `${Number(item.containers) || 0} | ${item.tanodVerified ? 'Verified' : 'Unverified'} | ${Number(item.arrivedYes) || 0}/${Number(item.arrivedNo) || 0}`,
    ]);
  }

  return rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
}

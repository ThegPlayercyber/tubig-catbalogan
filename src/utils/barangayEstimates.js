import { t } from '../data/i18n.js';

function getDisplayDmaWindow(zone, lang) {
  const raw = zone.window?.[lang] || '';
  if (
    zone.status === 'active_flow' &&
    /^(paused|low pressure|naka-pausa|gin-untat)/i.test(raw)
  ) {
    return lang === 'war'
      ? 'May Tubig Yana — Normal nga linya han TCC'
      : 'Flowing Now — Active TCC line window';
  }
  return raw;
}

function getDisplayDmaNote(zone, lang) {
  const raw = zone.sourceNote?.[lang] || '';
  if (
    zone.status === 'active_flow' &&
    /(turbidity pause|pump repair|heavy rain turbidity|lubog|uba nga bomba|malubog)/i.test(
      raw
    )
  ) {
    return lang === 'war'
      ? 'Normal nga presyon han TCC'
      : 'Normal TCC line pressure';
  }
  return raw;
}

export function getDeliveryTimingEstimate(schedule, assignedTruck, lang) {
  const status = schedule?.status || 'scheduled';
  const liters = assignedTruck?.capacityLiters || 5000;
  const containers = Math.round(liters / 20);
  const formattedLiters = liters.toLocaleString();
  const formattedContainers = containers.toLocaleString();

  if (status === 'en_route') {
    return {
      headline: t(lang, 'est.enRouteHeadline'),
      scheduleLine: schedule.eta?.[lang] || '',
      durationLine: t(lang, 'est.dropDuration', {
        liters: formattedLiters,
        containers: formattedContainers,
      }),
    };
  }

  if (status === 'distributing') {
    const pct =
      typeof schedule.tankPercent === 'number'
        ? schedule.tankPercent
        : schedule.tankLevel === 'full'
          ? 100
          : schedule.tankLevel === 'half'
            ? 50
            : 25;
    const headlineKey =
      pct >= 75
        ? 'est.distHighHeadline'
        : pct >= 40
          ? 'est.distMidHeadline'
          : 'est.distLowHeadline';

    return {
      headline: t(lang, headlineKey),
      scheduleLine: schedule.eta?.[lang] || '',
      durationLine: t(lang, 'est.servingOnSite', {
        liters: formattedLiters,
        containers: formattedContainers,
      }),
    };
  }

  if (status === 'loading') {
    return {
      headline: t(lang, 'est.loadingHeadline'),
      scheduleLine: schedule.eta?.[lang] || '',
      durationLine: t(lang, 'est.dropDuration', {
        liters: formattedLiters,
        containers: formattedContainers,
      }),
    };
  }

  if (status === 'delayed') {
    const cleanEta = (schedule.eta?.[lang] || '').replace(
      /^(Rescheduled|Ginbalhin):\s*/i,
      ''
    );
    return {
      headline: cleanEta || t(lang, 'status.delayed'),
      scheduleLine: t(lang, 'status.delayed'),
      durationLine: t(lang, 'est.delayedDuration'),
    };
  }

  return {
    headline: schedule.eta?.[lang] || t(lang, 'status.scheduled'),
    scheduleLine: t(lang, 'status.scheduled'),
    durationLine: t(lang, 'est.scheduledDuration'),
  };
}

export function getBarangaySnapshot(
  schedule,
  {
    fleet = [],
    dmaZones = [],
    tanks = [],
    rankedRequests = [],
    deliveryHistory = [],
    tickets = [],
  } = {}
) {
  if (!schedule) {
    return {
      assignedTruck: null,
      dmaZone: null,
      communalTank: null,
      queueRank: null,
      queueEntry: null,
      lastDelivery: null,
      openTicketsCount: 0,
    };
  }

  const lowerBrgy = (schedule.barangay || '').toLowerCase();
  const bareBrgy = lowerBrgy.replace(/^brgy\.?\s*/i, '').trim();
  const lowerPurok = (schedule.purok || '').toLowerCase().trim();

  const assignedTruck =
    (schedule.assignedTruckId
      ? fleet.find((f) => f.id === schedule.assignedTruckId)
      : null) || null;

  const matchedDma =
    dmaZones.find((zone) => {
      const covered = (zone.coveredBarangays || []).some(
        (b) => b.toLowerCase() === lowerBrgy
      );
      const nameMatch =
        bareBrgy.length >= 3 &&
        (zone.zoneName || '').toLowerCase().includes(bareBrgy);
      return covered || nameMatch;
    }) || null;

  const dmaZone = matchedDma
    ? {
        ...matchedDma,
        getDisplayWindow: (lang) => getDisplayDmaWindow(matchedDma, lang),
        getDisplayNote: (lang) => getDisplayDmaNote(matchedDma, lang),
      }
    : null;

  const communalTank =
    tanks.find((tk) => (tk.barangay || '').toLowerCase() === lowerBrgy) || null;

  let queueIndex = rankedRequests.findIndex(
    (req) =>
      (req.barangay || '').toLowerCase() === lowerBrgy &&
      (req.purok || '').toLowerCase().trim() === lowerPurok
  );
  if (queueIndex === -1) {
    queueIndex = rankedRequests.findIndex(
      (req) => (req.barangay || '').toLowerCase() === lowerBrgy
    );
  }
  const queueEntry = queueIndex >= 0 ? rankedRequests[queueIndex] : null;
  const queueRank = queueIndex >= 0 ? queueIndex + 1 : null;

  const lastDelivery =
    deliveryHistory.find(
      (d) => (d.barangay || '').toLowerCase() === lowerBrgy
    ) || null;

  const openTicketsCount = tickets.filter(
    (tk) =>
      (tk.barangay || '').toLowerCase() === lowerBrgy &&
      tk.status !== 'resolved'
  ).length;

  return {
    assignedTruck,
    dmaZone,
    communalTank,
    queueRank,
    queueEntry,
    lastDelivery,
    openTicketsCount,
  };
}

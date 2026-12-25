// Deterministic Fairness Priority Engine (0–100)
// Designed so every barangay, resident, and LGU dispatcher can verify *why* a purok is next.

const SEVERITY_POINTS = {
  low_pressure: 10,
  dry_24h: 25,
  dry_3d: 45,
};

export function getHoursDry(request, now = Date.now()) {
  if (!request?.lastDeliveredAt) {
    if (request?.severity === 'dry_3d') return 72;
    if (request?.severity === 'dry_24h') return 24;
    if (request?.severity === 'low_pressure') return 8;
    return 0;
  }
  const diffMs = Math.max(0, now - Number(request.lastDeliveredAt));
  return Math.floor(diffMs / 3600000);
}

/**
 * Calculates a transparent 0–100 priority score and localized-ready reason descriptors.
 *
 * Weights (capped at 100):
 * - Hours Dry / Reported Severity: up to 45 pts
 * - Non-Piped Coverage (outside TCC 24-brgy network): 15 pts
 * - Interior / Kasulok-sulukan Priority: 10 pts
 * - Barangay Official PIN Verification: 20 pts
 * - Empty Communal Tank (QR Verified): 25 pts (honest signal; never fabricates 72h Dry or 5 Pings)
 * - Resident Ping Volume (+2/ping, capped): up to 10 pts
 */
export function calculateFairnessScore(request, now = Date.now()) {
  const isPureQrEmpty =
    Boolean(request?.emptyTankQr) &&
    !request?.lastDeliveredAt &&
    !SEVERITY_POINTS[request?.severity];

  const hoursDry = getHoursDry(request, now);
  const hoursPts = request?.lastDeliveredAt
    ? Math.min(45, Math.round((hoursDry / 72) * 45))
    : 0;
  const severityPts = SEVERITY_POINTS[request?.severity] ?? 0;
  const dryScore = isPureQrEmpty ? 0 : Math.min(45, Math.max(hoursPts, severityPts));

  const nonPipedScore = request?.isPiped === false ? 15 : 0;
  const interiorScore = request?.accessType === 'interior' ? 10 : 0;
  const verifiedScore = request?.verified ? 20 : 0;
  const emptyTankQrScore = request?.emptyTankQr === true ? 25 : 0;
  const pingCount = Number(request?.pingCount) || 0;
  const pingScore = Math.min(10, pingCount * 2);

  const score = Math.min(
    100,
    dryScore +
      nonPipedScore +
      interiorScore +
      verifiedScore +
      emptyTankQrScore +
      pingScore
  );

  const reasons = [];

  if (emptyTankQrScore > 0) {
    reasons.push({
      id: 'empty_tank_qr',
      key: 'fair.reasonEmptyTankQr',
      vars: {},
      tone: 'critical',
    });
  }

  if (!isPureQrEmpty && (request?.lastDeliveredAt || severityPts > 0)) {
    if (hoursDry >= 24 || (request?.severity && request.severity !== 'low_pressure' && severityPts > 0)) {
      const displayHours =
        request.severity === 'dry_3d' && hoursDry < 72
          ? 72
          : request.severity === 'dry_24h' && hoursDry < 24
            ? 24
            : hoursDry;
      reasons.push({
        id: 'dry',
        key: 'fair.reasonHoursDry',
        vars: { hours: displayHours },
        tone: displayHours >= 72 ? 'critical' : 'warn',
      });
    } else if (request?.severity === 'low_pressure' || request?.lastDeliveredAt) {
      reasons.push({
        id: 'dry',
        key: 'fair.reasonLowPressure',
        vars: {},
        tone: 'neutral',
      });
    }
  }

  if (nonPipedScore > 0) {
    reasons.push({
      id: 'non_piped',
      key: 'fair.reasonNonPiped',
      vars: {},
      tone: 'info',
    });
  }

  if (interiorScore > 0) {
    reasons.push({
      id: 'interior',
      key: 'fair.reasonInterior',
      vars: {},
      tone: 'indigo',
    });
  }

  if (verifiedScore > 0) {
    reasons.push({
      id: 'verified',
      key: 'fair.reasonVerified',
      vars: {},
      tone: 'success',
    });
  }

  if (pingCount >= 5) {
    reasons.push({
      id: 'pings',
      key: 'fair.reasonPings',
      vars: { count: pingCount },
      tone: 'critical',
    });
  } else if (pingCount === 1) {
    reasons.push({
      id: 'pings',
      key: 'fair.reasonPingSingle',
      vars: {},
      tone: 'neutral',
    });
  } else if (pingCount > 1) {
    reasons.push({
      id: 'pings',
      key: 'fair.reasonPings',
      vars: { count: pingCount },
      tone: 'neutral',
    });
  }

  return {
    score,
    hoursDry,
    breakdown: {
      dryScore,
      nonPipedScore,
      interiorScore,
      verifiedScore,
      emptyTankQrScore,
      pingScore,
    },
    reasons,
  };
}

export function sortRequestsByFairness(requests, now = Date.now()) {
  return requests
    .map((req) => ({
      ...req,
      fairness: calculateFairnessScore(req, now),
    }))
    .sort((a, b) => {
      if (b.fairness.score !== a.fairness.score) {
        return b.fairness.score - a.fairness.score;
      }
      if (Boolean(b.verified) !== Boolean(a.verified)) {
        return b.verified ? 1 : -1;
      }
      return (b.pingCount || 0) - (a.pingCount || 0);
    });
}

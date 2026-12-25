import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  createContext,
} from 'react';
import { tankPercentToLevel } from '../data/appConfig.js';
import {
  BARANGAY_CATALOG,
  BARANGAY_PINS,
  DEMO_MODE_KEY,
  HOME_BRGY_KEY,
  LAST_BRGY_KEY,
  PING_COOLDOWN_MS,
  STORAGE_KEY,
  UNIVERSAL_BARANGAY_PIN,
  createInitialDeliveryHistory,
  createInitialDmaZones,
  createInitialFleet,
  createInitialRequests,
  createInitialSchedules,
  createInitialTanks,
  createInitialTickets,
  getActiveAlerts,
} from '../data/catbaloganData.js';
import { sortRequestsByFairness } from '../utils/fairnessScore.js';
import { parseIncomingSms } from '../utils/smsProtocol.js';
import {
  broadcastStoreUpdate,
  clearAuxStorageKeys,
  clearStoreState,
  fetchRemoteSupabaseState,
  getStorageBackend,
  isSupabaseConfigured,
  loadStoreState,
  pushRemoteSupabaseState,
  saveStoreState,
  subscribeStoreSync,
  subscribeSupabaseRealtime,
} from '../services/storageAdapter.js';

const WaterStoreContext = createContext(null);

function normalizeKey(barangay, purok) {
  return `${String(barangay || '').trim().toLowerCase()}::${String(purok || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')}`;
}

function makeSlugId(prefix, barangay, purok) {
  const clean = `${barangay}-${purok}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${prefix}-${clean || Date.now()}`;
}

function createFreshState() {
  return {
    schedules: createInitialSchedules(),
    fleet: createInitialFleet(),
    requests: createInitialRequests(),
    deliveryHistory: createInitialDeliveryHistory(),
    devicePings: {},
    dmaZones: createInitialDmaZones(),
    tanks: createInitialTanks(),
    tickets: createInitialTickets(),
    deliveryVotes: {},
    lastSyncedAt: new Date().toISOString(),
  };
}

function nextTicketNumber(tickets) {
  let maxNum = 1042;
  (tickets || []).forEach((item) => {
    const match = String(item.id || '').match(/(\d+)$/);
    if (match) {
      maxNum = Math.max(maxNum, Number(match[1]));
    }
  });
  return maxNum + 1;
}

function loadInitialState() {
  const parsed = loadStoreState(STORAGE_KEY);
  if (
    !parsed ||
    !Array.isArray(parsed.schedules) ||
    !Array.isArray(parsed.fleet) ||
    !Array.isArray(parsed.requests) ||
    !Array.isArray(parsed.deliveryHistory)
  ) {
    return createFreshState();
  }
  return {
    schedules: parsed.schedules,
    fleet: parsed.fleet,
    requests: parsed.requests,
    deliveryHistory: parsed.deliveryHistory,
    devicePings:
      parsed.devicePings && typeof parsed.devicePings === 'object'
        ? parsed.devicePings
        : {},
    dmaZones: Array.isArray(parsed.dmaZones)
      ? parsed.dmaZones
      : createInitialDmaZones(),
    tanks: Array.isArray(parsed.tanks) ? parsed.tanks : createInitialTanks(),
    tickets: Array.isArray(parsed.tickets)
      ? parsed.tickets
      : createInitialTickets(),
    deliveryVotes:
      parsed.deliveryVotes && typeof parsed.deliveryVotes === 'object'
        ? parsed.deliveryVotes
        : {},
    lastSyncedAt: parsed.lastSyncedAt || new Date().toISOString(),
  };
}

function loadInitialDemoMode() {
  if (typeof window === 'undefined') return false;
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('demo') === '1') {
      window.localStorage.setItem(DEMO_MODE_KEY, '1');
      return true;
    }
    return window.localStorage.getItem(DEMO_MODE_KEY) === '1';
  } catch {
    return false;
  }
}

export function WaterStoreProvider({ children }) {
  const [state, setState] = useState(loadInitialState);
  const [demoMode, setDemoModeState] = useState(loadInitialDemoMode);
  const [realtimeStatus, setRealtimeStatus] = useState(() =>
    isSupabaseConfigured() ? 'connecting' : 'local'
  );
  const syncBackend = getStorageBackend();
  const skipNextBroadcastRef = useRef(false);
  const skipNextRemotePushRef = useRef(false);
  const initialStateRef = useRef(state);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine
  );

  const setDemoMode = useCallback((nextVal) => {
    setDemoModeState((prev) => {
      const resolved = typeof nextVal === 'function' ? nextVal(prev) : Boolean(nextVal);
      try {
        window.localStorage.setItem(DEMO_MODE_KEY, resolved ? '1' : '0');
      } catch {
        // Ignore storage errors.
      }
      return resolved;
    });
  }, []);

  // Persist to localStorage + live-broadcast to other tabs + Supabase Realtime push
  useEffect(() => {
    saveStoreState(STORAGE_KEY, state);
    if (skipNextBroadcastRef.current) {
      skipNextBroadcastRef.current = false;
      if (skipNextRemotePushRef.current) {
        skipNextRemotePushRef.current = false;
        return undefined;
      }
      return undefined;
    }
    broadcastStoreUpdate(STORAGE_KEY, state);

    if (!isSupabaseConfigured()) return undefined;
    if (skipNextRemotePushRef.current) {
      skipNextRemotePushRef.current = false;
      return undefined;
    }
    if (initialStateRef.current === state) {
      return undefined;
    }
    const timer = window.setTimeout(() => {
      pushRemoteSupabaseState(state);
    }, 500);
    return () => window.clearTimeout(timer);
  }, [state]);

  // Subscribe to cross-tab live sync + Supabase Realtime multi-device sync
  useEffect(() => {
    const applyRemoteState = (remoteState, fromCloud = false) => {
      if (
        !remoteState ||
        !Array.isArray(remoteState.schedules) ||
        !Array.isArray(remoteState.fleet)
      ) {
        return;
      }
      skipNextBroadcastRef.current = true;
      if (fromCloud) {
        skipNextRemotePushRef.current = true;
      }
      setState((prev) => ({
        ...prev,
        schedules: remoteState.schedules,
        fleet: remoteState.fleet,
        requests: Array.isArray(remoteState.requests)
          ? remoteState.requests
          : prev.requests,
        deliveryHistory: Array.isArray(remoteState.deliveryHistory)
          ? remoteState.deliveryHistory
          : prev.deliveryHistory,
        devicePings: fromCloud
          ? prev.devicePings
          : remoteState.devicePings && typeof remoteState.devicePings === 'object'
            ? remoteState.devicePings
            : prev.devicePings,
        dmaZones: Array.isArray(remoteState.dmaZones)
          ? remoteState.dmaZones
          : prev.dmaZones,
        tanks: Array.isArray(remoteState.tanks) ? remoteState.tanks : prev.tanks,
        tickets: Array.isArray(remoteState.tickets)
          ? remoteState.tickets
          : prev.tickets,
        deliveryVotes: fromCloud
          ? prev.deliveryVotes
          : remoteState.deliveryVotes && typeof remoteState.deliveryVotes === 'object'
            ? remoteState.deliveryVotes
            : prev.deliveryVotes,
        lastSyncedAt: remoteState.lastSyncedAt || prev.lastSyncedAt,
      }));
    };

    const unsubscribeTabSync = subscribeStoreSync(STORAGE_KEY, (remoteState) => {
      applyRemoteState(remoteState, false);
    });

    let unsubscribeRealtime = () => {};
    if (isSupabaseConfigured()) {
      fetchRemoteSupabaseState().then((remote) => {
        if (remote) applyRemoteState(remote, true);
      });
      unsubscribeRealtime = subscribeSupabaseRealtime(
        (remote) => applyRemoteState(remote, true),
        (status) => setRealtimeStatus(status)
      );
    }

    return () => {
      unsubscribeTabSync();
      unsubscribeRealtime();
    };
  }, []);

  // Listen to browser online/offline transitions and auto-sync pending records.
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      const nowIso = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        lastSyncedAt: nowIso,
        requests: prev.requests.map((r) =>
          r.syncState === 'pending' ? { ...r, syncState: 'synced' } : r
        ),
        tickets: prev.tickets.map((tk) =>
          tk.syncState === 'pending' ? { ...tk, syncState: 'synced' } : tk
        ),
        tanks: prev.tanks.map((t) =>
          t.syncState === 'pending' ? { ...t, syncState: 'synced' } : t
        ),
      }));
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const rankedRequests = useMemo(
    () => sortRequestsByFairness(state.requests),
    [state.requests]
  );

  // Map normalized barangay+purok keys AND exact schedule IDs to ping counts
  // so Schedule StatusCards can surface High Demand (5+ Pings) badges live.
  const requestByKey = useMemo(() => {
    const map = new Map();
    rankedRequests.forEach((req) => {
      map.set(normalizeKey(req.barangay, req.purok), req);
    });
    return map;
  }, [rankedRequests]);

  const activeAlerts = useMemo(
    () => getActiveAlerts(state.schedules),
    [state.schedules]
  );

  // Active trucks for the lazy-loaded Map view (exclude 'available' standby units)
  const activeTrucks = useMemo(
    () =>
      state.fleet
        .filter((truck) => truck.status !== 'available')
        .map((truck) => ({
          id: truck.id,
          unit: truck.unit,
          fleet: truck.fleet,
          status: truck.status,
          targetId: truck.targetScheduleId,
          tankLevel: tankPercentToLevel(truck.tankPercent),
          tankPercent: truck.tankPercent,
          coords: truck.coords,
        })),
    [state.fleet]
  );

  const submitResidentRequest = useCallback(
    ({ barangay, purok, accessType, severity }) => {
      const cleanBarangay = String(barangay || '').trim();
      const cleanPurok = String(purok || '').trim();
      const pingKey = normalizeKey(cleanBarangay, cleanPurok);
      const now = Date.now();

      const lastPingTs = state.devicePings?.[pingKey] ?? 0;
      const elapsed = now - lastPingTs;
      if (lastPingTs && elapsed < PING_COOLDOWN_MS) {
        const remainingMinutes = Math.ceil((PING_COOLDOWN_MS - elapsed) / 60000);
        return {
          ok: false,
          reason: 'rate_limited',
          remainingMinutes,
          barangay: cleanBarangay,
          purok: cleanPurok,
        };
      }

      const catalogEntry = BARANGAY_CATALOG.find(
        (b) => b.name === cleanBarangay
      );
      const isPiped = catalogEntry ? Boolean(catalogEntry.isPiped) : false;

      let resultRequestId = null;
      let resultPingCount = 1;

      setState((prev) => {
        const existingIdx = prev.requests.findIndex(
          (req) => normalizeKey(req.barangay, req.purok) === pingKey
        );

        let nextRequests;
        if (existingIdx >= 0) {
          const existing = prev.requests[existingIdx];
          const severityRank = { low_pressure: 1, dry_24h: 2, dry_3d: 3 };
          const upgradedSeverity =
            (severityRank[severity] || 0) > (severityRank[existing.severity] || 0)
              ? severity
              : existing.severity;

          resultRequestId = existing.id;
          resultPingCount = (Number(existing.pingCount) || 0) + 1;

          nextRequests = prev.requests.map((req, idx) =>
            idx === existingIdx
              ? {
                  ...req,
                  pingCount: resultPingCount,
                  severity: upgradedSeverity,
                  accessType: accessType || req.accessType,
                  syncState: isOnline ? req.syncState : 'pending',
                }
              : req
          );
        } else {
          const fallbackHours =
            severity === 'dry_3d' ? 72 : severity === 'dry_24h' ? 24 : 8;
          resultRequestId = `${makeSlugId('req', cleanBarangay, cleanPurok)}-${now
            .toString()
            .slice(-4)}`;
          resultPingCount = 1;

          const newReq = {
            id: resultRequestId,
            barangay: cleanBarangay,
            purok: cleanPurok,
            accessType: accessType === 'interior' ? 'interior' : 'roadside',
            isPiped,
            severity,
            lastDeliveredAt: now - fallbackHours * 3600 * 1000,
            verified: false,
            pingCount: 1,
            assignedTruckId: null,
            createdAt: now,
            syncState: isOnline ? undefined : 'pending',
          };
          nextRequests = [newReq, ...prev.requests];
        }

        return {
          ...prev,
          lastSyncedAt: isOnline ? new Date(now).toISOString() : prev.lastSyncedAt,
          requests: nextRequests,
          devicePings: {
            ...prev.devicePings,
            [pingKey]: now,
          },
        };
      });

      return {
        ok: true,
        requestId: resultRequestId,
        pingCount: resultPingCount,
        barangay: cleanBarangay,
        purok: cleanPurok,
        savedOffline: !isOnline,
      };
    },
    [state.devicePings, isOnline]
  );

  const verifyRequestWithPin = useCallback(
    (requestId, pin) => {
      const cleanedPin = String(pin || '').trim();
      const target = state.requests.find((r) => r.id === requestId);
      if (!target) return { ok: false, reason: 'not_found' };

      const expected = BARANGAY_PINS[target.barangay];
      const valid =
        cleanedPin === UNIVERSAL_BARANGAY_PIN ||
        (Boolean(expected) && cleanedPin === expected);

      if (!valid) {
        return { ok: false, reason: 'invalid_pin' };
      }

      setState((prev) => ({
        ...prev,
        requests: prev.requests.map((req) =>
          req.id === requestId
            ? { ...req, verified: true, verifiedAt: Date.now() }
            : req
        ),
      }));

      return { ok: true };
    },
    [state.requests]
  );

  const assignTruckToRequest = useCallback(
    ({ requestId, truckId, etaText, dropOff, accessType, rationCap }) => {
      const capNum = Number(rationCap) || 0;
      const cleanEta = String(etaText || '').trim() || 'ETA 3:30 PM (Today)';

      setState((prev) => {
        const req = prev.requests.find((r) => r.id === requestId);
        const truck = prev.fleet.find((f) => f.id === truckId);
        if (!req || !truck) return prev;

        const catalog = BARANGAY_CATALOG.find((b) => b.name === req.barangay);
        const cleanDropOff =
          String(dropOff || '').trim() ||
          catalog?.defaultDropOff ||
          `${req.barangay} ${req.purok} Drop-off`;
        const effectiveAccess =
          accessType === 'interior' || accessType === 'roadside'
            ? accessType
            : req.accessType;
        const coords = catalog?.coords ? [...catalog.coords] : [11.7753, 124.8829];
        const tankPercent = truck.tankPercent ?? 100;
        const tankLevel = tankPercentToLevel(tankPercent);

        const matchKey = normalizeKey(req.barangay, req.purok);
        const existingScheduleIdx = prev.schedules.findIndex(
          (s) => normalizeKey(s.barangay, s.purok) === matchKey
        );

        let scheduleId;
        let nextSchedules;

        if (existingScheduleIdx >= 0) {
          scheduleId = prev.schedules[existingScheduleIdx].id;
          const updated = {
            ...prev.schedules[existingScheduleIdx],
            status: 'en_route',
            fleet: truck.fleet,
            assignedTruckId: truck.id,
            accessType: effectiveAccess,
            rationCap: capNum,
            tankPercent,
            tankLevel,
            dropOff: cleanDropOff,
            eta: { en: cleanEta, war: cleanEta },
            updatedAt: { en: 'Just now', war: 'Yana la' },
            delayReason: undefined,
          };
          nextSchedules = [
            updated,
            ...prev.schedules.filter((_, idx) => idx !== existingScheduleIdx),
          ];
        } else {
          scheduleId = makeSlugId('sched', req.barangay, req.purok);
          const created = {
            id: scheduleId,
            barangay: req.barangay,
            purok: req.purok,
            status: 'en_route',
            fleet: truck.fleet,
            assignedTruckId: truck.id,
            isPiped: Boolean(req.isPiped),
            accessType: effectiveAccess,
            rationCap: capNum,
            tankPercent,
            tankLevel,
            eta: { en: cleanEta, war: cleanEta },
            dropOff: cleanDropOff,
            updatedAt: { en: 'Just now', war: 'Yana la' },
            coords,
          };
          nextSchedules = [created, ...prev.schedules];
        }

        const nextFleet = prev.fleet.map((f) =>
          f.id === truck.id
            ? {
                ...f,
                status: 'en_route',
                targetScheduleId: scheduleId,
                targetRequestId: req.id,
                barangay: req.barangay,
                purok: req.purok,
                dropOff: cleanDropOff,
                rationCap: capNum,
                coords: [coords[0] + 0.0012, coords[1] - 0.0008],
              }
            : f
        );

        const nextRequests = prev.requests.map((r) =>
          r.id === req.id ? { ...r, assignedTruckId: truck.id } : r
        );

        return {
          ...prev,
          schedules: nextSchedules,
          fleet: nextFleet,
          requests: nextRequests,
        };
      });
    },
    []
  );

  const updateTruckStatus = useCallback((truckId, newStatus, delayOptions) => {
    setState((prev) => {
      const truck = prev.fleet.find((f) => f.id === truckId);
      if (!truck) return prev;

      const nextFleet = prev.fleet.map((f) =>
        f.id === truckId ? { ...f, status: newStatus } : f
      );

      let nextSchedules = prev.schedules;
      if (truck.targetScheduleId) {
        nextSchedules = prev.schedules.map((s) => {
          if (s.id !== truck.targetScheduleId) return s;

          const updated = {
            ...s,
            status: newStatus,
            updatedAt: { en: 'Just now', war: 'Yana la' },
          };

          if (newStatus === 'delayed' && delayOptions) {
            const reason = String(delayOptions.reason || '').trim();
            const newEta = String(delayOptions.eta || '').trim();
            updated.delayReason = { en: reason, war: reason };
            if (newEta) {
              updated.eta = { en: newEta, war: newEta };
            }
          } else if (newStatus !== 'delayed') {
            updated.delayReason = undefined;
          }

          return updated;
        });

        // Move newly delayed schedule to front so it surfaces prominently.
        if (newStatus === 'delayed') {
          const idx = nextSchedules.findIndex(
            (s) => s.id === truck.targetScheduleId
          );
          if (idx > 0) {
            nextSchedules = [
              nextSchedules[idx],
              ...nextSchedules.filter((_, i) => i !== idx),
            ];
          }
        }
      }

      return {
        ...prev,
        fleet: nextFleet,
        schedules: nextSchedules,
      };
    });
  }, []);

  const updateTruckTankVolume = useCallback((truckId, tankPercent) => {
    const pct = Math.max(0, Math.min(100, Number(tankPercent) || 0));
    const level = tankPercentToLevel(pct);

    setState((prev) => {
      const truck = prev.fleet.find((f) => f.id === truckId);
      if (!truck) return prev;

      return {
        ...prev,
        fleet: prev.fleet.map((f) =>
          f.id === truckId ? { ...f, tankPercent: pct } : f
        ),
        schedules: truck.targetScheduleId
          ? prev.schedules.map((s) =>
              s.id === truck.targetScheduleId
                ? {
                    ...s,
                    tankPercent: pct,
                    tankLevel: level,
                    updatedAt: { en: 'Just now', war: 'Yana la' },
                  }
                : s
            )
          : prev.schedules,
      };
    });
  }, []);

  const updateTruckRationCap = useCallback((truckId, rationCap) => {
    const capNum = Number(rationCap) || 0;

    setState((prev) => {
      const truck = prev.fleet.find((f) => f.id === truckId);
      if (!truck) return prev;

      return {
        ...prev,
        fleet: prev.fleet.map((f) =>
          f.id === truckId ? { ...f, rationCap: capNum } : f
        ),
        schedules: truck.targetScheduleId
          ? prev.schedules.map((s) =>
              s.id === truck.targetScheduleId
                ? {
                    ...s,
                    rationCap: capNum,
                    updatedAt: { en: 'Just now', war: 'Yana la' },
                  }
                : s
            )
          : prev.schedules,
      };
    });
  }, []);

  const incrementHouseholdsServed = useCallback((truckId, delta = 1) => {
    setState((prev) => {
      const truck = prev.fleet.find((f) => f.id === truckId);
      if (!truck) return prev;

      const currentServed = Number(truck.householdsServed) || 0;
      const nextServed = Math.max(0, currentServed + delta);
      const actualDelta = nextServed - currentServed;
      if (actualDelta === 0) return prev;

      const containersPerHH = Number(truck.rationCap) > 0 ? Number(truck.rationCap) : 5;
      const capacity = Number(truck.capacityLiters) || 5000;
      const litersDelta = actualDelta * containersPerHH * 20;
      const currentPct = typeof truck.tankPercent === 'number' ? truck.tankPercent : 100;
      const currentLiters = (capacity * currentPct) / 100;
      const nextLiters = Math.max(0, Math.min(capacity, currentLiters - litersDelta));
      const nextPercent = Math.round((nextLiters / capacity) * 100);
      const nextLevel = tankPercentToLevel(nextPercent);

      return {
        ...prev,
        fleet: prev.fleet.map((f) =>
          f.id === truckId
            ? { ...f, householdsServed: nextServed, tankPercent: nextPercent }
            : f
        ),
        schedules: truck.targetScheduleId
          ? prev.schedules.map((s) =>
              s.id === truck.targetScheduleId
                ? {
                    ...s,
                    householdsServed: nextServed,
                    tankPercent: nextPercent,
                    tankLevel: nextLevel,
                    updatedAt: { en: 'Just now', war: 'Yana la' },
                  }
                : s
            )
          : prev.schedules,
      };
    });
  }, []);

  const updateTruckWaterQuality = useCallback((truckId, waterQuality) => {
    const safeQuality = ['potable', 'boil_first', 'washing_only'].includes(waterQuality)
      ? waterQuality
      : 'potable';
    setState((prev) => {
      const truck = prev.fleet.find((f) => f.id === truckId);
      if (!truck) return prev;

      return {
        ...prev,
        fleet: prev.fleet.map((f) =>
          f.id === truckId ? { ...f, waterQuality: safeQuality } : f
        ),
        schedules: truck.targetScheduleId
          ? prev.schedules.map((s) =>
              s.id === truck.targetScheduleId
                ? {
                    ...s,
                    waterQuality: safeQuality,
                    updatedAt: { en: 'Just now', war: 'Yana la' },
                  }
                : s
            )
          : prev.schedules,
      };
    });
  }, []);

  const voteDeliveryArrival = useCallback((deliveryId, vote) => {
    if (vote !== 'yes' && vote !== 'no') return { ok: false };
    setState((prev) => {
      const prevVote = prev.deliveryVotes?.[deliveryId] || null;
      if (prevVote === vote) return prev;

      const nextHistory = prev.deliveryHistory.map((item) => {
        if (item.id !== deliveryId) return item;
        let yes = Number(item.arrivedYes) || 0;
        let no = Number(item.arrivedNo) || 0;
        if (prevVote === 'yes') yes = Math.max(0, yes - 1);
        if (prevVote === 'no') no = Math.max(0, no - 1);
        if (vote === 'yes') yes += 1;
        if (vote === 'no') no += 1;
        return { ...item, arrivedYes: yes, arrivedNo: no };
      });

      return {
        ...prev,
        deliveryHistory: nextHistory,
        deliveryVotes: {
          ...(prev.deliveryVotes || {}),
          [deliveryId]: vote,
        },
      };
    });
    return { ok: true };
  }, []);

  const completeTruckDelivery = useCallback(
    (truckId, { liters, containers, tanodPin = '', photoDataUrl = null }) => {
      const truck = state.fleet.find((f) => f.id === truckId);
      if (!truck) return { ok: false, reason: 'not_found' };

      const schedule = state.schedules.find(
        (s) => s.id === truck.targetScheduleId
      );
      const barangay = schedule?.barangay || truck.barangay || 'Brgy. Unknown';
      const purok = schedule?.purok || truck.purok || 'Purok 1';
      const accessType = schedule?.accessType || 'roadside';

      const cleanPin = String(tanodPin || '').trim();
      let tanodVerified = false;
      if (cleanPin) {
        const expected = BARANGAY_PINS[barangay];
        if (cleanPin !== UNIVERSAL_BARANGAY_PIN && cleanPin !== expected) {
          return { ok: false, reason: 'invalid_pin' };
        }
        tanodVerified = true;
      }

      const safeLiters = Math.max(
        0,
        Number(liters) || truck.capacityLiters || 4000
      );
      const safeContainers = Math.max(
        0,
        Number(containers) || Math.round(safeLiters / 20)
      );

      const entry = {
        id: `del-${Date.now()}`,
        barangay,
        purok,
        accessType,
        completedAt: new Date().toISOString(),
        fleet: truck.fleet,
        truckUnit: truck.unit,
        liters: safeLiters,
        containers: safeContainers,
        householdsServed: Number(truck.householdsServed) || 0,
        waterQuality: truck.waterQuality || 'potable',
        tanodVerified,
        photoDataUrl: photoDataUrl || null,
        arrivedYes: 0,
        arrivedNo: 0,
      };

      setState((prev) => {
        const targetKey = normalizeKey(barangay, purok);
        const nextRequests = prev.requests.filter(
          (r) =>
            r.id !== truck.targetRequestId &&
            r.assignedTruckId !== truck.id &&
            normalizeKey(r.barangay, r.purok) !== targetKey
        );

        const nextSchedules = prev.schedules.map((s) =>
          s.id === truck.targetScheduleId
            ? {
                ...s,
                status: 'scheduled',
                assignedTruckId: null,
                delayReason: undefined,
                tankPercent: 100,
                tankLevel: 'full',
                householdsServed: 0,
                eta: {
                  en: 'Completed — Next rotation TBA',
                  war: 'Nahatagan na — Sunod nga iskedyul TBA',
                },
                updatedAt: { en: 'Just now', war: 'Yana la' },
              }
            : s
        );

        const nextFleet = prev.fleet.map((f) =>
          f.id === truck.id
            ? {
                ...f,
                status: 'available',
                targetScheduleId: null,
                targetRequestId: null,
                barangay: null,
                purok: null,
                dropOff: null,
                tankPercent: 100,
                rationCap: 0,
                householdsServed: 0,
                coords: [11.7753, 124.8829],
              }
            : f
        );

        return {
          ...prev,
          schedules: nextSchedules,
          fleet: nextFleet,
          requests: nextRequests,
          deliveryHistory: [entry, ...prev.deliveryHistory],
        };
      });

      return { ok: true, entry };
    },
    [state.fleet, state.schedules]
  );

  const submitComplaintTicket = useCallback(
    ({ category, barangay, purok, message, contact }) => {
      const cleanId = `CAT-${nextTicketNumber(state.tickets)}`;
      const nowIso = new Date().toISOString();
      const ticket = {
        id: cleanId,
        type: 'complaint',
        category,
        barangay: String(barangay || '').trim(),
        purok: String(purok || '').trim() || 'Purok 1',
        message: String(message || '').trim(),
        contact: String(contact || '').trim(),
        status: 'open',
        officialReply: '',
        createdAt: nowIso,
        updatedAt: nowIso,
        syncState: isOnline ? undefined : 'pending',
      };
      setState((prev) => ({
        ...prev,
        lastSyncedAt: isOnline ? nowIso : prev.lastSyncedAt,
        tickets: [ticket, ...prev.tickets],
      }));
      return { ok: true, ticket };
    },
    [state.tickets, isOnline]
  );

  const submitLeakTicket = useCallback(
    ({ barangay, landmark, severity, message, photoDataUrl, coords, gpsUsed }) => {
      const cleanBarangay = String(barangay || '').trim();
      const catalog = BARANGAY_CATALOG.find((b) => b.name === cleanBarangay);
      const safeCoords =
        Array.isArray(coords) && coords.length === 2
          ? coords
          : catalog?.coords
            ? [catalog.coords[0] + 0.0007, catalog.coords[1] + 0.0005]
            : [11.7753, 124.8829];
      const cleanId = `CAT-${nextTicketNumber(state.tickets)}`;
      const nowIso = new Date().toISOString();

      const ticket = {
        id: cleanId,
        type: 'leak',
        severity,
        barangay: cleanBarangay,
        purok: String(landmark || '').trim(),
        landmark: String(landmark || '').trim(),
        message: String(message || '').trim(),
        photoDataUrl: photoDataUrl || null,
        coords: safeCoords,
        gpsUsed: Boolean(gpsUsed),
        status: 'open',
        officialReply: '',
        createdAt: nowIso,
        updatedAt: nowIso,
        syncState: isOnline ? undefined : 'pending',
      };
      setState((prev) => ({
        ...prev,
        lastSyncedAt: isOnline ? nowIso : prev.lastSyncedAt,
        tickets: [ticket, ...prev.tickets],
      }));
      return { ok: true, ticket };
    },
    [state.tickets, isOnline]
  );

  const updateTicketByDispatcher = useCallback((ticketId, { status, officialReply }) => {
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      tickets: prev.tickets.map((item) =>
        item.id === ticketId
          ? {
              ...item,
              status: status || item.status,
              officialReply:
                officialReply !== undefined ? String(officialReply).trim() : item.officialReply,
              updatedAt: nowIso,
            }
          : item
      ),
    }));
  }, []);

  const updateDmaStatus = useCallback((zoneId, newStatus) => {
    setState((prev) => ({
      ...prev,
      dmaZones: prev.dmaZones.map((zone) =>
        zone.id === zoneId
          ? {
              ...zone,
              status: newStatus,
              updatedAt: { en: 'Just now', war: 'Yana la' },
            }
          : zone
      ),
    }));
  }, []);

  const updateTankLevelWithPin = useCallback(
    (tankId, newLevel, pin) => {
      const cleanedPin = String(pin || '').trim();
      const targetTank = state.tanks.find((tk) => tk.id === tankId);
      if (!targetTank) return { ok: false, reason: 'not_found' };

      const expected = BARANGAY_PINS[targetTank.barangay];
      const valid =
        cleanedPin === UNIVERSAL_BARANGAY_PIN ||
        (Boolean(expected) && cleanedPin === expected);

      if (!valid) {
        return { ok: false, reason: 'invalid_pin' };
      }

      const now = Date.now();
      const nowIso = new Date(now).toISOString();
      const boostedFairness = newLevel === 'empty';

      setState((prev) => {
        const nextTanks = prev.tanks.map((tk) =>
          tk.id === tankId
            ? {
                ...tk,
                level: newLevel,
                lastUpdated: nowIso,
                updatedBy: 'Brgy. Official (PIN Verified)',
                syncState: isOnline ? undefined : 'pending',
              }
            : tk
        );

        let nextRequests = prev.requests;
        const catalog = BARANGAY_CATALOG.find(
          (b) => b.name === targetTank.barangay
        );
        const matchKey = normalizeKey(targetTank.barangay, targetTank.purok);
        const existingIdx = prev.requests.findIndex(
          (r) => normalizeKey(r.barangay, r.purok) === matchKey
        );

        if (boostedFairness) {
          if (existingIdx >= 0) {
            // Honest QR Empty boost: add emptyTankQr (+25) & official verify (+20)
            // without fabricating 72h Dry or 5 Pings.
            nextRequests = prev.requests.map((r, idx) =>
              idx === existingIdx
                ? {
                    ...r,
                    verified: true,
                    verifiedAt: now,
                    emptyTankQr: true,
                    accessType:
                      targetTank.purok.toLowerCase().includes('interior')
                        ? 'interior'
                        : r.accessType,
                    syncState: isOnline ? r.syncState : 'pending',
                  }
                : r
            );
          } else {
            const newReq = {
              id: `${makeSlugId('req-qr', targetTank.barangay, targetTank.purok)}-${now
                .toString()
                .slice(-4)}`,
              barangay: targetTank.barangay,
              purok: targetTank.purok,
              accessType: targetTank.purok.toLowerCase().includes('interior')
                ? 'interior'
                : 'roadside',
              isPiped: catalog ? Boolean(catalog.isPiped) : false,
              severity: null,
              lastDeliveredAt: null,
              verified: true,
              verifiedAt: now,
              emptyTankQr: true,
              pingCount: 0,
              assignedTruckId: null,
              createdAt: now,
              source: 'qr_tank',
              syncState: isOnline ? undefined : 'pending',
            };
            nextRequests = [newReq, ...prev.requests];
          }
        } else if (existingIdx >= 0 && prev.requests[existingIdx].emptyTankQr) {
          nextRequests = prev.requests.map((r, idx) =>
            idx === existingIdx ? { ...r, emptyTankQr: false } : r
          );
        }

        return {
          ...prev,
          lastSyncedAt: isOnline ? nowIso : prev.lastSyncedAt,
          tanks: nextTanks,
          requests: nextRequests,
        };
      });

      return { ok: true, boostedFairness, tankId, newLevel };
    },
    [state.tanks, isOnline]
  );

  // Dispatcher Incoming 1-Line SMS Parser Action
  const importIncomingSms = useCallback(
    (rawText) => {
      const parsed = parseIncomingSms(rawText, state.tanks);
      if (!parsed.ok) return parsed;

      if (parsed.command === 'REQ') {
        const { barangay, purok, accessType, severity } = parsed.payload;
        const catalog = BARANGAY_CATALOG.find((b) => b.name === barangay);
        const now = Date.now();
        const key = normalizeKey(barangay, purok);
        const fallbackHours =
          severity === 'dry_3d' ? 72 : severity === 'dry_24h' ? 24 : 8;

        setState((prev) => {
          const existingIdx = prev.requests.findIndex(
            (r) => normalizeKey(r.barangay, r.purok) === key
          );
          let nextRequests;
          if (existingIdx >= 0) {
            nextRequests = prev.requests.map((r, idx) =>
              idx === existingIdx
                ? {
                    ...r,
                    pingCount: (Number(r.pingCount) || 0) + 1,
                    accessType,
                    severity,
                    syncState: isOnline ? 'synced' : 'pending',
                  }
                : r
            );
          } else {
            nextRequests = [
              {
                id: `${makeSlugId('req-sms', barangay, purok)}-${now
                  .toString()
                  .slice(-4)}`,
                barangay,
                purok,
                accessType,
                isPiped: catalog ? Boolean(catalog.isPiped) : false,
                severity,
                lastDeliveredAt: now - fallbackHours * 3600 * 1000,
                verified: false,
                pingCount: 1,
                assignedTruckId: null,
                createdAt: now,
                source: 'sms',
                syncState: isOnline ? 'synced' : 'pending',
              },
              ...prev.requests,
            ];
          }
          return {
            ...prev,
            lastSyncedAt: isOnline ? new Date(now).toISOString() : prev.lastSyncedAt,
            requests: nextRequests,
          };
        });

        return {
          ok: true,
          command: 'REQ',
          barangay,
          purok,
        };
      }

      if (parsed.command === 'TANK') {
        const { tankId, level, pin } = parsed.payload;
        const res = updateTankLevelWithPin(tankId, level, pin);
        if (!res.ok) {
          return { ok: false, errorKey: 'sms.err.invalidPin' };
        }
        return {
          ok: true,
          command: 'TANK',
          tankId,
          level,
          boostedFairness: res.boostedFairness,
        };
      }

      if (parsed.command === 'LEAK') {
        const { barangay, severity, landmark } = parsed.payload;
        const res = submitLeakTicket({
          barangay,
          landmark,
          severity,
          message: 'Submitted via 1-line SMS gateway.',
          photoDataUrl: null,
          coords: null,
          gpsUsed: false,
        });
        return {
          ok: true,
          command: 'LEAK',
          ticketId: res.ticket.id,
          barangay,
          landmark,
        };
      }

      return { ok: false, errorKey: 'sms.err.invalidFormat' };
    },
    [state.tanks, isOnline, updateTankLevelWithPin, submitLeakTicket]
  );

  const refreshFromCloud = useCallback(async () => {
    const nowIso = new Date().toISOString();
    if (!isSupabaseConfigured()) {
      setState((prev) => ({ ...prev, lastSyncedAt: nowIso }));
      return { ok: true, source: 'local' };
    }
    const remote = await fetchRemoteSupabaseState();
    if (remote && Array.isArray(remote.schedules) && Array.isArray(remote.fleet)) {
      skipNextBroadcastRef.current = true;
      skipNextRemotePushRef.current = true;
      setState((prev) => ({
        ...prev,
        schedules: remote.schedules,
        fleet: remote.fleet,
        requests: Array.isArray(remote.requests) ? remote.requests : prev.requests,
        deliveryHistory: Array.isArray(remote.deliveryHistory)
          ? remote.deliveryHistory
          : prev.deliveryHistory,
        dmaZones: Array.isArray(remote.dmaZones) ? remote.dmaZones : prev.dmaZones,
        tanks: Array.isArray(remote.tanks) ? remote.tanks : prev.tanks,
        tickets: Array.isArray(remote.tickets) ? remote.tickets : prev.tickets,
        lastSyncedAt: remote.lastSyncedAt || nowIso,
      }));
      return { ok: true, source: 'supabase' };
    }
    setState((prev) => ({ ...prev, lastSyncedAt: nowIso }));
    return { ok: false, source: 'supabase' };
  }, []);

  const resetDemoData = useCallback(() => {
    clearStoreState(STORAGE_KEY);
    clearAuxStorageKeys([HOME_BRGY_KEY, LAST_BRGY_KEY]);
    if (isSupabaseConfigured() && !demoMode) {
      // Avoid overwriting live shared state when Demo Mode is OFF.
      skipNextRemotePushRef.current = true;
    }
    setState(createFreshState());
  }, [demoMode]);

  const value = useMemo(
    () => ({
      schedules: state.schedules,
      fleet: state.fleet,
      activeTrucks,
      requests: state.requests,
      rankedRequests,
      requestByKey,
      deliveryHistory: state.deliveryHistory,
      deliveryVotes: state.deliveryVotes || {},
      activeAlerts,
      dmaZones: state.dmaZones,
      tanks: state.tanks,
      tickets: state.tickets,
      isOnline,
      demoMode,
      setDemoMode,
      syncBackend,
      realtimeStatus,
      lastSyncedAt: state.lastSyncedAt,
      getRequestPingCount: (barangay, purok) =>
        requestByKey.get(normalizeKey(barangay, purok))?.pingCount ?? 0,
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
    }),
    [
      state.schedules,
      state.fleet,
      state.requests,
      state.deliveryHistory,
      state.deliveryVotes,
      state.dmaZones,
      state.tanks,
      state.tickets,
      state.lastSyncedAt,
      isOnline,
      demoMode,
      setDemoMode,
      syncBackend,
      realtimeStatus,
      activeTrucks,
      rankedRequests,
      requestByKey,
      activeAlerts,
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
    ]
  );

  return (
    <WaterStoreContext.Provider value={value}>
      {children}
    </WaterStoreContext.Provider>
  );
}

export function useWaterStore() {
  const ctx = useContext(WaterStoreContext);
  if (!ctx) {
    throw new Error('useWaterStore must be used inside WaterStoreProvider');
  }
  return ctx;
}

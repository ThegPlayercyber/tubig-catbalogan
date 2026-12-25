/**
 * Live Sync + Supabase Realtime Storage Adapter
 *
 * Works immediately at $0 cost with zero API keys using:
 *  - localStorage for offline persistence
 *  - BroadcastChannel + storage events for instant multi-tab live sync
 *
 * When VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are configured in `.env`,
 * upgrades automatically to live multi-device sync via Supabase Realtime
 * (`postgres_changes` on `public.water_app_state`, `id = 'catbalogan-main'`)
 * with clientId + timestamp echo guards.
 */

import { createClient } from '@supabase/supabase-js';

export const BROADCAST_CHANNEL_NAME = 'tubig-catbalogan-live-sync';
export const SUPABASE_ROW_ID = 'catbalogan-main';
export const SUPABASE_TABLE = 'water_app_state';

/**
 * Remove device-local fields so one resident's 6-hour ping rate-limit or arrival
 * vote is never synchronized onto another resident's device.
 */
export function stripDeviceLocalFields(state) {
  if (!state || typeof state !== 'object') return {};
  const shared = { ...state };
  delete shared.devicePings;
  delete shared.deliveryVotes;
  return shared;
}

function generateClientId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `client-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export const CLIENT_ID = generateClientId();

let cachedClient = null;
let cachedClientKey = '';
let lastAppliedRemoteTs = 0;
let lastAppliedEventKey = '';

function getSupabaseEnv() {
  const url = String(import.meta.env.VITE_SUPABASE_URL || '').trim();
  const anonKey = String(import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();
  return { url, anonKey };
}

export function isSupabaseConfigured() {
  const { url, anonKey } = getSupabaseEnv();
  return Boolean(url && anonKey);
}

export function getStorageBackend() {
  return isSupabaseConfigured() ? 'supabase' : 'localStorage';
}

export function getSupabaseClient() {
  if (!isSupabaseConfigured()) return null;
  const { url, anonKey } = getSupabaseEnv();
  const key = `${url}::${anonKey}`;
  if (cachedClient && cachedClientKey === key) return cachedClient;

  cachedClient = createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    realtime: {
      params: {
        eventsPerSecond: 5,
      },
    },
  });
  cachedClientKey = key;
  return cachedClient;
}

export function loadStoreState(storageKey) {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function saveStoreState(storageKey, state) {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(state));
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export function clearStoreState(storageKey) {
  try {
    window.localStorage.removeItem(storageKey);
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export function clearAuxStorageKeys(keys = []) {
  for (const key of keys) {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Ignore storage errors.
    }
  }
}

/**
 * Broadcast state changes to other open tabs/windows on the same device.
 */
export function broadcastStoreUpdate(storageKey, state) {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') {
    return;
  }
  try {
    const channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
    channel.postMessage({
      key: storageKey,
      state,
      clientId: CLIENT_ID,
      ts: Date.now(),
    });
    channel.close();
  } catch {
    // Ignore BroadcastChannel errors in restricted contexts.
  }
}

/**
 * Subscribe to cross-tab live sync updates (BroadcastChannel + storage event).
 */
export function subscribeStoreSync(storageKey, onRemoteState) {
  if (typeof window === 'undefined') return () => {};

  let channel = null;
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
      channel.onmessage = (event) => {
        const msg = event?.data;
        if (!msg || msg.key !== storageKey || !msg.state) return;
        if (msg.clientId && msg.clientId === CLIENT_ID) return;
        onRemoteState(msg.state);
      };
    } catch {
      channel = null;
    }
  }

  const handleStorage = (event) => {
    if (event.key !== storageKey || !event.newValue) return;
    try {
      const parsed = JSON.parse(event.newValue);
      if (parsed) onRemoteState(parsed);
    } catch {
      // Ignore malformed storage payload.
    }
  };

  window.addEventListener('storage', handleStorage);

  return () => {
    window.removeEventListener('storage', handleStorage);
    if (channel) {
      try {
        channel.close();
      } catch {
        // Ignore close errors.
      }
    }
  };
}

/**
 * Fetch latest shared state from Supabase.
 */
export async function fetchRemoteSupabaseState() {
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  try {
    const { data, error } = await supabase
      .from(SUPABASE_TABLE)
      .select('payload, updated_at')
      .eq('id', SUPABASE_ROW_ID)
      .maybeSingle();

    if (error || !data?.payload) return null;

    const remoteTs = Date.parse(data.updated_at || '') || 0;
    if (remoteTs && remoteTs < lastAppliedRemoteTs) {
      return null;
    }
    if (remoteTs >= lastAppliedRemoteTs) {
      lastAppliedRemoteTs = remoteTs;
      lastAppliedEventKey = `${remoteTs}:${data.payload._syncClientId || ''}`;
    }
    const cleaned = stripDeviceLocalFields(data.payload);
    delete cleaned._syncClientId;
    delete cleaned._syncUpdatedAt;
    return cleaned;
  } catch {
    return null;
  }
}

/**
 * Upsert shared state to Supabase with clientId + timestamp echo guard metadata.
 */
export async function pushRemoteSupabaseState(state) {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, skipped: true };

  const nowIso = new Date().toISOString();
  const payload = {
    ...stripDeviceLocalFields(state),
    _syncClientId: CLIENT_ID,
    _syncUpdatedAt: nowIso,
  };

  try {
    const { error } = await supabase.from(SUPABASE_TABLE).upsert(
      {
        id: SUPABASE_ROW_ID,
        payload,
        updated_at: nowIso,
      },
      { onConflict: 'id' }
    );

    if (!error) {
      const pushedTs = Date.parse(nowIso) || Date.now();
      if (pushedTs >= lastAppliedRemoteTs) {
        lastAppliedRemoteTs = pushedTs;
        lastAppliedEventKey = `${pushedTs}:${CLIENT_ID}`;
      }
      return { ok: true, updatedAt: nowIso };
    }
    return { ok: false, error };
  } catch (err) {
    return { ok: false, error: err };
  }
}

/**
 * Subscribe to live Supabase Realtime postgres_changes on `public.water_app_state`.
 * Uses clientId and timestamp echo guards so a client never re-applies its own writes.
 */
export function subscribeSupabaseRealtime(onRemoteState, onStatusChange) {
  const supabase = getSupabaseClient();
  if (!supabase) {
    onStatusChange?.('local');
    return () => {};
  }

  onStatusChange?.('connecting');

  const channel = supabase
    .channel(`water-state-${SUPABASE_ROW_ID}-${CLIENT_ID.slice(0, 8)}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: SUPABASE_TABLE,
        filter: `id=eq.${SUPABASE_ROW_ID}`,
      },
      (change) => {
        const row = change?.new;
        if (!row?.payload) return;

        // Echo guard 1: ignore changes originated by this tab/client.
        if (row.payload._syncClientId === CLIENT_ID) return;

        // Echo guard 2: ignore stale updates and exact duplicate replays while
        // allowing distinct devices writing in the same millisecond.
        const remoteTs =
          Date.parse(row.updated_at || row.payload._syncUpdatedAt || '') || 0;
        const eventKey = `${remoteTs}:${row.payload._syncClientId || ''}`;
        if (remoteTs) {
          if (remoteTs < lastAppliedRemoteTs) return;
          if (remoteTs === lastAppliedRemoteTs && eventKey === lastAppliedEventKey) {
            return;
          }
          lastAppliedRemoteTs = remoteTs;
          lastAppliedEventKey = eventKey;
        }

        const cleaned = { ...row.payload };
        delete cleaned._syncClientId;
        delete cleaned._syncUpdatedAt;
        onRemoteState(cleaned);
      }
    )
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        onStatusChange?.('connected');
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        onStatusChange?.('error');
      } else if (status === 'CLOSED') {
        onStatusChange?.('offline');
      }
    });

  return () => {
    try {
      supabase.removeChannel(channel);
    } catch {
      // Ignore cleanup errors.
    }
  };
}

export function __resetRemoteTsForTests() {
  lastAppliedRemoteTs = 0;
  lastAppliedEventKey = '';
}

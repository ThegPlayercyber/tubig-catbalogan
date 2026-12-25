// Standardized under-160-character 1-line SMS fallback protocol
// Works on basic keypad phones and during 2G / brownout zero-data outages.

import { BARANGAY_CATALOG } from '../data/catbaloganData.js';

export const SAMPLE_SMS_COMMANDS = {
  req: 'TUBIG REQ SALUG P4 INTERIOR DRY3D',
  tank: 'TUBIG TANK BRGY-MAULONG-T1 EMPTY PIN0000',
};

const BARANGAY_CODE_MAP = [
  { code: 'MERCEDES', name: 'Brgy. Mercedes' },
  { code: 'BUNUANAN', name: 'Brgy. Bunuanan' },
  { code: 'GUINSORNGAN', name: 'Brgy. Guinsorngan' },
  { code: 'CASANTOLAN', name: 'Brgy. Casantolan' },
  { code: 'BRGY9', name: 'Brgy. 9 (Poblacion)' },
  { code: 'BRGY13', name: 'Brgy. 13' },
  { code: 'SANANDRES', name: 'Brgy. San Andres' },
  { code: 'MAULONG', name: 'Brgy. Maulong' },
  { code: 'CANLAPWAS', name: 'Brgy. Canlapwas' },
  { code: 'MUNOZ', name: 'Brgy. Muñoz' },
  { code: 'SILANGA', name: 'Brgy. Silanga' },
  { code: 'PAYAO', name: 'Brgy. Payao' },
  { code: 'SANPABLO', name: 'Brgy. San Pablo' },
  { code: 'PANGDAN', name: 'Brgy. Pangdan' },
  { code: 'LAGUNDI', name: 'Brgy. Lagundi' },
  { code: 'IGUID', name: 'Brgy. Iguid' },
  { code: 'PUPUA', name: 'Brgy. Pupua' },
  { code: 'SALUG', name: 'Brgy. Salug' },
  { code: 'BRGY1', name: 'Brgy. 1 (Poblacion)' },
  { code: 'BRGY4', name: 'Brgy. 4 (Poblacion)' },
  { code: 'BRGY7', name: 'Brgy. 7 (Poblacion)' },
  { code: 'SANVICENTE', name: 'Brgy. San Vicente' },
];

export function toBarangayCode(name) {
  const clean = String(name || '').trim().toLowerCase();
  const match = BARANGAY_CODE_MAP.find((b) => b.name.toLowerCase() === clean);
  if (match) return match.code;
  return clean
    .replace(/^brgy\.?\s*/i, '')
    .replace(/\(.*?\)/g, '')
    .replace(/[^a-z0-9]/gi, '')
    .toUpperCase()
    .slice(0, 12) || 'CATBALOGAN';
}

export function fromBarangayCode(code) {
  const upper = String(code || '').trim().toUpperCase();
  const exact = BARANGAY_CODE_MAP.find((b) => b.code === upper);
  if (exact) return exact.name;
  const catalogMatch = BARANGAY_CATALOG.find(
    (b) => toBarangayCode(b.name) === upper
  );
  return catalogMatch ? catalogMatch.name : null;
}

function compactPurokToken(purok) {
  const raw = String(purok || 'P1').trim().toUpperCase();
  const match = raw.match(/PUROK\s*(\d+[A-Z]?)/i);
  if (match) return `P${match[1]}`;
  return raw.replace(/[^A-Z0-9-]/g, '').slice(0, 8) || 'P1';
}

function expandPurokToken(token) {
  const raw = String(token || 'P1').trim().toUpperCase();
  const match = raw.match(/^P(\d+[A-Z]?)$/);
  if (match) return `Purok ${match[1]}`;
  return raw;
}

export function buildReqSms({ barangay, purok, accessType, severity }) {
  const brgy = toBarangayCode(barangay);
  const prk = compactPurokToken(purok);
  const access = accessType === 'interior' ? 'INTERIOR' : 'ROADSIDE';
  const sevMap = {
    low_pressure: 'LOW',
    dry_24h: 'DRY24H',
    dry_3d: 'DRY3D',
  };
  const sev = sevMap[severity] || 'DRY24H';
  return `TUBIG REQ ${brgy} ${prk} ${access} ${sev}`.slice(0, 160);
}

export function buildTankSms({ tankId, level, pin = 'XXXX' }) {
  const id = String(tankId || 'BRGY-MERCEDES-T1').trim().toUpperCase();
  const lvl = ['FULL', 'HALF', 'EMPTY'].includes(String(level).toUpperCase())
    ? String(level).toUpperCase()
    : 'EMPTY';
  const rawPin = String(pin ?? '').trim().toUpperCase();
  const cleanPin = /^\d{1,4}$/.test(rawPin)
    ? rawPin.padStart(4, '0').slice(0, 4)
    : 'XXXX';
  return `TUBIG TANK ${id} ${lvl} PIN${cleanPin}`.slice(0, 160);
}

export function buildLeakSms({ barangay, severity, landmark }) {
  const brgy = toBarangayCode(barangay);
  const sevMap = {
    minor_drip: 'MINOR',
    burst_pipe: 'BURST',
    illegal_booster: 'BOOSTER',
  };
  const sev = sevMap[severity] || 'BURST';
  const prefix = `TUBIG LEAK ${brgy} ${sev} `;
  const maxLandmark = Math.max(8, 160 - prefix.length);
  const cleanLandmark =
    String(landmark || 'NEAR_MAIN_RD')
      .trim()
      .replace(/\s+/g, ' ')
      .slice(0, maxLandmark) || 'MAIN RD';
  return `${prefix}${cleanLandmark}`.slice(0, 160);
}

export function buildSmsHref(hotline, body) {
  const cleanNumber = String(hotline || '').replace(/[^\d+]/g, '');
  return `sms:${cleanNumber}?body=${encodeURIComponent(String(body || ''))}`;
}

export function parseIncomingSms(rawText, tanks = []) {
  const cleaned = String(rawText || '').trim().replace(/\s+/g, ' ');
  if (!cleaned) {
    return { ok: false, errorKey: 'sms.err.invalidFormat' };
  }

  const parts = cleaned.split(' ');
  const prefix = parts[0]?.toUpperCase();
  const cmd = parts[1]?.toUpperCase();

  if (prefix !== 'TUBIG' || !cmd) {
    return { ok: false, errorKey: 'sms.err.invalidFormat' };
  }

  if (cmd === 'REQ') {
    // TUBIG REQ <BARANGAY_CODE> <PUROK> <ROADSIDE|INTERIOR> <LOW|DRY24H|DRY3D>
    if (parts.length < 6) {
      return { ok: false, errorKey: 'sms.err.invalidArgs' };
    }
    const barangay = fromBarangayCode(parts[2]);
    if (!barangay) {
      return {
        ok: false,
        errorKey: 'sms.err.unknownBarangay',
        errorVars: { code: parts[2].toUpperCase() },
      };
    }
    const purok = expandPurokToken(parts[3]);
    const accessToken = parts[4].toUpperCase();
    const sevToken = parts[5].toUpperCase();

    if (!['ROADSIDE', 'INTERIOR'].includes(accessToken)) {
      return { ok: false, errorKey: 'sms.err.invalidArgs' };
    }
    const sevMap = {
      LOW: 'low_pressure',
      DRY24H: 'dry_24h',
      DRY3D: 'dry_3d',
    };
    if (!sevMap[sevToken]) {
      return { ok: false, errorKey: 'sms.err.invalidArgs' };
    }

    return {
      ok: true,
      command: 'REQ',
      payload: {
        barangay,
        purok,
        accessType: accessToken === 'INTERIOR' ? 'interior' : 'roadside',
        severity: sevMap[sevToken],
      },
    };
  }

  if (cmd === 'TANK') {
    // TUBIG TANK <TANK_ID> <FULL|HALF|EMPTY> PIN<4DIGITS>
    if (parts.length < 5) {
      return { ok: false, errorKey: 'sms.err.invalidArgs' };
    }
    const tankId = parts[2].toUpperCase();
    const tankExists = tanks.some((tk) => tk.id.toUpperCase() === tankId);
    if (!tankExists) {
      return {
        ok: false,
        errorKey: 'sms.err.unknownTank',
        errorVars: { id: tankId },
      };
    }
    const levelToken = parts[3].toUpperCase();
    if (!['FULL', 'HALF', 'EMPTY'].includes(levelToken)) {
      return { ok: false, errorKey: 'sms.err.invalidArgs' };
    }
    const pinToken = parts[4].toUpperCase();
    const pinMatch = pinToken.match(/^PIN(\d{4})$/);
    if (!pinMatch) {
      return { ok: false, errorKey: 'sms.err.missingPin' };
    }

    return {
      ok: true,
      command: 'TANK',
      payload: {
        tankId,
        level: levelToken.toLowerCase(),
        pin: pinMatch[1],
      },
    };
  }

  if (cmd === 'LEAK') {
    // TUBIG LEAK <BARANGAY_CODE> <MINOR|BURST|BOOSTER> <SHORT_LANDMARK>
    if (parts.length < 5) {
      return { ok: false, errorKey: 'sms.err.invalidArgs' };
    }
    const barangay = fromBarangayCode(parts[2]);
    if (!barangay) {
      return {
        ok: false,
        errorKey: 'sms.err.unknownBarangay',
        errorVars: { code: parts[2].toUpperCase() },
      };
    }
    const sevToken = parts[3].toUpperCase();
    const sevMap = {
      MINOR: 'minor_drip',
      BURST: 'burst_pipe',
      BOOSTER: 'illegal_booster',
    };
    if (!sevMap[sevToken]) {
      return { ok: false, errorKey: 'sms.err.invalidArgs' };
    }
    const landmark = parts.slice(4).join(' ').trim();

    return {
      ok: true,
      command: 'LEAK',
      payload: {
        barangay,
        severity: sevMap[sevToken],
        landmark: landmark || `${barangay} main road`,
      },
    };
  }

  return { ok: false, errorKey: 'sms.err.invalidFormat' };
}

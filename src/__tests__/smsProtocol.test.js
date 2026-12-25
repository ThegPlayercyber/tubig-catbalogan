import { describe, expect, it } from 'vitest';
import { createInitialTanks } from '../data/catbaloganData.js';
import {
  SAMPLE_SMS_COMMANDS,
  buildLeakSms,
  buildReqSms,
  buildSmsHref,
  buildTankSms,
  fromBarangayCode,
  parseIncomingSms,
  toBarangayCode,
} from '../utils/smsProtocol.js';

describe('smsProtocol', () => {
  const tanks = createInitialTanks();

  it('builds and parses REQ SMS under 160 chars', () => {
    const sms = buildReqSms({
      barangay: 'Brgy. Salug',
      purok: 'Purok 4',
      accessType: 'interior',
      severity: 'dry_3d',
    });
    expect(sms.length).toBeLessThanOrEqual(160);
    expect(sms).toBe('TUBIG REQ SALUG P4 INTERIOR DRY3D');

    const parsed = parseIncomingSms(sms, tanks);
    expect(parsed).toEqual({
      ok: true,
      command: 'REQ',
      payload: {
        barangay: 'Brgy. Salug',
        purok: 'Purok 4',
        accessType: 'interior',
        severity: 'dry_3d',
      },
    });
  });

  it('builds and parses TANK SMS including sample commands', () => {
    const sms = buildTankSms({
      tankId: 'BRGY-MAULONG-T1',
      level: 'empty',
      pin: '0000',
    });
    expect(sms.length).toBeLessThanOrEqual(160);
    expect(sms).toBe(SAMPLE_SMS_COMMANDS.tank);

    const parsed = parseIncomingSms(sms, tanks);
    expect(parsed).toEqual({
      ok: true,
      command: 'TANK',
      payload: {
        tankId: 'BRGY-MAULONG-T1',
        level: 'empty',
        pin: '0000',
      },
    });

    // Redacted placeholder when demoMode is false (never leaks 0000)
    const redacted = buildTankSms({
      tankId: 'BRGY-MAULONG-T1',
      level: 'empty',
    });
    expect(redacted).toBe('TUBIG TANK BRGY-MAULONG-T1 EMPTY PINXXXX');
    expect(redacted).not.toContain('0000');
  });

  it('builds and parses LEAK SMS while enforcing 160-char ceiling for long landmarks', () => {
    const longLandmark = 'Corner Del Rosario St beside barangay hall covered court '.repeat(5);
    const sms = buildLeakSms({
      barangay: 'Brgy. 9 (Poblacion)',
      severity: 'burst_pipe',
      landmark: longLandmark,
    });
    expect(sms.length).toBeLessThanOrEqual(160);

    const parsed = parseIncomingSms(sms, tanks);
    expect(parsed.ok).toBe(true);
    expect(parsed.command).toBe('LEAK');
    expect(parsed.payload.barangay).toBe('Brgy. 9 (Poblacion)');
    expect(parsed.payload.severity).toBe('burst_pipe');
  });

  it('rejects malformed commands, unknown barangays, unknown tanks, and missing PINs', () => {
    expect(parseIncomingSms('', tanks).ok).toBe(false);
    expect(parseIncomingSms('HELLO WORLD', tanks)).toEqual({
      ok: false,
      errorKey: 'sms.err.invalidFormat',
    });
    expect(parseIncomingSms('TUBIG REQ ATLANTIS P1 ROADSIDE DRY24H', tanks).errorKey).toBe(
      'sms.err.unknownBarangay'
    );
    expect(parseIncomingSms('TUBIG TANK FAKE-T9 EMPTY PIN0000', tanks).errorKey).toBe(
      'sms.err.unknownTank'
    );
    expect(parseIncomingSms('TUBIG TANK BRGY-MAULONG-T1 EMPTY NOPIN', tanks).errorKey).toBe(
      'sms.err.missingPin'
    );
  });

  it('round-trips barangay codes and builds valid sms: href', () => {
    expect(fromBarangayCode(toBarangayCode('Brgy. Muñoz'))).toBe('Brgy. Muñoz');
    expect(fromBarangayCode(toBarangayCode('Brgy. 13'))).toBe('Brgy. 13');
    const href = buildSmsHref('+63917-000-1001', SAMPLE_SMS_COMMANDS.req);
    expect(href).toBe(
      `sms:+639170001001?body=${encodeURIComponent(SAMPLE_SMS_COMMANDS.req)}`
    );
  });
});

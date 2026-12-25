import { describe, expect, it } from 'vitest';
import { TRANSLATIONS, t } from '../data/i18n.js';

describe('i18nParity', () => {
  const enKeys = Object.keys(TRANSLATIONS.en).sort();
  const warKeys = Object.keys(TRANSLATIONS.war).sort();

  it('has 100% key parity between EN and WAR', () => {
    const missingInWar = enKeys.filter((k) => !(k in TRANSLATIONS.war));
    const missingInEn = warKeys.filter((k) => !(k in TRANSLATIONS.en));
    expect(missingInWar, `Missing in WAR: ${missingInWar.join(', ')}`).toEqual([]);
    expect(missingInEn, `Missing in EN: ${missingInEn.join(', ')}`).toEqual([]);
  });

  it('has no leftover Tagalog or developer file-path strings', () => {
    for (const [lang, dict] of Object.entries(TRANSLATIONS)) {
      for (const [key, val] of Object.entries(dict)) {
        expect(val, `${lang}.${key} should not contain Tagalog "Dumating"`).not.toMatch(
          /\bdumating\b/i
        );
        expect(val, `${lang}.${key} should not contain Tagalog "Aksiyon"`).not.toMatch(
          /\baksiyon\b/i
        );
        expect(val, `${lang}.${key} should not leak source file paths`).not.toMatch(
          /src\/data\//i
        );
      }
    }
    for (const [key, val] of Object.entries(TRANSLATIONS.war)) {
      expect(val, `war.${key} should not contain untranslated "(Pause)"`).not.toMatch(
        /\(pause\)/i
      );
    }
    expect(t('war', 'dma.status.turbidity_pause')).toBe('Maluya / Malubog (Pausa)');
  });

  it('includes honest emptyTankQr and Confirm Tank Status keys', () => {
    expect(t('en', 'fair.reasonEmptyTankQr')).toBe('Tank Empty (QR)');
    expect(t('war', 'fair.reasonEmptyTankQr')).toBe('Hubas an Tangke (QR)');
    expect(t('en', 'qr.confirmTankSubmit')).toBe('Confirm Tank Status');
    expect(t('war', 'qr.confirmTankSubmit')).toBe('Kumpirmaha an Tangke');
  });

  it('interpolates placeholders cleanly', () => {
    expect(t('en', 'impact.perDay', { liters: '18,000' })).toBe('18,000 L/day');
    expect(t('war', 'impact.perDay', { liters: '18,000' })).toBe('18,000 L/adlaw');
  });

  it('does not leak "priority queue below" wording', () => {
    expect(TRANSLATIONS.en['disp.unassignedDesc']).not.toMatch(/below/i);
    expect(TRANSLATIONS.war['disp.unassignedDesc']).not.toMatch(/ha ubos/i);
  });

  it('keeps Dispatcher 4-way tab labels compact for 360px and avoids PIN0000 in errors', () => {
    const tabKeys = [
      'disp.tabFleetShort',
      'disp.tabQueueShort',
      'disp.tabTicketsShort',
      'disp.tabImpact',
    ];
    for (const lang of ['en', 'war']) {
      for (const key of tabKeys) {
        const label = t(lang, key);
        expect(label.length, `${lang}.${key}="${label}" too long for 360px 4-tab bar`).toBeLessThanOrEqual(8);
      }
      expect(t(lang, 'sms.err.missingPin')).not.toContain('PIN0000');
    }
  });
});

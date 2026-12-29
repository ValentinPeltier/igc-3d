import { describe, expect, it } from 'vitest';
import { formatSignedNumber, t } from '../src/i18n';

describe('t', () => {
  it('returns the French text of a key', () => {
    expect(t('controls.play')).toBe('Lire');
  });

  it('replaces the parameters', () => {
    expect(t('warnings.skippedLines', { count: 3 })).toBe(
      '3 lignes illisibles ont été ignorées.',
    );
  });
});

describe('formatSignedNumber', () => {
  it('shows an explicit sign and a decimal comma', () => {
    expect(formatSignedNumber(2.4, 1)).toBe('+2,4');
    expect(['−1,1', '-1,1']).toContain(formatSignedNumber(-1.1, 1));
  });
});

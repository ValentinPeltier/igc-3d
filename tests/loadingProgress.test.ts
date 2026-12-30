import { describe, expect, it } from 'vitest';
import { formatPercent, setLanguage } from '../src/i18n';
import { createLoadingProgress } from '../src/loadingProgress';

describe('createLoadingProgress', () => {
  it('adds up the steps up to the whole loading', () => {
    const report = createLoadingProgress();
    expect(report('engine', 1)).toBeCloseTo(0.6);
    expect(report('map', 0.5)).toBeCloseTo(0.75);
    report('map', 1);
    expect(report('glider', 1)).toBeCloseTo(1);
  });

  it('never goes back, nor past a step', () => {
    const report = createLoadingProgress();
    expect(report('map', 0.8)).toBeCloseTo(0.24);
    expect(report('map', 0.2)).toBeCloseTo(0.24);
    expect(report('map', 3)).toBeCloseTo(0.3);
  });
});

describe('formatPercent', () => {
  it('writes a whole percentage in the language of the page', () => {
    setLanguage('en');
    expect(formatPercent(0.999)).toBe('99%');
    setLanguage('fr');
    expect(formatPercent(0.6 + 0.3 + 0.1)).toMatch(/^100\s%$/);
  });
});

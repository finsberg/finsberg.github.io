import { describe, expect, it } from 'vitest';
import { animationAllowed, ap, ecg } from './animations';

describe('action potential shape', () => {
  it('rests at -85 mV', () => {
    expect(ap(0)).toBe(-85);
    expect(ap(0.9)).toBe(-85);
  });
  it('peaks at +40 mV after the upstroke', () => {
    expect(ap(0.03)).toBe(40);
  });
  it('has a plateau', () => {
    expect(ap(0.2)).toBeGreaterThan(-5);
    expect(ap(0.2)).toBeLessThan(15);
  });
  it('stays within physiological range for any phase', () => {
    for (let p = 0; p < 1; p += 0.001) {
      expect(ap(p)).toBeGreaterThanOrEqual(-85);
      expect(ap(p)).toBeLessThanOrEqual(40);
    }
  });
});

describe('animationAllowed', () => {
  it('never animates with reduced motion', () => {
    expect(animationAllowed({ reduced: true, visible: true })).toBe(false);
  });
  it('never animates off-screen', () => {
    expect(animationAllowed({ reduced: false, visible: false })).toBe(false);
  });
  it('animates when visible and motion allowed', () => {
    expect(animationAllowed({ reduced: false, visible: true })).toBe(true);
  });
});

describe('ECG shape', () => {
  const samples = Array.from({ length: 1000 }, (_, i) => ecg(i / 1000));
  it('R peak is the global maximum, near phase 0.25', () => {
    const iMax = samples.indexOf(Math.max(...samples));
    expect(iMax / 1000).toBeGreaterThan(0.23);
    expect(iMax / 1000).toBeLessThan(0.27);
    expect(Math.max(...samples)).toBeCloseTo(1, 1);
  });
  it('has a flat baseline between beats', () => {
    expect(Math.abs(ecg(0.0))).toBeLessThan(0.01);
    expect(Math.abs(ecg(0.85))).toBeLessThan(0.01);
  });
  it('has P and T waves (positive bumps) and an S dip', () => {
    expect(ecg(0.12)).toBeGreaterThan(0.08);
    expect(ecg(0.48)).toBeGreaterThan(0.2);
    expect(Math.min(...samples)).toBeLessThan(-0.15);
  });
});

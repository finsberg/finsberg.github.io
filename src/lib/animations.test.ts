import { describe, expect, it } from 'vitest';
import { animationAllowed, ap } from './animations';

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

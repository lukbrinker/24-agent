import { describe, expect, it } from 'vitest';
import { solve24, formatPlanToInfix } from '../src/solver/solver24.js';

describe('solve24', () => {
  const cases: Array<{ nums: [number, number, number, number] }> = [
    { nums: [5, 5, 11, 11] },
    { nums: [1, 3, 4, 6] },
    { nums: [3, 3, 8, 8] },
    { nums: [1, 1, 1, 8] },
  ];

  for (const { nums } of cases) {
    it(`finds a plan for ${nums.join(',')}`, () => {
      const plan = solve24(nums);
      expect(plan).not.toBeNull();
      if (plan) {
        const expr = formatPlanToInfix(nums, plan);
        expect(typeof expr).toBe('string');
      }
    });
  }
});

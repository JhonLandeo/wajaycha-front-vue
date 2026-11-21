import { describe, it, expect } from 'vitest';
import {
  MEAL_STATUS_OPTIONS,
  badgeVariantFor,
  completeLabelFor,
  completeStatusFor,
} from '@/utils/mealStatus';

describe('meal status helpers', () => {
  it('offers the five states in execution order', () => {
    expect(MEAL_STATUS_OPTIONS.map((option) => option.value)).toEqual([
      'planned',
      'cooked',
      'leftover',
      'ate_out',
      'skipped',
    ]);
  });

  it('completes a recipe as cooked', () => {
    expect(completeStatusFor('recipe')).toBe('cooked');
    expect(completeLabelFor('recipe')).toBe('Cociné');
  });

  it('completes a leftover as leftover', () => {
    expect(completeStatusFor('leftover')).toBe('leftover');
    expect(completeLabelFor('leftover')).toBe('Comí sobras');
  });

  it('completes an eat-out meal as ate out', () => {
    expect(completeStatusFor('eat_out')).toBe('ate_out');
    expect(completeLabelFor('eat_out')).toBe('Comí fuera');
  });

  it('completes a free meal as cooked with its own label', () => {
    expect(completeStatusFor('free')).toBe('cooked');
    expect(completeLabelFor('free')).toBe('Comí');
  });

  it('maps each status to its badge tone', () => {
    expect(badgeVariantFor('cooked')).toBe('success');
    expect(badgeVariantFor('leftover')).toBe('info');
    expect(badgeVariantFor('ate_out')).toBe('warning');
    expect(badgeVariantFor('skipped')).toBe('danger');
    expect(badgeVariantFor('planned')).toBe('neutral');
    expect(badgeVariantFor(null)).toBe('neutral');
  });
});

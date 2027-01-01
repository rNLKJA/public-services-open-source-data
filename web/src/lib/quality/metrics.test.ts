import { describe, it, expect } from 'vitest';
import { assessCompleteness, assessTimeliness, computeCatalogueQuality } from './metrics';

const dataset = {
  id: 'sa-emergency-services-volunteers',
  name: 'Sa Emergency Services Volunteers',
  domains: ['health'],
  licence: 'Creative Commons Attribution 4.0 (CC BY 4.0)',
  temporal_coverage: '2012-2017',
  file_count: 2,
  readme_path: '/original/datasets/sa-emergency-services-volunteers/README.md',
};

describe('assessTimeliness', () => {
  it.each([
    ['2012-2017', { lastYear: 2017, yearsOld: 9, isCurrent: false }],
    ['2015-2024', { lastYear: 2024, yearsOld: 2, isCurrent: false }],
    ['2015-2025', { lastYear: 2025, yearsOld: 1, isCurrent: true }],
    ['2026', { lastYear: 2026, yearsOld: 0, isCurrent: true }],
    // Projections
    ['2016-2041', { lastYear: 2041, yearsOld: 0, isCurrent: true }],
  ])('measures the age of %s in 2026 from its last year', (temporal_coverage, expected) => {
    expect(assessTimeliness({ temporal_coverage }, 2026)).toEqual(expected);
  });

  it.each(['1989 onwards', 'Not stated', undefined])(
    'does not guess a last year for %s',
    (temporal_coverage) => {
      expect(assessTimeliness({ temporal_coverage }, 2026)).toEqual({
        lastYear: null,
        yearsOld: null,
        isCurrent: false,
      });
    }
  );
});

describe('assessCompleteness', () => {
  it('gives a full score when every field is present', () => {
    expect(assessCompleteness(dataset)).toEqual({ score: 1, missingFields: [], fieldCoverage: 1 });
  });

  it('counts coverage that the README does not state as missing', () => {
    const { score, missingFields } = assessCompleteness({
      ...dataset,
      temporal_coverage: 'Not stated',
    });
    expect(missingFields).toEqual(['temporal_coverage']);
    expect(score).toBeCloseTo(5 / 6);
  });
});

describe('computeCatalogueQuality', () => {
  it('counts the current datasets, and those without a last year', () => {
    const datasets = ['2012-2017', '2015-2025', '1989 onwards', 'Not stated'].map(
      (temporal_coverage) => ({ ...dataset, temporal_coverage })
    );
    expect(computeCatalogueQuality(datasets, 2026)).toMatchObject({
      totalDatasets: 4,
      datasetsWithCurrentData: 1,
      datasetsWithoutLastYear: 2,
    });
  });
});

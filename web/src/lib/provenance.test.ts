import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { getCatalogueData } from './catalogue';
import { provenanceGraphs } from './provenance';

const formatDay = (date: string) =>
  new Date(date).toLocaleDateString('en-AU', { dateStyle: 'long', timeZone: 'UTC' });

describe('provenanceGraphs', () => {
  it.each(provenanceGraphs)(
    'agrees with the README and the catalogue for $datasetId',
    ({ datasetId, steps }) => {
      const readme = readFileSync(
        new URL(`../../../original/datasets/${datasetId}/README.md`, import.meta.url),
        'utf8'
      );
      const dataset = getCatalogueData().datasets.find(({ id }) => id === datasetId);
      const source = steps[0];
      const download = steps[1];
      const added = steps[steps.length - 1];

      expect(readme).toContain(`](${source.url})`);
      expect(readme).toContain(`**Retrieved:** ${formatDay(download.date!)}`);
      expect(added.description).toContain(`(${dataset?.temporal_coverage})`);
    }
  );
});

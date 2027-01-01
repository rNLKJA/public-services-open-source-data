import { describe, it, expect } from 'vitest';
import { formatBytes, getCatalogueData, getLicenceBadge } from './catalogue';

describe('formatBytes', () => {
  it('formats 0 bytes', () => {
    expect(formatBytes(0)).toBe('0 B');
  });

  it('formats bytes', () => {
    expect(formatBytes(500)).toBe('500 B');
  });

  it('formats kilobytes', () => {
    expect(formatBytes(1024)).toBe('1 KB');
    expect(formatBytes(1536)).toBe('1.5 KB');
  });

  it('formats megabytes', () => {
    expect(formatBytes(1048576)).toBe('1 MB');
    expect(formatBytes(5242880)).toBe('5 MB');
  });

  it('formats gigabytes', () => {
    expect(formatBytes(1073741824)).toBe('1 GB');
  });
});

describe('getLicenceBadge', () => {
  it('identifies CC BY 4.0', () => {
    const badge = getLicenceBadge('Creative Commons Attribution 4.0 International (CC BY 4.0)');
    expect(badge.short).toBe('CC BY 4.0');
    expect(badge.color).toContain('green');
  });

  it.each([
    // The version is only in the link
    [
      'Creative Commons Attribution (CC BY). `license_url: http://creativecommons.org/licenses/by/4.0`',
      'CC BY 4.0',
    ],
    ['Creative Commons Attribution 3.0 Australia (CC BY 3.0 AU)', 'CC BY 3.0 AU'],
    ['Creative Commons Australia Attribution 3.0 (CC BY 3.0 AU)', 'CC BY 3.0 AU'],
    // A later mention of another version
    ['CC BY 2.5 AU — newer editions at the source are under CC BY 4.0', 'CC BY 2.5 AU'],
    ['CC-BY-4.0, Australian Bureau of Statistics', 'CC BY 4.0'],
    // No version at all
    ['Creative Commons Attribution — see "Licence note" below', 'CC BY (see README)'],
  ])('names the version in "%s"', (licence, short) => {
    expect(getLicenceBadge(licence).short).toBe(short);
    expect(getLicenceBadge(licence).color).toContain('green');
  });

  it.each([
    'CC BY-NC 4.0',
    'CC BY–NC 4.0',
    'CC BY SA 4.0',
    'Creative Commons Attribution-NonCommercial 4.0 International',
    'Creative Commons Attribution Non-Commercial 4.0 International',
    'Creative Commons Attribution NoDerivatives 4.0 International',
    'Creative Commons Attribution-NoDerivs 3.0 Australia (CC BY-ND 3.0 AU)',
    'Creative Commons Attribution ShareAlike 4.0 International',
    'http://creativecommons.org/licenses/by-nc/4.0',
    'CC BY-NC 4.0. An older edition was CC BY 3.0 AU',
  ])('does not mistake "%s" for CC BY', (licence) => {
    expect(getLicenceBadge(licence).short).toBe('Other');
  });

  it('identifies Crown Copyright', () => {
    const badge = getLicenceBadge('Crown Copyright with reuse permissions');
    expect(badge.short).toBe('Crown Copyright');
    expect(badge.color).toContain('blue');
  });

  it('identifies CC0', () => {
    const badge = getLicenceBadge('CC0 1.0 Universal');
    expect(badge.short).toBe('CC0');
    expect(badge.color).toContain('purple');
  });

  it('handles unknown licences', () => {
    const badge = getLicenceBadge('Some other licence');
    expect(badge.short).toBe('Other');
    expect(badge.color).toContain('slate');
  });
});

describe('the published catalogue', () => {
  it.each(getCatalogueData().datasets)('has a licence and coverage for $id', (dataset) => {
    expect(getLicenceBadge(dataset.licence).short).not.toBe('Other');
    expect(dataset.temporal_coverage).toMatch(/^(\d{4}(-\d{4}| onwards)?|Not stated)$/);
  });
});

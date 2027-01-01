import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import AnalysesPage from './page';

const text = renderToStaticMarkup(<AnalysesPage />)
  .replace(/<[^>]+>/g, ' ')
  .replace(/&#x27;/g, "'")
  .replace(/\s+/g, ' ');

describe('the case studies', () => {
  // The expected figures were worked out separately in Python, from the same counts and scores
  it.each([
    // 2,847 offences among 25,403 people, and 3,521 among 119,263
    'Adelaide (CBD) 112.1 per 1,000 pop 112.1 (95% CI: 108.3–116.0)',
    'Port Adelaide Enfield 29.5 per 1,000 pop 29.5 (95% CI: 28.6–30.5)',
    '(112.1 vs 29.5 per 1,000). It is 3.8 times as high',
    'Seen within 4 hours 82.3% (8,234/10,000) 82.3% (95% CI: 81.6–83.1%)',
    '82.3% (95% CI: 81.6–83.1%) of patients were seen within 4 hours',
    // The ten scores in each group
    'Group A (control) 52.3 mean score 52.3 (95% CI: 50.9–53.7)',
    'Group B (intervention) 47.4 mean score 47.4 (95% CI: 46.3–48.5)',
    "Effect size (Cohen's d) 2.87 large",
  ])('says "%s"', (figures) => {
    expect(text).toContain(figures);
  });

  it('gives the difference between the two population totals', () => {
    const [sum, published, difference] = [
      /Sum of LGA estimates ([\d,]+)/,
      /Published SA total ([\d,]+)/,
      /Discrepancy ([\d,]+)/,
    ].map((pattern) => Number(text.match(pattern)![1].replace(/,/g, '')));
    expect(published - sum).toBe(difference);
    expect(text).toContain(`persons (${((100 * difference) / published).toFixed(3)}%)`);
  });
});

import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import AnalysesPage from './page';

const html = renderToStaticMarkup(<AnalysesPage />);
const text = html
  .replace(/<[^>]+>/g, ' ')
  .replace(/&#x27;/g, "'")
  .replace(/\s+/g, ' ');

describe('the case studies', () => {
  // The expected figures were worked out separately in Python, from the same counts and scores
  it.each([
    '2,800 offences among 25,000 residents in Area A, and 3,600 among 120,000 in Area B',
    'Area A 112.0 per 1,000 pop 112.0 (95% CI: 108.2–116.0)',
    'Area B 30.0 per 1,000 pop 30.0 (95% CI: 29.0–31.0)',
    '(112.0 vs 30.0 per 1,000). It is 3.7 times as high',
    'Seen within 4 hours 82.0% (8,200/10,000) 82.0% (95% CI: 81.2–82.7%)',
    '82.0% (95% CI: 81.2–82.7%) of patients were seen within 4 hours',
    // The ten scores in each group
    'With the program 52.3 mean score 52.3 (95% CI: 50.9–53.7)',
    'Without the program 47.4 mean score 47.4 (95% CI: 46.3–48.5)',
    "Effect size (Cohen's d) 2.87 large",
    'The students with the program scored higher: 52.3 against 47.4 on average, a gap of 4.9 points',
  ])('says "%s"', (figures) => {
    expect(text).toContain(figures);
  });

  it('gives the difference between the two population totals', () => {
    const [sum, published, difference] = [
      /Sum of area estimates ([\d,]+)/,
      /Published state total ([\d,]+)/,
      /Discrepancy ([\d,]+)/,
    ].map((pattern) => Number(text.match(pattern)![1].replace(/,/g, '')));
    expect(published - sum).toBe(difference);
    expect(text).toContain(`persons (${((100 * difference) / published).toFixed(3)}%)`);
  });

  it('states an assumption and a limitation in each one', () => {
    const caseStudies = html.split('<section').filter((part) => part.includes('Case Study'));
    expect(caseStudies).toHaveLength(4);
    for (const caseStudy of caseStudies) {
      expect(caseStudy).toContain('<strong>Assumption:</strong>');
      expect(caseStudy).toContain('<strong>Limitation:</strong>');
    }
  });

  it('puts no made-up figure beside the name of a real place or agency', () => {
    expect(text).not.toMatch(/Adelaide|South Australia|\bSA\b|\bABS\b|Australian/);
  });
});

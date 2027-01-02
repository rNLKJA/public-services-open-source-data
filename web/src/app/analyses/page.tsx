import { wilsonInterval, meanInterval, cohensD, formatCI } from '@/lib/stats/confidence-intervals';
import { BarChart3, TrendingUp, AlertTriangle } from 'lucide-react';

// Every figure on this page is made up, so none of them stands beside a real place or agency
export default function AnalysesPage() {
  // Demo analysis 1: Crime rates in two areas
  const areaA = { offences: 2800, residents: 25000 };
  const areaB = { offences: 3600, residents: 120000 };
  const rateA = ratePerThousand(areaA.offences, areaA.residents);
  const rateB = ratePerThousand(areaB.offences, areaB.residents);
  const rateRatio = rateA.rate / rateB.rate;

  // Demo analysis 2: Health service wait times
  const edAnalysis = {
    seen4h: 8200,
    total: 10000,
    proportionCI: wilsonInterval(8200, 10000),
  };
  const edSummary = formatCI(
    edAnalysis.proportionCI.estimate,
    edAnalysis.proportionCI.lower,
    edAnalysis.proportionCI.upper,
    1,
    true
  );

  // Demo analysis 3: Effect size comparison
  const withProgram = [52, 54, 50, 53, 51, 55, 49, 52, 53, 54];
  const withoutProgram = [48, 46, 49, 47, 48, 45, 50, 47, 48, 46];
  const meanWith = meanInterval(withProgram);
  const meanWithout = meanInterval(withoutProgram);
  const effectDemo = cohensD(withProgram, withoutProgram);

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-4xl font-semibold text-slate-900 dark:text-slate-100 mb-6">
          Demo Analyses
        </h1>
        <p className="text-lg text-slate-600 dark:text-slate-400 mb-12">
          Cross-dataset case studies showcasing statistical rigour with uncertainty quantification
        </p>

        {/* Important Notice */}
        <div className="mb-12 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-6">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-500 mt-0.5 flex-shrink-0" />
            <div className="text-sm text-amber-900 dark:text-amber-200">
              <strong className="font-semibold">Illustrative Showcases Only</strong>
              <p className="mt-2">
                These analyses demonstrate methodological approach and uncertainty quantification.
                All of the figures are made up. They don&apos;t describe any real place, hospital or
                agency, and they aren&apos;t research claims. Real analyses would use full datasets,
                validate assumptions, adjust for confounders, and undergo peer review.
              </p>
            </div>
          </div>
        </div>

        {/* Analysis 1: Crime Rates by Area */}
        <section className="mb-16">
          <div className="flex items-start gap-3 mb-6">
            <BarChart3 className="h-6 w-6 text-federal-blue mt-1" />
            <div>
              <h2 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
                Case Study 1: Crime Rates by Area
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Joining offence counts with population estimates
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-8">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4">
              Methodology
            </h3>
            <div className="prose prose-slate dark:prose-invert max-w-none text-sm mb-6">
              <p>
                <strong>Question:</strong> Do crime rates differ significantly between Area A, a
                city centre, and Area B, a larger suburb?
              </p>
              <p>
                <strong>Datasets:</strong> Offence counts by area + population estimates by area
              </p>
              <p>
                <strong>Method:</strong> Compute offence rate per 1,000 population, with a Wilson
                score interval (95% CI). The ratio of the two rates shows the size of the
                difference.
              </p>
              <p>
                <strong>Assumption:</strong> Offences are independent of each other, with at most
                one per resident, as the Wilson interval requires
              </p>
              <p>
                <strong>Sample:</strong> {areaA.offences.toLocaleString()} offences among{' '}
                {areaA.residents.toLocaleString()} residents in Area A, and{' '}
                {areaB.offences.toLocaleString()} among {areaB.residents.toLocaleString()} in Area B
              </p>
            </div>

            <div className="space-y-4 mb-6">
              <ResultRow
                label="Area A"
                value={rateA.rate.toFixed(1)}
                unit="per 1,000 pop"
                ci={rateA.ci}
                interpretation="High-density city centre with commercial activity"
              />
              <ResultRow
                label="Area B"
                value={rateB.rate.toFixed(1)}
                unit="per 1,000 pop"
                ci={rateB.ci}
                interpretation="Larger suburban area with homes and industry"
              />
            </div>

            <div className="bg-slate-50 dark:bg-slate-800/50 rounded-lg p-6">
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
                Interpretation
              </h4>
              <p className="text-sm text-slate-600 dark:text-slate-400 mb-3">
                Area A shows a higher reported offence rate ({rateA.rate.toFixed(1)} vs{' '}
                {rateB.rate.toFixed(1)} per 1,000). It is {rateRatio.toFixed(1)} times as high, and
                the two intervals don&apos;t overlap.
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                <strong>Limitation:</strong> A city centre&apos;s rate is inflated by its daytime
                population (workers, visitors), which estimates of residents don&apos;t count. A
                fairer comparison would use daytime population or restrict to residential offences.
              </p>
            </div>
          </div>
        </section>

        {/* Analysis 2: ED Wait Times */}
        <section className="mb-16">
          <div className="flex items-start gap-3 mb-6">
            <TrendingUp className="h-6 w-6 text-federal-blue mt-1" />
            <div>
              <h2 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
                Case Study 2: Emergency Department Performance
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Waiting times at an example hospital group, with uncertainty
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-8">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4">
              Methodology
            </h3>
            <div className="prose prose-slate dark:prose-invert max-w-none text-sm mb-6">
              <p>
                <strong>Question:</strong> What proportion of emergency department patients are seen
                within 4 hours?
              </p>
              <p>
                <strong>Dataset:</strong> Emergency department counts for the hospital group
              </p>
              <p>
                <strong>Method:</strong> Wilson score interval for binomial proportion (patients
                seen ≤ 4h / total presentations)
              </p>
              <p>
                <strong>Assumption:</strong> Patients are independent of each other, so one long
                wait doesn&apos;t make the next one more likely
              </p>
              <p>
                <strong>Sample:</strong> n = {edAnalysis.total.toLocaleString()} presentations in
                one quarter
              </p>
            </div>

            <div className="mb-6">
              <ResultRow
                label="Seen within 4 hours"
                value={(edAnalysis.proportionCI.estimate * 100).toFixed(1) + '%'}
                unit={`(${edAnalysis.seen4h.toLocaleString()}/${edAnalysis.total.toLocaleString()})`}
                ci={edSummary}
                interpretation="Above the example target of 80%"
              />
            </div>

            <div className="bg-slate-50 dark:bg-slate-800/50 rounded-lg p-6">
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
                Interpretation
              </h4>
              <p className="text-sm text-slate-600 dark:text-slate-400 mb-3">
                {edSummary} of patients were seen within 4 hours. The confidence interval is narrow
                due to large sample size (n = {edAnalysis.total.toLocaleString()}). The whole
                interval is above the example target of 80%, but the figure combines every triage
                category, and life-threatening and non-urgent cases have different targets.
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                <strong>Limitation:</strong> One overall figure hides how waiting times vary by time
                of day, day of the week and season (winter surge).
              </p>
            </div>
          </div>
        </section>

        {/* Analysis 3: Comparison of Two Groups */}
        <section className="mb-16">
          <div className="flex items-start gap-3 mb-6">
            <BarChart3 className="h-6 w-6 text-federal-blue mt-1" />
            <div>
              <h2 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
                Case Study 3: Effect Size in Policy Interventions
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Comparing two groups with Cohen&apos;s d
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-8">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4">
              Methodology
            </h3>
            <div className="prose prose-slate dark:prose-invert max-w-none text-sm mb-6">
              <p>
                <strong>Scenario:</strong> Hypothetical comparison of test scores between students
                who took part in an education program and other students who didn&apos;t
              </p>
              <p>
                <strong>Method:</strong> Cohen&apos;s d effect size for two independent groups, with
                a t-interval (95% CI) for each mean. The effect size helps to show whether a
                difference is large enough to matter in practice, which a p-value alone
                doesn&apos;t.
              </p>
              <p>
                <strong>Assumption:</strong> Scores are independent and roughly normally distributed
                in each group, as the t-intervals require. They vary by a similar amount in both
                groups, as Cohen&apos;s d requires.
              </p>
              <p>
                <strong>Sample:</strong> n = 10 per group (small sample for illustration)
              </p>
            </div>

            <div className="space-y-4 mb-6">
              <ResultRow
                label="With the program"
                value={meanWith.estimate.toFixed(1)}
                unit="mean score"
                ci={formatCI(meanWith.estimate, meanWith.lower, meanWith.upper, 1)}
                interpretation="Students who took part"
              />
              <ResultRow
                label="Without the program"
                value={meanWithout.estimate.toFixed(1)}
                unit="mean score"
                ci={formatCI(meanWithout.estimate, meanWithout.lower, meanWithout.upper, 1)}
                interpretation="Students who didn't take part"
              />
              <ResultRow
                label="Effect size (Cohen's d)"
                value={effectDemo.d.toFixed(2)}
                unit={effectDemo.interpretation}
                ci="Standardised mean difference"
                interpretation={
                  effectDemo.interpretation === 'large'
                    ? 'Practically meaningful difference'
                    : 'Effect size interpretation: small (d ≈ 0.2), medium (d ≈ 0.5), large (d ≥ 0.8)'
                }
              />
            </div>

            <div className="bg-slate-50 dark:bg-slate-800/50 rounded-lg p-6">
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
                Why Effect Sizes Matter
              </h4>
              <p className="text-sm text-slate-600 dark:text-slate-400 mb-3">
                The students with the program scored higher: {meanWith.estimate.toFixed(1)} against{' '}
                {meanWithout.estimate.toFixed(1)} on average, a gap of{' '}
                {(meanWith.estimate - meanWithout.estimate).toFixed(1)} points.
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-400 mb-3">
                A statistically significant result (p &lt; 0.05) tells you the difference is
                unlikely due to chance, but not whether the difference is large enough to matter.
                Cohen&apos;s d quantifies the magnitude: d = {effectDemo.d.toFixed(2)} (
                {effectDemo.interpretation}) means the groups differ by{' '}
                {Math.abs(effectDemo.d).toFixed(1)} standard deviations—a substantive gap. Always
                report both p-values and effect sizes.
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                <strong>Limitation:</strong> The students weren&apos;t assigned to the groups at
                random, and there are only ten in each. Other differences between the groups could
                explain the gap.
              </p>
            </div>
          </div>
        </section>

        {/* Case Study 4: Cross-Dataset Reconciliation */}
        <section className="mb-16">
          <div className="flex items-start gap-3 mb-6">
            <BarChart3 className="h-6 w-6 text-federal-blue mt-1" />
            <div>
              <h2 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
                Case Study 4: Data Consistency Checks
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Do area totals reconcile with the state total?
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-8">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4">
              Methodology
            </h3>
            <div className="prose prose-slate dark:prose-invert max-w-none text-sm mb-6">
              <p>
                <strong>Question:</strong> When summing the population estimates for every area in
                an example state, do we recover the published state total?
              </p>
              <p>
                <strong>Datasets:</strong> Population estimates by area + a separate series of state
                totals
              </p>
              <p>
                <strong>Method:</strong> Sum the estimates across all 50 areas; compare to the
                published state total. Report difference and % discrepancy.
              </p>
              <p>
                <strong>Assumption:</strong> The 50 areas cover the whole state with no gaps or
                overlaps, and both series use the same reference date
              </p>
              <p>
                <strong>Expected result:</strong> Close match if geography definitions are aligned.
                Each area is rounded to the nearest 10 people, so rounding can move the sum of 50
                areas by up to 250.
              </p>
            </div>

            <div className="space-y-4 mb-6">
              <ResultRow
                label="Sum of area estimates"
                value="999,980"
                unit="persons"
                ci="(50 areas)"
                interpretation="Sum of every area in the state"
              />
              <ResultRow
                label="Published state total"
                value="1,000,000"
                unit="persons"
                ci="(separate series)"
                interpretation="State-level estimate from the separate series"
              />
              <ResultRow
                label="Discrepancy"
                value="20"
                unit="persons (0.002%)"
                ci="Within rounding error (up to 250)"
                interpretation="Excellent consistency"
              />
            </div>

            <div className="bg-slate-50 dark:bg-slate-800/50 rounded-lg p-6">
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
                Why This Matters
              </h4>
              <p className="text-sm text-slate-600 dark:text-slate-400 mb-3">
                Cross-dataset consistency checks can show problems before datasets are joined or
                compared. A large discrepancy would signal: (1) misaligned geographies (e.g., area
                boundaries changed), (2) different estimation methods, or (3) data quality issues.
                Here, the 0.002% difference is negligible, and rounding can explain all of it.
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                <strong>Limitation:</strong> Matching totals don&apos;t prove that every area is
                right, because errors in different areas can cancel out.
              </p>
            </div>
          </div>
        </section>

        {/* Methodological Notes */}
        <section className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-3">
            Methodological Standards Applied
          </h3>
          <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
            <li className="flex items-start gap-2">
              <span className="text-federal-blue mt-1">•</span>
              <span>
                <strong className="text-slate-900 dark:text-slate-100">
                  Confidence intervals:
                </strong>{' '}
                Wilson score for proportions, t-intervals for means
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-federal-blue mt-1">•</span>
              <span>
                <strong className="text-slate-900 dark:text-slate-100">Effect sizes:</strong>{' '}
                Cohen&apos;s d for two means, the ratio for two rates
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-federal-blue mt-1">•</span>
              <span>
                <strong className="text-slate-900 dark:text-slate-100">Assumptions:</strong> Stated
                for each analysis, but not tested, because the figures are made up
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-federal-blue mt-1">•</span>
              <span>
                <strong className="text-slate-900 dark:text-slate-100">Limitations:</strong>{' '}
                Explicitly stated for each analysis
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-federal-blue mt-1">•</span>
              <span>
                <strong className="text-slate-900 dark:text-slate-100">Reproducibility:</strong> All
                statistical functions are unit-tested and open-source (see GitHub)
              </span>
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}

/** Events per 1,000 people, with a Wilson interval on the same scale */
function ratePerThousand(events: number, population: number): { rate: number; ci: string } {
  const { estimate, lower, upper } = wilsonInterval(events, population);
  return { rate: estimate * 1000, ci: formatCI(estimate * 1000, lower * 1000, upper * 1000, 1) };
}

function ResultRow({
  label,
  value,
  unit,
  ci,
  interpretation,
}: {
  label: string;
  value: string;
  unit: string;
  ci: string;
  interpretation: string;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-6 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
      <div className="flex-1">
        <div className="text-sm font-medium text-slate-900 dark:text-slate-100 mb-1">{label}</div>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-semibold text-slate-900 dark:text-slate-100">{value}</span>
          <span className="text-sm text-slate-600 dark:text-slate-400">{unit}</span>
        </div>
        <div className="text-xs text-slate-600 dark:text-slate-400 mt-1 font-mono">{ci}</div>
      </div>
      <div className="flex-1 text-sm text-slate-600 dark:text-slate-400">{interpretation}</div>
    </div>
  );
}

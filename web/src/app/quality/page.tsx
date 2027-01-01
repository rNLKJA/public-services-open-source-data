import { getCatalogueData } from '@/lib/catalogue';
import {
  computeCatalogueQuality,
  assessCompleteness,
  assessTimeliness,
} from '@/lib/quality/metrics';
import { BarChart3, CheckCircle2, Clock, FileText } from 'lucide-react';
import { formatCI, bootstrapInterval } from '@/lib/stats/confidence-intervals';

function mean(values: number[]): number {
  return values.reduce((sum, val) => sum + val, 0) / values.length;
}

export default function QualityPage() {
  const catalogueData = getCatalogueData();
  // Measure timeliness from the year in which the catalogue was generated
  const referenceYear = Number(catalogueData.generated.slice(0, 4));

  const qualityMetrics = computeCatalogueQuality(catalogueData.datasets, referenceYear);

  // Sort datasets by completeness score
  const datasetQuality = catalogueData.datasets.map((dataset) => {
    const completeness = assessCompleteness(dataset);
    const timeliness = assessTimeliness(dataset, referenceYear);
    return {
      id: dataset.id,
      name: dataset.name,
      completeness,
      timeliness,
    };
  });

  const sortedByCompleteness = [...datasetQuality].sort(
    (a, b) => b.completeness.score - a.completeness.score
  );
  const completeCount = datasetQuality.filter((d) => d.completeness.score === 1).length;

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-4xl font-semibold text-slate-900 dark:text-slate-100 mb-6">
          Data Quality Dashboard
        </h1>
        <p className="text-lg text-slate-600 dark:text-slate-400 mb-12">
          Quality metrics across the catalogue: completeness, timeliness, and documentation
        </p>

        {/* Aggregate Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          <MetricCard
            icon={<BarChart3 className="h-6 w-6" />}
            label="Total Datasets"
            value={qualityMetrics.totalDatasets.toString()}
            description="Curated July 2026"
          />
          <MetricCard
            icon={<CheckCircle2 className="h-6 w-6" />}
            label="Avg Completeness"
            value={(qualityMetrics.avgCompletenessScore * 100).toFixed(1) + '%'}
            description="Metadata field coverage"
          />
          <MetricCard
            icon={<Clock className="h-6 w-6" />}
            label="Current Data"
            value={`${qualityMetrics.datasetsWithCurrentData}/${qualityMetrics.totalDatasets}`}
            description={`Covers ${referenceYear - 1} or later`}
          />
          <MetricCard
            icon={<FileText className="h-6 w-6" />}
            label="Avg Documentation"
            value={(qualityMetrics.avgDocScore * 100).toFixed(1) + '%'}
            description="README and licence recorded"
          />
        </div>

        {/* Detailed Explanation */}
        <section className="mb-12 bg-slate-50 dark:bg-slate-900/50 rounded-lg p-6">
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-4">
            Quality Dimensions
          </h2>
          <div className="space-y-4 text-sm text-slate-600 dark:text-slate-400">
            <div>
              <strong className="text-slate-900 dark:text-slate-100">Completeness:</strong>{' '}
              Proportion of expected metadata fields present (name, domains, licence, temporal
              coverage, file count, README path). Deductions applied for empty domains or missing
              licence text. Temporal coverage is missing where the README doesn&apos;t state it.
            </div>
            <div>
              <strong className="text-slate-900 dark:text-slate-100">Timeliness:</strong> The last
              year that the data covers, according to the README. Datasets with data from{' '}
              {referenceYear - 1} or later are considered &quot;current&quot;, because this
              catalogue was generated in {referenceYear}. {qualityMetrics.datasetsWithoutLastYear}{' '}
              datasets don&apos;t state a last year, so they aren&apos;t counted as current.
            </div>
            <div>
              <strong className="text-slate-900 dark:text-slate-100">Documentation:</strong> Whether
              the catalogue records a README and a licence. The README&apos;s content isn&apos;t
              checked.
            </div>
          </div>
        </section>

        {/* Completeness by dataset */}
        <section className="mb-12">
          <h2 className="text-2xl font-semibold text-slate-900 dark:text-slate-100 mb-3">
            Completeness by Dataset
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
            {completeCount} of {qualityMetrics.totalDatasets} datasets have every metadata field.
            The first 10 of them are listed here, in alphabetical order.
          </p>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
            <table className="w-full">
              <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Dataset
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Completeness
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Timeliness
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Covers Until
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {sortedByCompleteness.slice(0, 10).map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="px-6 py-4 text-sm text-slate-900 dark:text-slate-100">
                      {item.name}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 max-w-[100px] h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-green-500"
                            style={{ width: `${item.completeness.score * 100}%` }}
                          />
                        </div>
                        <span className="text-sm text-slate-600 dark:text-slate-400 font-mono">
                          {(item.completeness.score * 100).toFixed(0)}%
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {item.timeliness.yearsOld === null ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300">
                          Unknown
                        </span>
                      ) : item.timeliness.isCurrent ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">
                          Current
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400">
                          {item.timeliness.yearsOld}y old
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-400 font-mono">
                      {item.timeliness.lastYear ?? 'Not stated'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Statistical Note */}
        <section className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-3">
            Statistical Note
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
            Quality metrics are computed from catalogue metadata only (not the underlying data
            files). Completeness scores reflect metadata coverage; they do not validate data
            accuracy or field-level completeness within files.
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Sample size: n = {qualityMetrics.totalDatasets} datasets. Average completeness score:{' '}
            <span className="font-mono">
              {(() => {
                const completenessScores = catalogueData.datasets.map(
                  (d) => assessCompleteness(d).score
                );
                const ci = bootstrapInterval(completenessScores, mean, 0.95, 10000, 20260710);
                return formatCI(ci.estimate, ci.lower, ci.upper, 2, true);
              })()}
            </span>{' '}
            (95% CI via bootstrap with 10,000 resamples, seed 20260710).
          </p>
        </section>
      </div>
    </div>
  );
}

function MetricCard({
  icon,
  label,
  value,
  description,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  description: string;
}) {
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6">
      <div className="flex items-start gap-3 mb-3">
        <div className="p-2 rounded-lg bg-federal-blue/10 dark:bg-federal-blue/20 text-federal-blue">
          {icon}
        </div>
        <div className="flex-1">
          <div className="text-sm text-slate-600 dark:text-slate-400 mb-1">{label}</div>
          <div className="text-2xl font-semibold text-slate-900 dark:text-slate-100">{value}</div>
        </div>
      </div>
      <div className="text-xs text-slate-500 dark:text-slate-400">{description}</div>
    </div>
  );
}

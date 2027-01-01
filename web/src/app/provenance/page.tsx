import { Database, ExternalLink } from 'lucide-react';
import { provenanceGraphs, type DatasetProvenance } from '@/lib/provenance';

export default function ProvenancePage() {
  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-4xl font-semibold text-slate-900 dark:text-slate-100 mb-6">
          Data Provenance
        </h1>
        <p className="text-lg text-slate-600 dark:text-slate-400 mb-12">
          Lineage graphs showing how key datasets flow from source to this catalogue
        </p>

        {/* Introduction */}
        <section className="mb-12 prose prose-slate dark:prose-invert max-w-none">
          <p>
            Every dataset in this catalogue has a documented lineage: from official government
            source → retrieval → documentation → publication here. This page visualises the
            provenance chain for 5 representative datasets across different domains and agencies.
            The details come from each dataset&apos;s README, and the last date is the day its
            folder was added to the repository.
          </p>
        </section>

        {/* Provenance Graphs */}
        <div className="space-y-12">
          {provenanceGraphs.map((graph) => (
            <ProvenanceGraph key={graph.datasetId} {...graph} />
          ))}
        </div>

        {/* Attribution Chains */}
        <section className="mt-12 bg-slate-50 dark:bg-slate-900/50 rounded-lg p-6">
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-4">
            Attribution Requirements
          </h2>
          <div className="prose prose-slate dark:prose-invert max-w-none text-sm">
            <p>
              LICENSE-DATA.md in the repository says how to credit most of the sources. General
              patterns:
            </p>
            <ul>
              <li>
                <strong>ABS data (CC BY 4.0):</strong> &quot;Source: Australian Bureau of
                Statistics&quot; for unmodified data; &quot;Based on Australian Bureau of Statistics
                data&quot; for reshaped/derived data
              </li>
              <li>
                <strong>AIHW data (CC BY 4.0):</strong> &quot;Source: Australian Institute of Health
                and Welfare&quot; / &quot;Based on Australian Institute of Health and Welfare
                material&quot;
              </li>
              <li>
                <strong>SA Government (CC BY 4.0 or CC BY 3.0 AU):</strong> &quot;Source: [Agency
                Name]&quot; or as specified in the agency&apos;s copyright statement
              </li>
              <li>
                <strong>Productivity Commission (CC BY 4.0):</strong> &quot;Source: Productivity
                Commission, Report on Government Services [Year]&quot;
              </li>
            </ul>
            <p>
              This catalogue&apos;s metadata and curation are released under CC0 1.0 Universal
              (public domain). The datasets themselves retain their original licences—see individual
              README files.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}

function ProvenanceGraph({ title, datasetId, steps }: DatasetProvenance) {
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-8">
      <div className="flex items-start gap-3 mb-6">
        <Database className="h-6 w-6 text-federal-blue mt-1" />
        <div>
          <h2 className="text-2xl font-semibold text-slate-900 dark:text-slate-100 mb-1">
            {title}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 font-mono">{datasetId}</p>
        </div>
      </div>

      <div className="space-y-6">
        {steps.map((step, index) => (
          <div key={index} className="flex gap-6">
            {/* Timeline indicator */}
            <div className="flex flex-col items-center">
              <div className="w-10 h-10 rounded-full bg-federal-blue/10 dark:bg-federal-blue/20 flex items-center justify-center flex-shrink-0">
                <span className="text-federal-blue font-semibold text-sm">{index + 1}</span>
              </div>
              {index < steps.length - 1 && (
                <div className="w-0.5 flex-1 bg-slate-200 dark:bg-slate-700 mt-2 mb-2 min-h-[40px]" />
              )}
            </div>

            {/* Step content */}
            <div className="flex-1 pb-6">
              <div className="flex items-start justify-between gap-4 mb-2">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  {step.label}
                  {step.url && (
                    <a
                      href={step.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-2 inline-flex items-center text-federal-blue hover:underline text-sm font-normal"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                </h3>
                {step.date && (
                  <span className="text-sm text-slate-500 dark:text-slate-400 font-mono whitespace-nowrap">
                    {step.date}
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400">{step.description}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

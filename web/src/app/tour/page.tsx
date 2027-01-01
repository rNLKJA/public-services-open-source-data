import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Tour - SA & AU Open Data Atlas',
  description:
    'Three short recordings show how to browse the catalogue, read the case studies and trace where the data comes from.',
};

export default function TourPage() {
  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12 max-w-5xl">
      <h1 className="text-4xl font-semibold text-slate-900 dark:text-slate-100 mb-4">
        Platform Tour
      </h1>
      <p className="text-lg text-slate-600 dark:text-slate-400 mb-12">
        Three short recordings show how to browse the catalogue, read the case studies and trace
        where the data comes from.
      </p>

      <div className="space-y-12">
        <Recording
          title="1. Explore the Catalogue"
          video="/showcase/workflow-1-explore-catalogue.mp4"
          poster="/showcase/workflow-1-poster.jpg"
          steps={[
            {
              label: 'Open the catalogue',
              text: 'See every dataset in one table, with its licence, the years it covers and how many files it has',
            },
            {
              label: 'Filter or search',
              text: 'Narrow the list by domain or licence, or search it by name',
            },
            {
              label: 'Follow the link',
              text: 'Each row links to the dataset’s folder on GitHub, which holds its documentation and any data files kept there',
            },
          ]}
          transcript="This recording opens the catalogue, filters it by domain, searches it by name and points out the link from a dataset to its folder on GitHub."
        />

        <Recording
          title="2. Read the Case Studies"
          video="/showcase/workflow-2-quickstart-gallery.mp4"
          poster="/showcase/workflow-2-poster.jpg"
          steps={[
            {
              label: 'Open Analyses',
              text: 'Four written case studies cover crime rates, emergency department waits, effect sizes and population totals',
            },
            {
              label: 'Check the notice',
              text: 'The figures are synthetic or simplified, so they are examples and not findings',
            },
            {
              label: 'Read one through',
              text: 'Each sets out its method, its example results and what they mean',
            },
          ]}
          transcript="This recording opens the four case studies, points out the notice about example data and reads through the second one, from its method to its interpretation."
        />

        <Recording
          title="3. Trace the Data"
          video="/showcase/workflow-3-join-datasets.mp4"
          poster="/showcase/workflow-3-poster.jpg"
          steps={[
            {
              label: 'See two datasets compared',
              text: 'Case study 4 checks local population totals against the state total, using example figures',
            },
            {
              label: 'Open the provenance graphs',
              text: 'The Methods page links to five graphs that outline the steps from a source to this catalogue',
            },
            {
              label: 'Read the methods',
              text: 'They explain how datasets are chosen and how their documentation is assessed',
            },
          ]}
          transcript="This recording goes from case study 4 to the provenance graphs, and then to the Methods page."
        />
      </div>
    </div>
  );
}

function Recording({
  title,
  video,
  poster,
  steps,
  transcript,
}: {
  title: string;
  video: string;
  poster: string;
  steps: Array<{ label: string; text: string }>;
  transcript: string;
}) {
  return (
    <section>
      <h2 className="text-2xl font-semibold text-slate-900 dark:text-slate-100 mb-4">{title}</h2>
      <div className="aspect-video bg-slate-100 dark:bg-slate-900 rounded-lg overflow-hidden mb-4">
        <video
          controls
          muted
          playsInline
          preload="metadata"
          poster={poster}
          className="w-full h-full"
        >
          <source src={video} type="video/mp4" />
          Your browser does not support the video tag.
        </video>
      </div>
      <ol className="list-decimal list-inside space-y-2 text-slate-600 dark:text-slate-400">
        {steps.map((step) => (
          <li key={step.label}>
            <strong className="text-slate-900 dark:text-slate-100">{step.label}:</strong>{' '}
            {step.text}
          </li>
        ))}
      </ol>
      <p className="text-sm text-slate-600 dark:text-slate-400 mt-4">
        <strong>Transcript:</strong> {transcript}
      </p>
    </section>
  );
}

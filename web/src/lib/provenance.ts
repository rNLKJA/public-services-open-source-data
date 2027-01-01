export interface ProvenanceStep {
  label: string;
  description: string;
  url?: string;
  /** YYYY-MM-DD, only where the README or the commit history gives the day */
  date?: string;
}

export interface DatasetProvenance {
  title: string;
  datasetId: string;
  steps: ProvenanceStep[];
}

/**
 * The details come from each dataset's README. The last date is the day on which the dataset's
 * folder was first committed.
 */
export const provenanceGraphs: DatasetProvenance[] = [
  {
    title: 'SA Crime Statistics',
    datasetId: 'sa-crime-statistics',
    steps: [
      {
        label: 'South Australia Police',
        url: 'https://data.sa.gov.au/data/dataset/crime-statistics',
        description:
          'The official source, published on data.sa.gov.au. One series counts reported offences by date, suburb, postcode and type. The other counts those related to family and domestic abuse, by quarter and postcode.',
      },
      {
        label: 'Download',
        description:
          '32 files were downloaded, one for each financial year in each series. The originals are kept in the raw folder.',
        date: '2026-07-07',
      },
      {
        label: 'Licence Check',
        description: "CC BY 4.0, as confirmed in the dataset's record on data.sa.gov.au.",
      },
      {
        label: 'Preparation',
        description:
          'The yearly files were merged, and dates and column names were given one format.',
      },
      {
        label: 'Added to the Repository',
        description:
          'The README gives the fields, the known limitations and the years covered (2010-2026).',
        date: '2026-07-07',
      },
    ],
  },
  {
    title: 'ABS Population Estimates',
    datasetId: 'au-regional-population-estimates',
    steps: [
      {
        label: 'Australian Bureau of Statistics',
        url: 'https://www.abs.gov.au/statistics/people/population/regional-population/latest-release',
        description:
          'The official source. Its Regional population release for 2024-25 estimates how many people live in each Local Government Area.',
      },
      {
        label: 'Download',
        description:
          'Three Excel workbooks were downloaded. The originals are kept in the raw folder.',
        date: '2026-07-08',
      },
      {
        label: 'Licence Check',
        description: 'CC BY 4.0, as confirmed on the ABS copyright page.',
      },
      {
        label: 'Preparation',
        description:
          'Four tables from the workbooks were reshaped into CSV files. No figure was recalculated.',
      },
      {
        label: 'Added to the Repository',
        description:
          'The README gives the fields, the known limitations and the years covered (2001-2025).',
        date: '2026-07-08',
      },
    ],
  },
  {
    title: 'SA Health Emergency Department Performance',
    datasetId: 'sa-health-ed-performance',
    steps: [
      {
        label: 'SA Health',
        url: 'https://data.sa.gov.au/data/dataset/sa-health-emergency-department-median-waiting-times-in-minutes',
        description:
          'The official source, published on data.sa.gov.au as two datasets. One gives median waiting times, and the other gives the share of visits that lasted four hours or less.',
      },
      {
        label: 'Download',
        description:
          'Two CSV files were downloaded. They are kept in the raw folder without any change.',
        date: '2026-07-06',
      },
      {
        label: 'Licence Check',
        description: 'CC BY 4.0, as confirmed on the page of each dataset.',
      },
      {
        label: 'Added to the Repository',
        description:
          'The README gives the fields, the known limitation and the years covered (2007-2018). The source has not added any data since then.',
        date: '2026-07-06',
      },
    ],
  },
  {
    title: 'AIHW Specialist Homelessness Services',
    datasetId: 'au-specialist-homelessness-services',
    steps: [
      {
        label: 'Australian Institute of Health and Welfare',
        url: 'https://www.aihw.gov.au/reports/homelessness-services/specialist-homelessness-services-annual-report/data',
        description:
          'The official source. Its historical tables count clients and support periods, in most cases for each state and territory.',
      },
      {
        label: 'Download',
        description: 'One Excel workbook was downloaded. The original is kept in the raw folder.',
        date: '2026-07-08',
      },
      {
        label: 'Licence Check',
        description:
          'CC BY 4.0, as confirmed on the AIHW copyright page. The README also says how to credit AIHW.',
      },
      {
        label: 'Preparation',
        description:
          'The 15 tables were converted to CSV files, and one more file combines them. No figure was recalculated.',
      },
      {
        label: 'Added to the Repository',
        description:
          'The README gives the fields, the known limitations and the years covered (2011-2025).',
        date: '2026-07-08',
      },
    ],
  },
  {
    title: 'Productivity Commission ROGS',
    datasetId: 'au-ambulance-services-performance',
    steps: [
      {
        label: 'Productivity Commission',
        url: 'https://www.pc.gov.au/ongoing/report-on-government-services/health/ambulance-services',
        description:
          'The official source. The ambulance services section of the Report on Government Services 2026 has figures for every state and territory.',
      },
      {
        label: 'Download',
        description:
          'An Excel workbook and its companion CSV file were downloaded. The originals are kept in the raw folder.',
        date: '2026-07-07',
      },
      {
        label: 'Licence Check',
        description: "CC BY 4.0, as confirmed on the Productivity Commission's copyright page.",
      },
      {
        label: 'Preparation',
        description:
          'The 12 tables were reshaped into CSV files, with a separate file for South Australia. No figure was recalculated.',
      },
      {
        label: 'Added to the Repository',
        description:
          'The README gives the fields, the known limitations and the years covered (2015-2025).',
        date: '2026-07-07',
      },
    ],
  },
];

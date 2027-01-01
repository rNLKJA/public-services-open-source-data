import catalogueData from '../../public/data/catalogue.json';

export interface Dataset {
  id: string;
  name: string;
  domains: string[];
  licence: string;
  temporal_coverage: string;
  file_count: number;
  size_bytes: number;
  readme_path: string;
}

export interface Domain {
  id: string;
  name: string;
}

export interface CatalogueData {
  generated: string;
  dataset_count: number;
  domains: Domain[];
  datasets: Dataset[];
}

export function getCatalogueData(): CatalogueData {
  return catalogueData as CatalogueData;
}

/** Link to the catalogue, or to one domain in it. The catalogue page reads the domain from the address. */
export function getCatalogueHref(domainId?: string): string {
  return domainId ? `/catalogue?domain=${domainId}` : '/catalogue';
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${Math.round((bytes / Math.pow(k, i)) * 10) / 10} ${sizes[i]}`;
}

/**
 * Name the Creative Commons Attribution licence in a README's licence line, such as "CC BY 3.0 AU".
 * Some lines mention another licence further on, so the first one counts.
 */
function getAttributionLicence(licence: string): string | undefined {
  const mention = licence.match(
    /(?:CC[ -]BY|Creative Commons (?:Australia )?Attribution|creativecommons\.org\/licenses\/by)([\s–-]*(?:N[CD]|SA|Non[ -]?Commercial|No[ -]?Deriv\w*|Share[ -]?Alike)\b)?/i
  );
  // No such licence, or one with more conditions, such as CC BY-NC
  if (!mention || mention[1]) return undefined;

  const version = licence.match(
    /(?:CC[ -]BY[ -]|Creative Commons Attribution |creativecommons\.org\/licenses\/by\/)(\d\.\d)( AU\b| Australia\b|\/au)?/i
  );
  return version ? `CC BY ${version[1]}${version[2] ? ' AU' : ''}` : 'CC BY (see README)';
}

export function getLicenceBadge(licence: string): { short: string; color: string } {
  const attributionLicence = getAttributionLicence(licence);
  if (attributionLicence) {
    return {
      short: attributionLicence,
      color: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
    };
  }
  if (licence.includes('Crown Copyright')) {
    return {
      short: 'Crown Copyright',
      color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
    };
  }
  if (licence.includes('CC0')) {
    return {
      short: 'CC0',
      color: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400',
    };
  }
  return {
    short: 'Other',
    color: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-400',
  };
}

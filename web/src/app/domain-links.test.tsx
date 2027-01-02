import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { getCatalogueData } from '@/lib/catalogue';
import CataloguePage from './catalogue/page';
import Home from './page';

let address = '/catalogue';

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URL(address, 'https://example.com').searchParams,
  useRouter: () => ({ bfcacheId: '' }),
}));

function renderCatalogue(href: string): string {
  address = href;
  return renderToStaticMarkup(<CataloguePage />);
}

/** The ids of the datasets that the catalogue page lists at an address */
function listDatasets(href: string): string[] {
  return [...renderCatalogue(href).matchAll(/original\/datasets\/([\w-]+)"/g)].map(([, id]) => id);
}

const { datasets, domains } = getCatalogueData();
const homePage = renderToStaticMarkup(<Home />);
const links = [...homePage.matchAll(/href="(\/catalogue\?[^"]*)"[^>]*>([^<]+)</g)].map(
  ([, href, name]) => ({ href, name })
);

describe('the domain links on the home page', () => {
  it('has one for every domain', () => {
    expect(links.map(({ name }) => name)).toEqual(domains.map(({ name }) => name));
  });

  it.each(links)('opens only the datasets in $name', ({ href, name }) => {
    const { id } = domains.find((domain) => domain.name === name)!;
    const expected = datasets.filter((dataset) => dataset.domains.includes(id));
    expect(expected).not.toHaveLength(0);
    expect(listDatasets(href)).toEqual(expected.map((dataset) => dataset.id));
  });
});

describe('the catalogue page', () => {
  it.each(['/catalogue', '/catalogue?domain=', '/catalogue?domain=no-such-domain'])(
    'lists every dataset at %s',
    (href) => {
      expect(listDatasets(href)).toEqual(datasets.map((dataset) => dataset.id));
    }
  );

  it('names the domains of each dataset, the main one first', () => {
    // The second cell of each row
    const cells = renderCatalogue('/catalogue').matchAll(
      /<tr[^>]*><td.*?<\/td><td[^>]*>(.*?)<\/td>/g
    );
    const named = [...cells].map(([, cell]) =>
      [...cell.matchAll(/>([^<]+)</g)].map(([, name]) => name)
    );
    const names = Object.fromEntries(domains.map(({ id, name }) => [id, name]));
    expect(named).toEqual(datasets.map((dataset) => dataset.domains.map((id) => names[id])));
  });
});

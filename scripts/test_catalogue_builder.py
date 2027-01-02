#!/usr/bin/env python3
# /// script
# requires-python = ">=3.12"
# dependencies = []
# ///
"""Tests for catalogue_builder.py. Run with: uv run scripts/test_catalogue_builder.py"""

import json
import tempfile
import tomllib
import unittest
from pathlib import Path
from typing import Any

from catalogue_builder import build_catalogue, describe_coverage, look_up_domains

REPO_ROOT = Path(__file__).parent.parent
DATASETS_DIR = REPO_ROOT / 'original' / 'datasets'
README = """# Volunteers
**Licence:** CC BY 4.0
**Temporal coverage:** 1 June snapshots, 2012 to 2017
**Retrieved:** 7 July 2026
"""


class DescribeCoverage(unittest.TestCase):
    def test_reads_the_years_from_the_words(self):
        cases = {
            '1 June snapshots, 2012 to 2017': '2012-2017',
            'financial years 2013-14 to 2024-25': '2013-2025',
            'reporting years 2011–12 to 2016–17': '2011-2017',
            'financial years up to 2024/25': '2024-2025',
            'financial year 1999-00': '1999-2000',
            'annual survey, 2009-14': '2009-2014',
            '16000 events from 12016 reports, 1622 to 2014': '1622-2014',
            'release 2024-20 of the 2024 survey': '2024',
            'projections, 2016 to 2101': '2016-2101',
            '2001-01-01 to 2011-12-31': '2001-2011',
            'monthly, 2005-01 to 2012-07': '2005-2012',
            'the 2005-11 snapshot': '2005',
            '1/7/2018–30/6/2023': '2018-2023',
            '1 July 2018–30 June 2023': '2018-2023',
            '1 July 2018–30th June 2023': '2018-2023',
            'snapshot as at 30 June 2025': '2025',
            'the 2022-23 March quarter': '2022-2023',
            '2023-24-only': '2023-2024',
            'the 12 months to 30 April 2026': '2025-2026',
            'the 12 months to December 2025': '2025',
            '1 November 1989 onward': '1989 onwards',
            'Since October 2002': '2002 onwards',
            'every year since 2013-14': '2013 onwards',
            'snapshots from 2013 to present': '2013 onwards',
            '2007-current': '2007 onwards',
            '2012 to the present': '2012 onwards',
            '2012 to date': '2012 onwards',
            '2012 through the present': '2012 onwards',
            '1 July 2012 – ongoing': '2012 onwards',
            'kept up to date, as at 30 June 2026': '2026',
        }
        for words, years in cases.items():
            with self.subTest(words):
                self.assertEqual(describe_coverage([words]), years)

    def test_joins_several_passages(self):
        self.assertEqual(describe_coverage(['2012-07-01 onward', '2025-26 (partial)']), '2012-2026')

    def test_no_passage_means_not_stated(self):
        self.assertEqual(describe_coverage([]), 'Not stated')

    def test_stops_when_the_words_hold_no_year(self):
        with self.assertRaisesRegex(ValueError, 'no year'):
            describe_coverage(['updated every night'])


class LookUpDomains(unittest.TestCase):
    def look_up(self, chosen: Any) -> list[str]:
        names = {'health': 'Health', 'social': 'Social Services', 'justice': 'Justice'}
        return look_up_domains('volunteers', {'names': names, 'datasets': {'volunteers': chosen}})

    def test_keeps_the_main_domain_first(self):
        self.assertEqual(self.look_up(['social', 'health']), ['social', 'health'])

    def test_stops_when_a_dataset_has_no_entry(self):
        with self.assertRaisesRegex(ValueError, 'domains.toml: add an entry for volunteers'):
            look_up_domains('volunteers', {'names': {}, 'datasets': {}})

    def test_stops_at_an_unknown_domain(self):
        with self.assertRaisesRegex(ValueError, 'unknown domain, "social-services"'):
            self.look_up(['social-services'])

    def test_stops_without_a_list_of_one_or_two_different_domains(self):
        for chosen in ('health', [], ['health', 'health'], ['health', 'social', 'justice']):
            with self.subTest(chosen), self.assertRaisesRegex(ValueError, 'a list of one or two'):
                self.look_up(chosen)


class BuildCatalogue(unittest.TestCase):
    domains = {'names': {'social': 'Social Services'}, 'datasets': {'volunteers': ['social']}}

    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.datasets_dir = Path(folder.name)
        self.add_file('README.md', README)

    def add_file(self, path: str, content: str):
        file = self.datasets_dir / 'volunteers' / path
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_text(content, encoding='utf-8')

    def build(self, passages: list[str]) -> dict:
        return build_catalogue(self.datasets_dir, {'volunteers': passages}, self.domains)[0]

    def test_counts_data_files_in_all_subfolders(self):
        self.add_file('data/tidy.csv', '12345')
        self.add_file('raw/original.XLSX', '123')
        self.add_file('raw/2017/archive.zip', '12')
        for other in ('convert.py', 'raw/fetch.sh', 'raw/report.pdf', 'raw/License.txt'):
            self.add_file(other, 'not data')

        dataset = self.build([])
        self.assertEqual(dataset['file_count'], 3)
        self.assertEqual(dataset['size_bytes'], 10)

    def test_a_folder_without_data_has_no_files(self):
        dataset = self.build([])
        self.assertEqual((dataset['file_count'], dataset['size_bytes']), (0, 0))

    def test_takes_the_domains_from_the_list_and_not_from_the_readme(self):
        self.add_file('README.md', README + 'Department for Health and Wellbeing, road crash data\n')
        self.assertEqual(self.build([])['domains'], ['social'])

    def test_the_download_date_is_not_coverage(self):
        self.assertEqual(self.build(['2012 to 2017'])['temporal_coverage'], '2012-2017')

    def test_stops_when_the_readme_has_changed(self):
        with self.assertRaisesRegex(ValueError, 'no longer says "2012 to 2018"'):
            self.build(['2012 to 2018'])

    def test_stops_when_a_dataset_has_no_entry(self):
        with self.assertRaisesRegex(ValueError, 'add an entry for volunteers'):
            build_catalogue(self.datasets_dir, {}, self.domains)


class PublishedCatalogue(unittest.TestCase):
    """The file that the site serves, against the dataset folders."""

    coverage = tomllib.loads((REPO_ROOT / 'scripts' / 'coverage.toml').read_text(encoding='utf-8'))
    domains = tomllib.loads((REPO_ROOT / 'scripts' / 'domains.toml').read_text(encoding='utf-8'))
    catalogue = json.loads(
        (REPO_ROOT / 'web' / 'public' / 'data' / 'catalogue.json').read_text(encoding='utf-8')
    )
    how_to_update = 'Run uv run scripts/catalogue_builder.py, then pnpm format in web/'

    def test_matches_the_dataset_folders(self):
        published = {d['id']: d for d in self.catalogue['datasets']}
        expected = {d['id']: d for d in build_catalogue(DATASETS_DIR, self.coverage, self.domains)}
        out_of_date = [d for d in published | expected if published.get(d) != expected.get(d)]
        self.assertEqual(out_of_date, [], self.how_to_update)

    def test_names_the_same_domains(self):
        # As lists, because the home page shows the domains in this order
        published = [(d['id'], d['name']) for d in self.catalogue['domains']]
        self.assertEqual(published, list(self.domains['names'].items()), self.how_to_update)

    def test_every_entry_has_a_folder(self):
        folders = {d.name for d in DATASETS_DIR.iterdir() if d.is_dir()}
        self.assertEqual(set(self.coverage), folders)
        self.assertEqual(set(self.domains['datasets']), folders)


if __name__ == '__main__':
    unittest.main()

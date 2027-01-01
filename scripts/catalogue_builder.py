#!/usr/bin/env python3
# /// script
# requires-python = ">=3.12"
# dependencies = []
# ///
"""
Scan original/datasets/*/README.md and build web/public/data/catalogue.json
with metadata (name, domain tags, licence, temporal coverage, file count, total size).

The years of coverage come from the README's own words, which coverage.toml lists for each dataset.
"""

import json
import re
import tomllib
from datetime import date
from pathlib import Path
from typing import Any

# What counts as a data file: every file of these types in the dataset's folder and its subfolders,
# both the publisher's originals (usually in raw/) and the tidy copies (usually in data/).
# An archive is one file, at its packed size. READMEs, PDFs and other documents, licence texts
# and scripts don't count, so a dataset that only links to its source has 0 files.
DATA_FILE_TYPES = {'.csv', '.xlsx', '.xls', '.json', '.geojson', '.kmz', '.zip'}

# Domain classification keywords (expand as needed)
DOMAIN_KEYWORDS = {
    'education': ['school', 'education', 'student', 'teacher', 'university', 'training', 'apprentice'],
    'health': ['health', 'hospital', 'medical', 'mental health', 'ed performance', 'elective surgery', 'immunisation'],
    'justice': ['police', 'crime', 'court', 'prison', 'icac', 'legal', 'criminal', 'ombudsman'],
    'infrastructure': ['road', 'crash', 'vehicle', 'transport', 'building', 'land division'],
    'environment': ['air quality', 'water', 'heritage', 'marine', 'vegetation', 'climate', 'waste', 'epa'],
    'social': ['homelessness', 'child protection', 'ndis', 'disability', 'aged care', 'concession'],
    'planning': ['land division', 'zoning', 'planning', 'building approval'],
    'economy': ['tourism', 'primary industries', 'fisheries', 'renewable', 'employment', 'labour'],
    'demographics': ['population', 'births', 'deaths', 'migration', 'census'],
    'governance': ['foi', 'election', 'government finances', 'public sector'],
}


def classify_domain(name: str, content: str) -> list[str]:
    """Classify dataset into domains based on name and content."""
    text = (name + ' ' + content).lower()
    domains = []
    for domain, keywords in DOMAIN_KEYWORDS.items():
        if any(kw in text for kw in keywords):
            domains.append(domain)
    return domains or ['other']


def find_data_files(dataset_dir: Path) -> list[Path]:
    """Find the data files in a dataset's folder and its subfolders."""
    return [f for f in dataset_dir.rglob('*') if f.is_file() and f.suffix.lower() in DATA_FILE_TYPES]


# A year, with the second number in 2024-25 but not the one in 2024-12-31 or 2018–30 June 2019
YEAR = re.compile(
    r'(?<!\d)((?:1[6-9]|2[01])\d\d)(?!\d)'
    r'(?:[-–/](\d\d)(?!\d|[/-]\d|\w* [A-Z][a-z]+ \d{4}))?'
)
# Words that leave the end open, as in "since 2012", "2012 onwards" and "2012 to present"
OPEN_END = re.compile(
    r'(?i)\b(since|onwards?)\b'
    r'|\d( to | through | ?[-–] ?)(the )?(present|current|now|date|ongoing)\b'
)


def find_periods(text: str) -> set[tuple[int, int]]:
    """Find the years and ranges of years that a text names, each as its first and last year."""
    periods = set()
    for year, second in YEAR.findall(text):
        first = last = int(year)
        if second:
            # 2024-25 is a financial year and 2009-14 is a range, but 2012-07 is a month
            length = (int(second) - first) % 100
            if length == 1 or (length < 50 and int(second) > 12):
                last = first + length
        periods.add((first, last))
    # The 12 months to 30 June 2007 start in 2006
    for year in re.findall(r'12 months to (?:\d+ )?(?!Dec)[A-Z][a-z]+ (\d{4})', text):
        periods.add((int(year) - 1, int(year)))
    return periods


def describe_coverage(passages: list[str]) -> str:
    """Give the years that a README's words state, as "2012-2017", "2026" or "1989 onwards"."""
    if not passages:
        return 'Not stated'
    text = '\n'.join(passages)
    periods = find_periods(text)
    if not periods:
        raise ValueError(f'coverage.toml: there is no year in {passages}')
    first = min(start for start, _ in periods)
    last = max(end for _, end in periods)
    if len(periods) == 1 and OPEN_END.search(text):
        return f'{first} onwards'
    return str(first) if first == last else f'{first}-{last}'


def extract_metadata(readme_path: Path, coverage: dict[str, list[str]]) -> dict[str, Any] | None:
    """Extract metadata from a dataset README.md."""
    if not readme_path.exists():
        return None

    content = readme_path.read_text(encoding='utf-8')
    dataset_name = readme_path.parent.name

    # Extract licence (common patterns)
    licence_match = re.search(r'(?i)licen[cs]e:\s*([^\n]+)', content)
    licence = licence_match.group(1).strip() if licence_match else 'Unknown'

    # Read the years of coverage. Stop if the README no longer says what coverage.toml quotes.
    if dataset_name not in coverage:
        raise ValueError(f'coverage.toml: add an entry for {dataset_name}')
    for passage in coverage[dataset_name]:
        if passage not in content:
            raise ValueError(f'coverage.toml: the README of {dataset_name} no longer says "{passage}"')

    data_files = find_data_files(readme_path.parent)
    domains = classify_domain(dataset_name, content)

    return {
        'id': dataset_name,
        'name': dataset_name.replace('-', ' ').title(),
        'domains': domains,
        'licence': licence,
        'temporal_coverage': describe_coverage(coverage[dataset_name]),
        'file_count': len(data_files),
        'size_bytes': sum(f.stat().st_size for f in data_files),
        'readme_path': f"/original/datasets/{dataset_name}/README.md",
    }


def build_catalogue(datasets_dir: Path, coverage: dict[str, list[str]]) -> list[dict[str, Any]]:
    """Extract the metadata of every dataset folder that has a README.md."""
    catalogue = []
    for dataset_dir in sorted(datasets_dir.iterdir()):
        if not dataset_dir.is_dir():
            continue
        metadata = extract_metadata(dataset_dir / 'README.md', coverage)
        if metadata:
            catalogue.append(metadata)
    return catalogue


def main():
    repo_root = Path(__file__).parent.parent
    datasets_dir = repo_root / 'original' / 'datasets'
    output_path = repo_root / 'web' / 'public' / 'data' / 'catalogue.json'

    if not datasets_dir.exists():
        print(f"Error: {datasets_dir} does not exist")
        return

    coverage = tomllib.loads((repo_root / 'scripts' / 'coverage.toml').read_text(encoding='utf-8'))
    catalogue = build_catalogue(datasets_dir, coverage)

    # Ensure output directory exists
    output_path.parent.mkdir(parents=True, exist_ok=True)

    # Write catalogue
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump({
            'generated': date.today().isoformat(),
            'dataset_count': len(catalogue),
            'datasets': catalogue,
        }, f, indent=2)

    print(f"Built catalogue with {len(catalogue)} datasets")
    print(f"Output: {output_path}")


if __name__ == '__main__':
    main()

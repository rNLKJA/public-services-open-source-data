# Original Data Catalogue

This directory contains the original curated collection of 94+ South Australian and Australian government datasets, preserved as collected and documented, except where people's names are withheld.

## Structure

- **`datasets/`** — 94+ dataset folders, each containing:
  - Raw data files (CSV, Excel, GeoJSON), except in a few folders that only link to the source or hold a report
  - `README.md` with source, licence and retrieval date. Nearly all give field definitions and known issues, and most state the years covered
- **`analysis-ready/`** — One worked example, on school-zone speed limits and expiation notices, with its method and caveats
- **`scripts/`** — Small query helpers for live government APIs referenced in the datasets
- **`CATALOGUE.md`** — Full listing of all 94+ datasets with descriptions

## How to Use

Each dataset folder has its own documentation. To use a dataset:

1. Read its `README.md` for source, licence, field definitions and known issues
2. Review the licence terms (all CC BY, mostly version 4.0)
3. Cite the original government source as documented

## How to Cite

When using these datasets, cite the **original government source** documented in each dataset's README, not this catalogue. For example:

> South Australia Police. (2025). *Crime Statistics by Suburb*. Retrieved from data.sa.gov.au

This catalogue's contribution is curation, documentation and provenance tracking. The data itself belongs to the listed government agencies.

## Compliance

All data comes from public releases. Most datasets are totals, but some have one row per person, licence or event. See the root `COMPLIANCE.md` for the list, and for detailed privacy, licensing and FAIR principles reasoning.

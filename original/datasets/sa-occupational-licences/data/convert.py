#!/usr/bin/env python3
"""
Redacts the register workbook in raw/, then converts the raw/ CBS occupational
licence source files into tidy, ready-to-use CSVs.

Run from the dataset folder: python3 data/convert.py

Two source families:
1. occupational-licences-september-2018.xlsx - the full licensee-level register
   (194,620 records). The source's file names individual people, so the workbook
   is redacted in place before anything is built from it, per this repository's
   standing "no individual-identifying fields" rule (see README's Privacy check
   section). raw/ therefore holds a redacted copy, not the file as published.
   Running the script again leaves a redacted workbook as it is. The redacted
   workbook is then split into three tidy tables.
2. annual-report-cbs-*.csv - six CBS Annual Report tables (2014-15 to 2017-18
   aggregate counts by Act), each with its own layout. Merged into one tidy
   long-format table.
"""
import csv
import datetime
import html
import re
from collections import Counter
from pathlib import Path

RAW = Path(__file__).parent.parent / "raw"
OUT = Path(__file__).parent
REGISTER = RAW / "occupational-licences-september-2018.xlsx"

REDACTED = "[individual licensee - name withheld for privacy]"
WITHHELD = "[wording withheld for privacy - may name a person]"

# Free text is kept only when at least this many licences share its vocabulary
# (see redact_wording).
MIN_SHARED = 5

JURISDICTIONS = {
    "BLD": ("Building Work Contractors Act 1995", "building work contractors and supervisors"),
    "PGE": ("Plumbers, Gas fitters and Electricians Act 1995", "plumbers, gas fitters and electricians"),
    "ISL": ("Security and Investigation Industry Act 1995", "security and investigation agents"),
    "MVD": ("Second-hand Vehicle Dealers Act 1995", "second-hand motor vehicle/motor cycle dealers"),
    "RCO": ("Conveyancers Act 1994", "registered conveyancers"),
    "RLA": ("Land Agents Act 1994", "registered land agents"),
    "RSR": ("Land Agents Act 1994", "registered sales representatives and auctioneers"),
}

ENTITY_TYPES = {
    "P": "Individual person",
    "CO": "Body corporate (company)",
    "IN": "Incorporated association",
}

# Best-effort inference only - the source's own metadata DOC file (linked from
# the CKAN record) 404s, and CBS's public licence-check page blocked automated
# fetch (403). Not confirmed against an official code dictionary; disclosed as
# such in the README rather than presented as fact.
LICENCE_STATUS = {
    "L": "Current (licensed) [inferred, unconfirmed]",
    "C": "Cancelled [inferred, unconfirmed]",
    "SR": "Surrendered [inferred, unconfirmed]",
    "SP": "Suspended [inferred, unconfirmed]",
}

# The register workbook's columns, in the source's order
COLUMNS = (
    "LicenseeName", "JurCode", "LicenceNumber", "EntityType", "LicenceStatus",
    "DateGranted", "ServiceAddress", "CatSubCats", "Conds",
)
NAME, _, _, ENTITY_TYPE, _, DATE_GRANTED, ADDRESS, CATEGORIES, CONDITIONS = range(len(COLUMNS))

WORD_RE = re.compile(r"[^\W\d_]+(?:['\u2019][^\W\d_]+)*")
DETAILS_RE = re.compile(r"(?<=<Details>)[^<]*(?=</Details>)")
ADDRESS_KEPT_RE = re.compile(r"<(Suburb|Postcode|State|Country)>([^<]*)</\1>")
STREET_RE = re.compile(
    r"\b(street|st$|road|rd|avenue|ave|terrace|tce|drive|crescent|cres|court|ct|place|"
    r"highway|hwy|lane|parade|pde|boulevard|close|circuit|square|mall|house|unit|lot|"
    r"shop|level|suite)\b",
    re.I,
)

ADDR_RE = re.compile(r"<Suburb>(.*?)</Suburb>|<Postcode>(.*?)</Postcode>|<State>(.*?)</State>")
CATSUBCAT_RE = re.compile(
    r"<CatSubCat><CatCode>(.*?)</CatCode><CondCode>(.*?)</CondCode>"
    r"<Details>(.*?)</Details><ItemType>(.*?)</ItemType><SubCatCode>(.*?)</SubCatCode></CatSubCat>"
)
CONDS_RE = re.compile(
    r"<Conds><CatCode>(.*?)</CatCode><CondCode>(.*?)</CondCode>"
    r"<Details>(.*?)</Details><ItemType>(.*?)</ItemType><SubCatCode>(.*?)</SubCatCode></Conds>"
)


def words(text):
    return [w.upper() for w in WORD_RE.findall(html.unescape(text))]


def shared_vocabulary(rows):
    """Every word of the wordings that at least MIN_SHARED licences have in common."""
    licences = Counter()
    for row in rows:
        licences.update({d for cell in (row[CATEGORIES], row[CONDITIONS]) for d in DETAILS_RE.findall(cell)})
    return {w for d, n in licences.items() if n >= MIN_SHARED and d != WITHHELD for w in words(d)}


def redact_wording(cell, shared):
    """Some conditions name a person ("only whilst in partnership with ..."), and
    the source doesn't mark which. Standard wordings are repeated on many
    licences, while a name is not, so a wording stays only if all of its words
    are in the shared vocabulary. Otherwise the whole wording is withheld."""
    return DETAILS_RE.sub(lambda m: m.group() if shared.issuperset(words(m.group())) else WITHHELD, cell)


def redact_address(cell, suburbs):
    """Keeps suburb, postcode, state and country. Drops street, unit, PO box and
    free-form address lines, and the few suburb values that hold a street."""
    if cell == "NULL":
        return cell
    kept = ""
    for tag, value in ADDRESS_KEPT_RE.findall(cell):
        if tag == "Suburb" and STREET_RE.search(value) and suburbs[value] < MIN_SHARED:
            value = ""
        kept += f"<{tag}>{value}</{tag}>"
    return f"<ServiceAddress>{kept}</ServiceAddress>"


def redact_register():
    """Redacts the workbook in place, before anything is built from it."""
    import openpyxl
    from openpyxl.cell import WriteOnlyCell

    wb = openpyxl.load_workbook(REGISTER, read_only=True)
    title = wb.sheetnames[0]
    header, *rows = wb[title].iter_rows(values_only=True)
    wb.close()
    if header != COLUMNS or {row[ENTITY_TYPE] for row in rows} - set(ENTITY_TYPES):
        raise SystemExit("The register's columns or entity types have changed, so names can't be withheld safely")

    # Names of individuals, compared by their words. The source codes one of
    # these people as a company as well, and that record's name is withheld too.
    people = {tuple(words(row[NAME])) for row in rows if row[ENTITY_TYPE] == "P"}
    shared = shared_vocabulary(rows)
    suburbs = Counter(v for row in rows for tag, v in ADDRESS_KEPT_RE.findall(row[ADDRESS]) if tag == "Suburb")
    redacted = []
    for row in rows:
        new = list(row)
        if tuple(words(row[NAME])) in people:
            new[NAME] = REDACTED
        new[ADDRESS] = redact_address(row[ADDRESS], suburbs)
        new[CATEGORIES] = redact_wording(row[CATEGORIES], shared)
        new[CONDITIONS] = redact_wording(row[CONDITIONS], shared)
        redacted.append(tuple(new))

    if redacted == rows:
        print("raw/ register: already redacted, left as it is")
        return

    # A new workbook, so that nothing of the old one stays behind: no author in
    # the file properties and no leftover entries in the shared strings table.
    wb = openpyxl.Workbook(write_only=True)
    ws = wb.create_sheet(title)
    ws.append(header)
    for row in redacted:
        granted = WriteOnlyCell(ws, row[DATE_GRANTED])
        granted.number_format = "mm-dd-yy"  # Excel's own short date, as in the source
        ws.append([*row[:DATE_GRANTED], granted, *row[DATE_GRANTED + 1:]])
    wb.properties.title = "Occupational licences, September 2018 (redacted copy)"
    wb.properties.description = "Not the file as published. See Privacy check in the dataset's README."
    # Saved beside the register first, so that a failed save can't damage it
    unfinished = REGISTER.with_suffix(".tmp")
    wb.save(unfinished)
    unfinished.replace(REGISTER)
    for column in (NAME, ADDRESS, CATEGORIES, CONDITIONS):
        changed = sum(old[column] != new[column] for old, new in zip(rows, redacted))
        print(f"raw/ register: redacted {header[column]} in {changed} of {len(rows)} records")


def parse_address(raw):
    if not raw or raw == "NULL":
        return "", "", ""
    suburb = postcode = state = ""
    for m in ADDR_RE.finditer(raw):
        if m.group(1) is not None:
            suburb = m.group(1)
        elif m.group(2) is not None:
            postcode = m.group(2)
        elif m.group(3) is not None:
            state = m.group(3)
    return suburb, postcode, state


def convert_register():
    import openpyxl

    wb = openpyxl.load_workbook(REGISTER, read_only=True)
    ws = wb[wb.sheetnames[0]]

    licences_f = open(OUT / "occupational_licences.csv", "w", newline="", encoding="utf-8")
    categories_f = open(OUT / "occupational_licence_categories.csv", "w", newline="", encoding="utf-8")
    conditions_f = open(OUT / "occupational_licence_conditions.csv", "w", newline="", encoding="utf-8")

    licences_w = csv.writer(licences_f)
    categories_w = csv.writer(categories_f)
    conditions_w = csv.writer(conditions_f)

    licences_w.writerow([
        "record_id", "licence_number", "jurisdiction_code", "act", "jurisdiction_desc",
        "entity_type_code", "entity_type_desc", "licensee_name", "date_granted",
        "licence_status_code", "licence_status_desc", "address_suburb",
        "address_postcode", "address_state", "has_conditions",
    ])
    categories_w.writerow([
        "record_id", "licence_number", "jurisdiction_code", "item_type",
        "category_code", "category_description", "condition_code", "subcategory_code",
    ])
    conditions_w.writerow([
        "record_id", "licence_number", "jurisdiction_code", "condition_code", "condition_detail",
    ])

    record_id = 0
    for row in ws.iter_rows(min_row=2, values_only=True):
        record_id += 1
        (licensee_name, jur_code, licence_number, entity_type, licence_status,
         date_granted, service_address, catsubcats, conds) = row

        act, jur_desc = JURISDICTIONS.get(jur_code, ("", ""))
        entity_desc = ENTITY_TYPES.get(entity_type, entity_type)
        status_desc = LICENCE_STATUS.get(licence_status, licence_status)

        name_out = REDACTED if entity_type == "P" else (licensee_name or "")

        suburb, postcode, state = parse_address(service_address)

        granted_out = ""
        if isinstance(date_granted, datetime.datetime):
            granted_out = date_granted.date().isoformat()
        elif date_granted:
            granted_out = str(date_granted)

        has_conditions = bool(conds and conds != "NULL")

        licences_w.writerow([
            record_id, licence_number, jur_code, act, jur_desc,
            entity_type, entity_desc, name_out, granted_out,
            licence_status, status_desc, suburb, postcode, state,
            "true" if has_conditions else "false",
        ])

        if catsubcats and catsubcats != "NULL":
            for m in CATSUBCAT_RE.finditer(catsubcats):
                cat_code, cond_code, details, item_type, subcat_code = m.groups()
                categories_w.writerow([
                    record_id, licence_number, jur_code, item_type,
                    cat_code, html.unescape(details), cond_code, subcat_code,
                ])

        if has_conditions:
            for m in CONDS_RE.finditer(conds):
                cat_code, cond_code, details, item_type, subcat_code = m.groups()
                conditions_w.writerow([record_id, licence_number, jur_code, cond_code, html.unescape(details)])

    licences_f.close()
    categories_f.close()
    conditions_f.close()
    print(f"Wrote {record_id} licence records")


def _clean_num(v):
    v = (v or "").strip()
    if v in ("", "#"):
        return "", ("not available - reporting systems changed in 2015-16" if v == "#" else "")
    return v, ""


def convert_annual_reports():
    rows_out = []

    def emit(act, category, metric, year_values, notes=""):
        for year, val in year_values.items():
            value, note = _clean_num(val)
            rows_out.append([act, category, metric, year, value, note or notes])

    # Building Work Contractors Act 1995
    with open(RAW / "annual-report-cbs-building-work-contractors-act.csv", encoding="cp1252") as f:
        r = list(csv.reader(f))
    act = "Building Work Contractors Act 1995"
    years = ["2017-18", "2016-17", "2015-16", "2014-15"]
    for line in r[3:7]:
        emit(act, "", line[0].strip(), dict(zip(years, line[1:5])))
    emit(act, "", r[7][0].strip(), dict(zip(years, r[7][1:5])))

    # Conveyancers Act 1994
    with open(RAW / "annual-report-cbs-conveyancers-act.csv", encoding="cp1252") as f:
        r = list(csv.reader(f))
    act = "Conveyancers Act 1994"
    years = ["2017-18", "2016-17", "2015-16", "2014-15"]
    for line in r[3:6]:
        emit(act, "", line[0].strip(), dict(zip(years, line[1:5])))
    emit(act, "", r[6][0].strip(), dict(zip(years, r[6][1:5])))

    # Land Agents Act 1994
    with open(RAW / "annual-report-cbs-land-agents-act.csv", encoding="cp1252") as f:
        r = list(csv.reader(f))
    act = "Land Agents Act 1994"
    years = ["2017-18", "2016-17", "2015-16"]
    for line in r[3:7]:
        emit(act, "", line[0].strip(), dict(zip(years, line[1:4])))
    emit(act, "", r[7][0].strip(), dict(zip(years, r[7][1:4])))

    # Plumbers, Gas fitters and Electricians Act 1995 (3 sub-tables)
    with open(RAW / "annual-report-cbs-plumbers-gas-fitters-electricians-act.csv", encoding="cp1252") as f:
        r = list(csv.reader(f))
    act = "Plumbers, Gas fitters and Electricians Act 1995"
    years = ["2017-18", "2016-17", "2015-16"]
    # rows: 2 header, then [category header + 3 metric rows] x 3 categories
    idx = 2
    for _ in range(3):
        category = r[idx][0].strip()
        idx += 1
        for _ in range(3):
            emit(act, category, r[idx][0].strip(), dict(zip(years, r[idx][1:4])))
            idx += 1

    # Second-hand Vehicle Dealers Act 1995
    with open(RAW / "annual-report-cbs-second-hand-vehicle-dealer-act.csv", encoding="cp1252") as f:
        r = list(csv.reader(f))
    act = "Second-hand Vehicle Dealers Act 1995"
    years = ["2017-18", "2016-17", "2015-16"]
    emit(act, "Held by bodies corporate", r[4][0].strip(), dict(zip(years, r[4][1:4])))
    emit(act, "Held by bodies corporate", r[5][0].strip(), dict(zip(years, r[5][1:4])))
    emit(act, "Held by natural persons", r[7][0].strip(), dict(zip(years, r[7][1:4])))
    emit(act, "Held by natural persons", r[8][0].strip(), dict(zip(years, r[8][1:4])))
    emit(act, "", r[9][0].strip(), dict(zip(years, r[9][1:4])))
    emit(act, "Applications for new licences/registrations received", r[11][0].strip(), dict(zip(years, r[11][1:4])))
    emit(act, "Applications for new licences/registrations received", r[12][0].strip(), dict(zip(years, r[12][1:4])))
    emit(act, "", r[13][0].strip(), dict(zip(years, r[13][1:4])))

    # Security and Investigation Industry Act 1995
    with open(RAW / "annual-report-cbs-security-and-investigation-act.csv", encoding="cp1252") as f:
        r = list(csv.reader(f))
    act = "Security and Investigation Industry Act 1995"
    years = ["2017-18", "2016-17", "2015-16"]
    for line in r[3:6]:
        emit(act, "", line[0].strip(), dict(zip(years, line[1:4])))
    emit(act, "", r[6][0].strip(), dict(zip(years, r[6][1:4])))

    with open(OUT / "annual_report_by_act.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["act", "category", "metric", "year", "value", "note"])
        w.writerows(rows_out)
    print(f"Wrote {len(rows_out)} annual-report rows")


if __name__ == "__main__":
    redact_register()
    convert_register()
    convert_annual_reports()

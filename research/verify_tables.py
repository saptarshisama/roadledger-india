"""Recheck selected primary PDF tables against the catalog, entirely offline.

Run with Python 3.11+ and pypdfium2 5.13.0. See DATA_SOURCES.md.
The input documents stay local. No rows are written to the catalog or database.
"""

from argparse import ArgumentParser
from collections import Counter
from decimal import Decimal
from hashlib import sha256
import json
from pathlib import Path
import re

import pypdfium2 as pdf


HERE = Path(__file__).resolve().parent
VEHICLES = (
    "Car / Jeep / Van", "LCV / Minibus", "Bus / Truck (2 axles)",
    "3-axle commercial", "4–6 axles / Heavy machinery", "Oversized (7+ axles)",
)

# The rows are deliberately crosswalked by name and region, not by fuzzy search.
ETC = {
    "jojro": (1, "Jojro Ka Kheda Toll Plaza Udaipur Jaipur"),
    "tundla": (4, "Tundla Toll Plaza Agra Lucknow - West"),
    "gurau": (4, "Gurau (Formerly Semra Atikabad) Toll Plaza Agra Lucknow - West"),
    "brijghat": (4, "Brijghat Toll Plaza Moradabad Lucknow - West"),
    "joya": (4, "Joya Toll Plaza Moradabad Lucknow - West"),
    "lambiya-kalan": (5, "Lambiya Kalan Udaipur Jaipur"),
    "bandanwara": (5, "Khedi Ajmer Jaipur"),
    "tamalwadi": (6, "Tamalwadi Toll Plaza Solapur Mumbai"),
    "yedashi": (6, "Yedashi Toll Plaza Solapur Mumbai"),
    "pargaon": (6, "Pargaon TP Aurangabad Nagpur"),
    "padalshingi": (6, "Padalshingi TP Aurangabad Nagpur"),
    "maliwadi": (6, "Maliwadi-bhokarwadi TP Aurangabad Nagpur"),
    "dankuni": (7, "Dankuni Kolkata Kolkata"),
    "belekeri": (8, "Belekeri Honanvar Bangalore"),
    "holegadde": (8, "Holegadde Honanvar Bangalore"),
    "shirur": (8, "Shirur Honanvar Bangalore"),
    "khandi-obri": (9, "Khandi Obri Toll Plaza Udaipur Jaipur"),
    "narwana": (11, "Narwana Hisar Chandigarh"),
    "badopatti": (11, "Badopatti Hisar Chandigarh"),
}

# Each tuple selects the first single-trip rows on that physical page.
# Some pages continue with return journeys. Never mix those into the single rate.
MODEL_PAGES = {
    "kpmg.pdf": {
        415: ("hm-rates", "brijghat"), 416: ("hm-rates", "joya"),
        461: ("kg-rates", "bandanwara"), 518: ("kt-rates", "narwana"),
        519: ("kt-rates", "badopatti", "chaudhariwas"),
        574: ("cg-rates", "lambiya-kalan"), 575: ("cg-rates", "jojro"),
        626: ("sy-rates", "tamalwadi"), 627: ("sy-rates", "yedashi"),
    },
    "private.pdf": {
        241: ("ae-rates", "gurau"), 242: ("ae-rates", "tundla"),
        303: ("iw-rates", "belekeri"), 304: ("iw-rates", "holegadde", "shirur"),
        356: ("ut-rates", "khandi-obri"), 419: ("ya-rates", "pargaon"),
        420: ("ya-rates", "padalshingi", "maliwadi"),
        475: ("pd-rates", "dankuni", "dankuni"),
    },
}


def require(ok, detail):
    if not ok:
        raise ValueError(detail)


def checked_pdf(directory, filename, manifest):
    item = manifest[filename]
    path = directory / filename
    require(path.is_file() and not path.is_symlink(), f"Missing local copy of {filename}")
    require(path.stat().st_size == item["bytes"], f"Size mismatch for {filename}")
    with path.open("rb") as stream:
        data = stream.read(item["bytes"] + 1)
    require(sha256(data).hexdigest() == item["sha256"], f"Digest mismatch for {filename}")
    return pdf.PdfDocument(data)


def page_text(doc, number, box=None):
    page = doc[number - 1]
    text_page = page.get_textpage()
    try:
        return text_page.get_text_bounded(*(box or ())).replace("\r", "")
    finally:
        text_page.close()
        page.close()


def facts_from(doc, filename):
    """Yield (source, subject, metric, period, status, INR crore) tuples."""
    if filename == "nse.pdf":
        # Narrow cell text wraps the last decimal digit to a new line.
        projects = (
            "kaithal-rajasthan", "solapur-yedeshi", "yedeshi-aurangabad",
            "goa-border-kundapur", "agra-etawah", "udaipur-gujarat",
            "gulabpura-chittorgarh", "kishangarh-gulabpura", "hapur-moradabad",
            "palsit-dankuni",
        )
        cols = ((405, 440, "FY 2022-23"), (440, 481, "FY 2021-22"), (481, 525, "FY 2020-21"))
        for index, project in enumerate(projects):
            top = 553 - index * 21.2
            for left, right, period in cols:
                cell = page_text(doc, 131, (left, top - 21.2, right, top))
                amount = re.sub(r"[,\s*]", "", cell)
                if amount == "-":
                    require(project == "palsit-dankuni" and period != "FY 2022-23", project)
                    continue
                require(re.fullmatch(r"\d+\.\d\d", amount), f"Malformed {project} cell")
                yield "trust-gross", project, "grossToll", period, "company", Decimal(amount) / 10
        for month, amount in re.findall(r"^(January|February) 2024 (\d+\.\d+)", page_text(doc, 154), re.M):
            yield "hyd-asset", "nehru-orr", "grossToll", month[:3] + " 2024", "company", Decimal(amount) / 10
    elif filename == "nov.pdf":
        for plaza, (number, name) in ETC.items():
            prefix = "Nov-26 " + name + " "
            row, = [line for line in page_text(doc, number).splitlines() if line.startswith(prefix)]
            cells = row[len(prefix):].split()
            # The PDF text layer concatenates the MAV amount with the OSV count.
            if plaza == "belekeri":
                require(cells[9] == "63687003", "Review Belekeri row boundaries")
                cells[9:10] = [cells[9][:-1], cells[9][-1]]
            require(len(cells) == 14, f"Check all six classes at {plaza}")
            values = list(map(Decimal, cells))
            require(sum(values[:12:2]) == values[12], f"Transaction mismatch at {plaza}")
            require(sum(values[1:12:2]) == values[13], f"Collection mismatch at {plaza}")
            yield "etc-nov", plaza, "tollRevenue", "Nov 2026", "official", values[13] / 10_000_000
    elif filename == "grossNov.pdf":
        projects = ["kaithal-rajasthan", "kishangarh-gulabpura", "hapur-moradabad",
                    "solapur-yedeshi", "gulabpura-chittorgarh"]
        for number, project in enumerate(projects, 5):
            line, = [s for s in page_text(doc, 2).splitlines() if s.startswith(f"{number}. ")]
            for year, value in zip((2026, 2025), line.split()[-2:], strict=True):
                yield "inv-nov", project, "tollRevenue", f"Nov {year}", "company", Decimal(value) / 10
    elif filename == "maha.pdf":
        for plaza in ("Tamalwadi", "Yedashi"):
            row, = [s for s in page_text(doc, 4).splitlines() if s.startswith(plaza + " ")]
            for year, amount in enumerate(row.split()[1:4], 2022):
                period = f"FY {year}-{(year + 1) % 100:02d}"
                yield "mah-receipts", plaza.lower(), "tollRevenue", period, "official", Decimal(amount)
    elif filename == "grant.pdf":
        for number, project in [(13, "goa-border-kundapur"), (15, "solapur-yedeshi"),
                                (16, "yedeshi-aurangabad"), (18, "kaithal-rajasthan")]:
            amount, = re.findall(r"awarded a grant of INR ([\d.]+) crores", page_text(doc, number))
            yield "grant-awards", project, "grant", "Construction grant award", "company", Decimal(amount)
    elif filename == "private.pdf":
        fee, = re.findall(r"IGEPL has paid INR ([\d,]+) crores", page_text(doc, 70))
        yield "private-terms", "nehru-orr", "concessionFee", "2023 concession", "company", Decimal(fee.replace(",", ""))


def rates_from(doc, filename):
    """Yield (source, plaza, vehicle class, from, through, status, INR) tuples."""
    if filename == "tncurrent.pdf":
        # The first page stores schedule 2 before 1 in its text stream. Read by geometry.
        for number, plaza, low, high in (
            (1, "varadharajapuram", 345, 498), (1, "kolappancheri", 0, 192),
            (2, "palavedu", 466, 652), (2, "chinnamullaivoyal", 180, 355),
        ):
            column = page_text(doc, number, (252, low, 282, high))
            amounts = [s.strip() for s in column.splitlines() if s.strip().isdigit()]
            for vehicle, amount in zip(VEHICLES, amounts, strict=True):
                yield "tn-26", plaza, vehicle, "2026-06-01", "2027-03-31", "official", Decimal(amount)
    for number, (source, *plazas) in MODEL_PAGES.get(filename, {}).items():
        lines = page_text(doc, number).splitlines()
        rows = [s.split()[1:] for s in lines if s.startswith("2026-27 ")]
        for plaza, cells in zip(plazas, rows[:len(plazas)], strict=True):
            require(len(cells) == 7 and cells[2] == cells[3], f"Check bus and truck rates at {plaza}")
            status = "disputed" if plaza == "dankuni" else "estimated"
            for vehicle, amount in zip(VEHICLES, cells[:3] + cells[4:], strict=True):
                yield source, plaza, vehicle, "2026-04-01", "2027-03-31", status, Decimal(amount)


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path, help="Local folder of original, pinned PDFs")
    parser.add_argument("--catalog", type=Path, default=HERE.parent / "data" / "catalog.json")
    args = parser.parse_args()
    files = json.loads((HERE / "evidence.json").read_text(encoding="utf-8"))["files"]
    catalog = json.loads(args.catalog.read_text(encoding="utf-8"))
    manifest = {f["file"]: f for f in files}
    facts, rates = Counter(), Counter()
    names = ("nse.pdf", "nov.pdf", "grossNov.pdf", "maha.pdf", "grant.pdf",
             "private.pdf", "kpmg.pdf", "tncurrent.pdf")
    for name in names:
        doc = checked_pdf(args.directory, name, manifest)
        try:
            facts.update(facts_from(doc, name))
            rates.update(rates_from(doc, name))
        finally:
            doc.close()
    for expected, collection, fields, count in [
        (facts, "facts", ("subject", "metric", "period", "status"), 70),
        (rates, "rates", ("subject", "vehicle", "from", "to", "status"), 150),
    ]:
        require(expected.total() == count, f"Expected {count} {collection}, extracted {expected.total()}")
        # One filing can be cited for many metrics outside these extracted tables.
        relevant = {(row[0], row[2] if collection == "facts" else None) for row in expected}
        actual = Counter(
            (ref, *(row[key] for key in fields), Decimal(row["amount"]))
            for row in catalog[collection] for ref in row["sources"]
            if (ref, row.get("metric")) in relevant
        )
        require(expected == actual, f"{collection}: missing {expected - actual}, unexpected {actual - expected}")
        print(f"Verified {count} {collection} against published tables")


if __name__ == "__main__":
    main()

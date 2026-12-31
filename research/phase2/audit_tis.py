"""Independently recover dated single-journey rows from the pinned March 2022 TIS archive.

Use a private local copy of the raw data. No markup or contact details are emitted.
The output is a document check. A matching entry does not establish a current price.
"""

from argparse import ArgumentParser
from datetime import date
from decimal import Decimal
import hashlib
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import sys


DIGEST = "2f3783c60f35a1d64fae62fe3ecbde2684899eda83531550c146024547dd84dc"
CLASSES = [
    "Car/Jeep/Van", "LCV", "Bus/Truck", "Upto 3 Axle Vehicle",
    "4 to 6 Axle", "HCM/EME", "7 or more Axle",
]
MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()

# Name, old highway, state and archived station. These links identify a historical
# observation only. Some source station numbers differ from current alignment data.
TARGETS = {
    "Kedi": ("bandanwara", "NH-79A 79 Of Rajasthan", "61.02"),
    "Lambiya Kalan": ("lambiya-kalan", "NH-79 Of Rajasthan", "Km 121.20"),
    "Jojro Ka Khera": ("jojro", "NH-79 Of Rajasthan", "Km 184.20"),
    "Brijghat": ("brijghat", "NH-24 Of Uttar Pradesh", "Km 80.500"),
    "Joya": ("joya", "NH-24 Of Uttar Pradesh", "Km 121.975"),
    "Narwana": ("narwana", "NH-52 (Old 65) Of Haryana", "36.776"),
    "Badopatti": ("badopatti", "NH-52 (Old 65) Of Haryana", "87.000"),
    "Chaudhriwas": ("chaudhariwas", "NH-52 (Old 65) Of Haryana", "135.900"),
    "Tamalwadi": ("tamalwadi", "NH-211 Of Maharashtra", "19.300"),
    "Yedeshi": ("yedashi", "NH-211 Of Maharashtra", "77.40"),
    "Tundla": ("tundla", "NH-2 Of Uttar Pradesh", "Km 224.950"),
    "Gurau (Semra Atikabad)": ("gurau", "NH-2 Of Uttar Pradesh", "Km 285.000"),
    "Belekeri": ("belekeri", "NH-NH66 old NH17 Of Karnataka", "131.200"),
    "Holegadde": ("holegadde", "NH-NH66 old NH17 Of Karnataka", "182.853"),
    "Shirur": ("shirur", "NH-NH66 old NH17 Of Karnataka", "239.640"),
    "Khandi Obari": ("khandi-obri", "NH-8 Of Rajasthan", "Km 348.450"),
    "Pargaon": ("pargaon", "NH-NH211 (New NH52) Of Maharashtra", "Pargaon"),
    "Padalshingi": ("padalshingi", "NH-NH211 (New NH52) Of Maharashtra", "Padalshingi"),
    "Bhokarwadi Maliwadi": ("maliwadi", "NH-NH211 (New NH52) Of Maharashtra", "Bhokarwadi Maliwadi"),
    "Dankuni": ("dankuni", "NH-2 Of West Bengal", "Km 646.005"),
}


def require(ok, label):
    if not ok:
        raise ValueError(label)


class FeeTable(HTMLParser):
    """Read only material preceding the fee table and the table's cells."""

    def __init__(self, markup):
        super().__init__()
        self.metadata = []
        self.rows = []
        self.active = False
        self.complete = False
        self.cell = None
        self.feed(markup)
        self.close()

    def handle_starttag(self, tag, attrs):
        if self.complete:
            return
        if tag == "table":
            self.active = True
        elif self.active and tag == "tr":
            self.rows.append([])
        elif self.active and tag in ("td", "th"):
            self.cell = []

    def handle_data(self, value):
        if self.complete:
            return
        if self.cell is not None:
            self.cell.append(value)
        elif not self.active and value.strip():
            self.metadata.append(" ".join(value.split()))

    def handle_endtag(self, tag):
        if self.complete:
            return
        if tag in ("td", "th") and self.cell is not None:
            self.rows[-1].append(" ".join("".join(self.cell).split()))
            self.cell = None
        elif tag == "table" and self.active:
            self.complete = True


def parse(item):
    number = item["TollPlazaID"]
    name = " ".join(item["TollName"].split())
    require(isinstance(number, int) and number > 0, "Invalid TIS identifier")
    require(name and not re.search(r"[<>@]|\d{8,}", name), f"Review TIS name {number}")
    table = FeeTable(item["HtmlPopup"])
    header = table.metadata
    require(table.complete and header[0] == name, f"Missing table or ambiguous name {number}")
    highway, state = header[2].split(" Of ")
    require(highway.startswith("NH-") and re.fullmatch("[A-Za-z ]+", state),
            f"Unexpected route or state at {number}")
    date_label = "Fee Effective Date :"
    require(header.count(date_label) == 1, f"Check effective date at {number}")
    day, month, year = header[header.index(date_label) + 1].split("-")
    effective = date(int(year), MONTHS.index(month) + 1, int(day))
    require(effective <= date(2022, 3, 1), f"Future date at {number}")
    # Empty source rows are layout spacers. Preserve empty cells inside every real row.
    labels, *body = [row for row in table.rows if row]
    require(labels[:4] == ["Type of vehicle", "Single Journey", "Return Journey", "Monthly Pass"],
            f"Unexpected columns at {number}")
    require(len(labels) in (4, 5) and all(len(row) == len(labels) for row in body),
            f"Column count mismatch at {number}")
    require([row[0] for row in body] == CLASSES, f"Class mismatch at {number}")
    values = []
    for row in body:
        price = row[1]
        if price == "NA":
            values.append(None)
        else:
            require(re.fullmatch(r"[1-9]\d*\.\d{2}", price) and Decimal(price) > 0,
                    f"Invalid single price {number} {row[0]}")
            values.append(price)
    result = {"tisId": number, "name": name, "highway": highway, "state": state,
              "from": effective.isoformat(), "values": values}
    if name in TARGETS:
        subject, road, station = TARGETS[name]
        require(header[2:4] == [road, station] and item["SearchLoc"] == station,
                f"Check highway and historic station at {number}")
        require(None not in values, f"Partial target at {number}")
        result["subject"] = subject
    return result


def extract(path):
    require(path.is_file() and not path.is_symlink() and path.stat().st_size < 5_000_000,
            "Supply a local copy of the reviewed TIS data")
    raw = path.read_bytes()
    require(hashlib.sha256(raw).hexdigest() == DIGEST, "Unreviewed TIS archive version")
    records = [parse(item) for item in json.loads(raw)["d"]]
    require(len(records) == len({row["tisId"] for row in records}) == 712, "TIS ID count changed")
    targets = [row["subject"] for row in records if "subject" in row]
    require(len(targets) == len(set(targets)) == len(TARGETS), "Missing or repeated target plaza")
    return records


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("raw", type=Path)
    parser.add_argument("--emit", action="store_true", help="Print the extracted evidence to stdout")
    args = parser.parse_args()
    result = extract(args.raw)
    if args.emit:
        sys.stdout.write("[\n" + ",\n".join(json.dumps(row) for row in result) + "\n]\n")
    else:
        verified = json.loads(Path(__file__).with_name("audit-tis.json").read_text(encoding="utf-8"))
        require(result == verified, "TIS verification file differs from the archived tables")
        count = sum(price is not None for row in result for price in row["values"])
        print(f"Matched {count} dated fares and {len(result) * 7 - count} NA cells in {len(result)} tables")

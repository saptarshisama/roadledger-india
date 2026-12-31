"""Verify six historical NHAI fee tables and twenty IHMCL directory rows offline.

Run with pypdfium2 5.13.0 and a directory containing the source IDs without
the nr- prefix as PDF names. See docs/phase2/national-rates.md.
"""

from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path
import json
import re

import pypdfium2 as pdf


HERE = Path(__file__).resolve().parent

# Source ID suffix, catalogue subject, PDF page, bounding rectangle in page points
# (left, bottom, right, top), start of printed financial year or None, PDF digest.
TABLES = [
    ("brij-2014", "brijghat", 36, (266, 254, 312, 454), 2014,
     "8f0f6e225329e488f406ed452e9844830381e0b592c42ee181073d05cc765edd"),
    ("brij-2015", "brijghat", 37, (266, 267, 312, 470), 2015,
     "484cc396f72597590520ffa6a8d618307b27e1e9855bb98f429758c64e6579a0"),
    ("dankuni-2017", "dankuni", 40, (277, 303, 322, 503), 2017,
     "49689d4a88187a784f73723977487f001e09cbaa91f282323bb2dcf22a620b6a"),
    ("dankuni-2021", "dankuni", 42, (275, 211, 322, 446), 2021,
     "3fde294510ba7b5ddc322337534285f0792553d9cdf8da9885617514864ab637"),
    ("tundla-2013", "tundla", 35, (264, 306, 310, 571), None,
     "a74fea5130ae9e7ac4797583a9ca02f97739974d21b3aba7081e9ce278464e37"),
    ("khandi", "khandi-obri", 1, (241, 298, 277, 488), None,
     "442f8d8647d12bd22e6ab713a44ebae3cd039f50f1517da86a38f7cf3a3ac4f2"),
]


def classes(subject):
    heavy = ["MAV (4–6 axles) / HCM / EME"]
    if subject == "brijghat":
        heavy = ["MAV / HCM (4–6 axles)"]
    if subject == "khandi-obri":
        heavy = ["MAV (4–6 axles)", "HCM / EME"]
    return [
        "Car / Jeep / Van / LMV", "LCV / LGV / Minibus",
        "Bus / Truck (2 axles)" if subject in {"brijghat", "khandi-obri"}
        else "Bus / Truck (up to 2 axles)",
        "MAV (3 axles)" if subject == "tundla" else "3-axle commercial",
        *heavy, "Oversized (7+ axles)",
    ]


def require(passes, reason):
    if not passes:
        raise ValueError(reason)


def check_stations(folder):
    data = json.loads((HERE / "national-stations.json").read_text(encoding="utf-8"))
    raw = (folder / "ihmcl.pdf").read_bytes()
    require(sha256(raw).hexdigest() ==
            "409f9ffc00263a1f6a31afc934fb46f0f10811c5fa368b64e743e2b7c270da43",
            "IHMCL directory changed")
    matches = data["stations"]
    require(len(matches) == len({r["code"] for r in matches}) ==
            len({r["subject"] for r in matches}) == 20, "Station set changed")
    with pdf.PdfDocument(raw) as doc:
        for row in matches:
            page, serial = re.fullmatch(r"PDF p\. (\d+), serial (\d+)", row["locator"]).groups()
            sheet = doc[int(page) - 1]
            text = sheet.get_textpage().get_text_bounded().replace("\r", "")
            prefix = " ".join([serial, row["code"], row["name"], row["state"], row["district"]])
            # The section can wrap onto another physical line. Stop at the next serial.
            item = re.search(r"^" + re.escape(prefix) + r"\s.*?(?=^\d+ \d+ |\Z)",
                             text, flags=re.MULTILINE | re.DOTALL)
            require(item and f' {row["highway"]} ' in item.group(0),
                    f'{row["subject"]} row fields changed')
            require(row["sources"] == ["nr-ihmcl-directory"], "Station evidence changed")
    print(f"Matched {len(matches)} IHMCL directory rows.")


def verify(folder, dataset):
    data = json.loads(dataset.read_text(encoding="utf-8"))
    sources = {s["id"]: s for s in data["sources"]}
    require(len(sources) == len(data["sources"]) == len(TABLES), "Source set changed")
    dated = undated = 0
    for key, subject, page, region, year, digest in TABLES:
        source_id = "nr-" + key
        source = sources[source_id]
        raw = (folder / (key + ".pdf")).read_bytes()
        require(sha256(raw).hexdigest() == digest, f"{key} PDF changed")
        require(source["url"].startswith("https://nhai.gov.in/nhai/"), f"{key} publisher")
        require(source["url"].endswith(f"#page={page}"), f"{key} page")
        require(source["status"] == "official", f"{key} source state")
        with pdf.PdfDocument(raw) as doc:
            sheet = doc[page - 1]
            text = sheet.get_textpage()
            fees = text.get_text_bounded(*region).split()
            if year:
                period = f"{year}-{(year + 1) % 100:02d}"
                require(period in text.get_text_bounded().replace("–", "-"), f"{key} missing FY")
                require(source["period"] == "FY " + period.replace("-", "–"), f"{key} source period")
        records = data["rates" if year else "observations"]
        rows = [r for r in records if r["sources"] == [source_id]]
        require([r["vehicle"] for r in rows] == classes(subject), f"{key} vehicles")
        require([r["amount"] for r in rows] == fees, f"{key} amount mismatch")
        for row in rows:
            require(row["subject"] == subject, f"{key} subject")
            if year:
                require(row["status"] == "official", f"{key} status")
                require(row["from"] == f"{year}-04-01", f"{key} from")
                require(row["to"] == f"{year + 1}-03-31", f"{key} to")
                dated += 1
            else:
                require(not {"from", "to", "asOf"}.intersection(row), f"{key} invented dates")
                require(row["period"] == source["period"], f"{key} source period")
                undated += 1
    require(len(data["rates"]) == dated and len(data["observations"]) == undated, "Unmapped rows")
    print(f"Matched {len(TABLES)} NHAI PDFs, {dated} dated and {undated} undated one-way fees.")


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    parser.add_argument("--dataset", type=Path, default=HERE / "national-rates.json")
    args = parser.parse_args()
    verify(args.directory, args.dataset)
    check_stations(args.directory)

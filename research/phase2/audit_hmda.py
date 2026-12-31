"""Independent Hyderabad tariff re-extraction. Reads only the specified local PDF."""

import argparse
import hashlib
import json
from pathlib import Path
import re
import sys

import pypdfium2 as pdf


SOURCE = "https://www.hmda.gov.in/wp-content/uploads/2020/07/ORR-Toll-Rates-for-2024.pdf"
DIGEST = "4811843141a707d12e2601d9774757ec40e591822ddf58f5f9a3f69f5a76799f"
CODES = "1 1A 2 3 4 4A 5 6 7 8 9 10 11 12 13 14 15 16 17 18 18A 19".split()
ROW_NAMES = [
    "Kokapet", "Neopolis", "Edula nagulapally", "Patancheru", "Sultanpur", "Mallampet",
    "Dindigal/ Saragudem", "Medchal", "Shamirpet", "Keesara", "Ghatkesar", "Taramptipet",
    "Pedda Amberpet", "Bonguluru", "Raviryal", "Tukkuguda", "Pedda Golconda", "Shamshabad",
    "Rajendra Nagar", "TGPA", "Narsingi", "Nanakramguda",
]
CLASSES = [
    "Car/Jeep/Van/LMV", "LCV/Mini Bus", "Bus/ 2 Axle truck", "3 axle trucks",
    "Heavy construction machinery/Earth moving equipment 4/5/6 axle trucks",
    "Oversized vehicles ( 7 or more axles)",
]


def require(ok, detail):
    if not ok:
        raise ValueError(detail)


def extract_table(text, page):
    lines = text.get_text_bounded().splitlines()
    marker = f"page {page}"
    require(lines[0].split() == CODES, f"{marker} column codes")
    # One minor source spelling difference. The row and column share code 1A.
    headers = ["Neopolise" if name == "Neopolis" else name for name in ROW_NAMES]
    require(lines[1] == "S No Name of IC " + " ".join(headers), f"{marker} column headers")
    require(lines[24] == "O/D", f"{marker} matrix orientation")
    heading = " ".join(line.strip() for line in lines[25:])
    vehicle = CLASSES[page - 1]
    require(heading == "(Rate Matrix 2024-25) " + vehicle, f"{marker} class or period")
    values = []
    for number, (code, name) in enumerate(zip(CODES, ROW_NAMES, strict=True)):
        line = lines[2 + number]
        cursor = text.search(line[:21]).get_next()
        require(cursor, f"{marker}, origin {code} missing")
        # Measure the baseline at the row's code. Page 5 uses different row heights.
        y = text.get_charbox(cursor[0])[1]
        label = text.get_text_bounded(2, y - 3, 95, y + 7).strip()
        require(label == code + " " + name, f"{marker}, origin {code} got {label!r}")
        row = []
        for col, target in enumerate(CODES):
            center = 110.5 + col * 29.04
            cell = text.get_text_bounded(center - 13, y - 3, center + 13, y + 7).strip()
            require(re.fullmatch("[0-9]+", cell), f"{marker}, {code} to {target} got {cell!r}")
            row.append(int(cell))
        # Reject a layout or decoding anomaly even when the remaining cells look plausible.
        require(line == label + " " + " ".join(map(str, row)), f"{marker} row {code} mismatch")
        values.append(row)
    return {"page": page, "vehicle": vehicle, "values": values}


def extract(path):
    require(path.is_file() and not path.is_symlink() and path.stat().st_size < 2_000_000,
            "Supply a local copy of the reviewed HMDA PDF")
    raw = path.read_bytes()
    require(hashlib.sha256(raw).hexdigest() == DIGEST, "Unreviewed PDF version")
    doc = pdf.PdfDocument(raw)
    tables = []
    try:
        require(len(doc) == len(CLASSES), "Unexpected page count")
        for index in range(len(doc)):
            page = doc[index]
            text = page.get_textpage()
            try:
                tables.append(extract_table(text, index + 1))
            finally:
                text.close()
                page.close()
    finally:
        doc.close()
    return {"source": SOURCE, "sha256": DIGEST, "codes": CODES, "names": ROW_NAMES, "classes": tables}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pdf", type=Path)
    parser.add_argument("--emit", action="store_true", help="Print the extracted evidence to stdout")
    args = parser.parse_args()
    result = extract(args.pdf)
    if args.emit:
        sys.stdout.write(json.dumps(result, separators=(",", ":")) + "\n")
    else:
        stored = json.loads(Path(__file__).with_name("audit-hmda.json").read_text(encoding="utf-8"))
        require(result == stored, "HMDA verification file differs from the primary document")
        print("Matched 2,904 cells, 22 origin and destination labels and six vehicle classes")

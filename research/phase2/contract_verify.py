"""Offline checks for the December 2026 collection review. See docs/phase2/collection.md."""
import argparse
from datetime import datetime
from decimal import Decimal
from hashlib import file_digest, sha256
from html import unescape
import json
from pathlib import Path
import re

import pypdfium2 as pdf

HERE = Path(__file__).resolve().parent
HASHES = {
    "nse.pdf": "ed41c1aa3751735d19ddf3002cdb771ba6eb29e587b197aea5e09310867803fa",
    "kpmg.pdf": "885c529303c33cc935ac89e895b652f40af5ae4a1a4c4e1934a8c6249cd4fe0c",
    "private.pdf": "68f95eb2aa583cdd37791437651008cf494db2fdbc07a9e514256b90e76a0159",
    "sign.pdf": "c13f49d3af7a6d4d3f5f3cee1376aa5f00ed5aa3043e8f11c8fb84b914f21d57",
    "start.pdf": "35b17b1a57a23c23bdd2fc0c5fea4bdf6f7155e66ea21e18ba69f67cb2ddd4f8",
    "hmda.html": "97829db42cd508f63dc678e972c0c7e6ae3edcd7dc61cabc10842b182f09603f",
    "mepq.pdf": "f91ed7802e11a4c24f056e85856fa0b67abf14f611d1733cb26d59967e9e6a62",
    "mep.pdf": "3810222e766bcffd9914a8e9f78c1340bc1fab56b5e783652085b7f0281321e3",
    "mepdrhp.pdf": "f4d7442e370e49d658cf2ab390a02112b8de6148d073d67798f3156ecd608dbc",
    "mepgur.pdf": "9178458d57d41fbb0b523dd4c83263f7a5245653805d533665d0b646fbca44f3",
    "mepend.pdf": "b6bd7b0bab5e4f771124cee9fdd89f2d558baf1abcb5c3863c77c3116aa3ea0a",
    "mep15.pdf": "bcb82d4053b6fa7be88e35f752680f7dcc2429d197727c14104b072361dd9286",
    "ntis.pdf": "2e532f5da6c3e84d6e0ac80fd77850fa15c038f700752bde9e2ce70d4e42d273",
    "kaithal.pdf": "762aef0f161b8e2707068ea1ba6a64929bcd695bf13fac6a59a877a1044205bb",
    "hapur.pdf": "7424d3922b8b69078da7188671fa1220c757d1c1e3abc2c06cf255e441e01c40"
}
# Project, company, heading label, agreement page, fees page and maintenance-assumption page.
GRANTS = [
    ("agra-etawah", "aetl", "AETL", 169, 170, 53),
    ("gulabpura-chittorgarh", "cgtl", "CGTL", 178, 179, 98),
    ("hapur-moradabad", "ihmtl", "IRB HMTL", 185, 187, 86),
    ("goa-border-kundapur", "iwtl", "IRB WTL", 193, 195, 39),
    ("kishangarh-gulabpura", "kgtl", "KGTL", 201, 202, 80),
    ("kaithal-rajasthan", "ktl", "KTL", 208, 210, 73),
    ("solapur-yedeshi", "sytl", "SYTL", 217, 218, 92),
    ("udaipur-gujarat", "utl", "UTL", 226, 227, 60),
    ("yedeshi-aurangabad", "yatl", "YATL", 233, 235, 46),
    ("palsit-dankuni", "pdtpl", "PDTPL", 241, 242, 66),
    ("nehru-orr", "igepl", "IRB GEPL", 248, 249, 72),
]


def require(test, message):
    if not test:
        raise ValueError(message)


def page(folder, name, number):
    with pdf.PdfDocument(folder / (name + ".pdf")) as document:
        p = document[number - 1]
        content = p.get_textpage()
        text = " ".join(content.get_text_range().split())
        content.close()
        p.close()
        return text


def find_amount(text, pattern):
    match = re.search(pattern, text)
    require(match, pattern)
    return Decimal(match.group(1))


def check(folder, rows, facts):
    for filename, digest in HASHES.items():
        with (folder / filename).open("rb") as file:
            require(file_digest(file, sha256).hexdigest() == digest, "Changed source " + filename)
    require(len(rows) == 33, "Contract coverage changed")
    manager = page(folder, "nse", 10)
    definitions = page(folder, "nse", 9) + " " + manager
    require("Project Manager IRB Infrastructure Developers Limited" in manager, "Manager")
    require("Project Manager is responsible for operating the toll collection system"
            in page(folder, "nse", 160), "Toll system responsibilities")
    for project, org, name, heading, fees, maintenance in GRANTS:
        for kind, party, citation in [("right", org, "cc-" + org), ("system", "irb", "cc-irb-system")]:
            require(sum(r["subject"] == project and r["organizationId"] == party
                        and r["kind"] == kind and citation in r["sources"] for r in rows) == 1, project)
        right = next(r for r in rows if r["subject"] == project and r["kind"] == "right")
        system = next(r for r in rows if r["subject"] == project and r["kind"] == "system")
        section = page(folder, "nse", heading)
        start = "Agreement " + ("among " if org == "igepl" else "between ") + name
        signing = re.search(re.escape(start) + r".{0,30}?dated ([A-Za-z]+ \d+, \d{4})", section)
        require(signing, project)
        date = datetime.strptime(signing.group(1), "%B %d, %Y")
        require(f"{date.day} {date:%B %Y}" in right["notes"], project + " signing")
        pia = {"igepl": "August 2, 2023", "pdtpl": "May 19, 2022"}.get(org, "February 3, 2020")
        place = definitions.index(pia)
        require((name in definitions[place:place+200]) == (org in ("igepl", "pdtpl")), project)
        date = datetime.strptime(pia, "%B %d, %Y")
        require(f"{date.day} {date:%B %Y}" in system["notes"], project + " project manager")
        clause = page(folder, "nse", fees)
        require("sole and exclusive right to demand, collect" in clause, project)
        require(("Appointed Date" if org == "igepl" else "commercial operation date") in clause, project)
        fund = org in ("ktl", "kgtl", "ihmtl", "sytl", "cgtl")
        valuation = page(folder, "kpmg" if fund else "private", maintenance)
        source = "cc-fund-maintenance" if fund else "cc-trust-maintenance"
        require(source in system["sources"], project + " maintenance source")
        term = re.search(r"(?:Upto FY(\d{4}), )?" + org.upper()
                         + r" has entered into a fixed price .{1,110}?maintenance with IRB Infrastructure"
                         + r" Developers Limited [^.]{1,70}", valuation)
        require(term, project + " manager name")
        if fund:
            require("entire concession period" in term.group(), project + " term")
            period = "through the concession term"
        else:
            require(term.group(1), project + " year")
            period = "up to FY " + term.group(1)
        require(period in system["notes"], project + " maintenance horizon")

    # Select the whole-term payment in millions. Do not multiply the rounded weekly figures.
    prospectus = " ".join(page(folder, "mepdrhp", i) for i in (171, 172))
    fy16 = page(folder, "mepq", 21)
    fy17 = page(folder, "mep", 13)
    amounts = {}
    for plaza in ("Brijghat", "Tundla", "Dankuni"):
        amounts[(plaza.lower(), "cc-mep-2014")] = find_amount(
            prospectus, plaza + r" Toll Plaza,.{1,100}?NHAI Collection of toll at.{0,180}?` ([0-9.]+) million") / 10
    for site, source, name, text in [
        ("gurau", "cc-gurau-term", "Garau", fy16),
        ("brijghat", "cc-mep-2016", "Brijghat", fy16),
        ("brijghat", "cc-mep-2017", "Brijghat", fy17),
    ]:
        amounts[(site, source)] = find_amount(
            text, name + r" Uttar Pradesh NHAI .{1,55}?(?:Rs|INR) ([0-9.]+) mn to be paid") / 10
    require("Gurau Uttar Pradesh NHAI 22nd July 2015" in page(folder, "mepgur", 10), "Gurau")
    require("31 July, 2016" in page(folder, "mepend", 4), "Gurau closure")
    html = unescape((folder / "hmda.html").read_text(encoding="utf-8"))
    amounts[("nehru-orr", "cc-hmda-eagle")] = find_amount(
        html, r"Eagle Infra India Ltd.{0,170}monthly remittance of ([0-9.]+) lakhs per month payable to HGCL") / 100
    for (site, source), amount in amounts.items():
        matches = [f for f in facts if f["subject"] == site and f["metric"] == "contractRemittance"
                   and source in f["sources"]]
        require(len(matches) == 1 and Decimal(matches[0]["amount"]) == amount, (site, source))
    print(f"{len(HASHES)} file digests, {len(GRANTS)} grant and manager pairs, {len(amounts)} amounts matched.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    args = parser.parse_args()
    check(args.directory, json.loads((HERE / "collection.json").read_text(encoding="utf-8"))["contracts"],
          json.loads((HERE / "supplement.json").read_text(encoding="utf-8-sig"))["facts"])

"""Check HMDA's printed matrix by ruled cells, independently of the PDFium audit."""
import hashlib
import json
from pathlib import Path
import sys
import pdfplumber

ROOT = Path(__file__).resolve().parent
digest = '4811843141a707d12e2601d9774757ec40e591822ddf58f5f9a3f69f5a76799f'
pdf = Path(sys.argv[1])
if hashlib.sha256(pdf.read_bytes()).hexdigest() != digest:
    raise ValueError('Review the new document before importing it')

with pdfplumber.open(pdf) as document:
    pages = [page.extract_table() for page in document.pages]
if len(pages) != 6 or any(len(page) != 25 or any(len(r) != 24 for r in page) for page in pages):
    raise ValueError('Unexpected matrix size')
codes = pages[0][1][2:]
names = [row[1].strip() for row in pages[0][3:]]
labels = {label: label.lower() for label in ['Patancheru', 'Medchal', 'Ghatkesar', 'Shamshabad']}
stops = [{'code': code, 'name': name, **({'plazaId': labels[name]} if name in labels else {})}
         for code, name in zip(codes, names)]
classes = []
for n, page in enumerate(pages, 1):
    if page[0][0].splitlines() != ['O/D', '(Rate Matrix 2024-25)'] or page[1][2:] != codes:
        raise ValueError(f'Unexpected header at page {n}')
    if [r[0] for r in page[3:]] != codes or [r[1].strip() for r in page[3:]] != names:
        raise ValueError(f'Unexpected station order at page {n}')
    values = [[int(cell) for cell in row[2:]] for row in page[3:]]
    if any((value == 0) != (i == j) or value != values[j][i]
           for i, row in enumerate(values) for j, value in enumerate(row)):
        raise ValueError(f'Check station pair at page {n}')
    classes.append({'page': n, 'vehicle': ' '.join(page[0][2].split()), 'values': values})

audit = json.loads((ROOT/'audit-hmda.json').read_text(encoding='utf-8-sig'))
for key, actual in [('sha256', digest), ('codes', codes), ('names', names), ('classes', classes)]:
    expected = audit[key].lower() if key == 'sha256' else audit[key]
    if expected != actual:
        raise ValueError('Independent check failed for ' + key)
for vehicle in classes:
    vehicle['amounts'] = [[str(v) if i != j else None for j, v in enumerate(row)]
                          for i, row in enumerate(vehicle.pop('values'))]
matrix = {'id':'orr-fy24', 'subject':'nehru-orr', 'period':'FY 2024–25', 'stops': stops,
          'classes': classes, 'sources':['hmda-matrix'],
          'notes':'Historical origin–destination fares in nominal rupees. The printed diagonal zeros are excluded. Interchange 1A follows the row spelling Neopolis.'}
payload = json.dumps(matrix, ensure_ascii=False, separators=(',', ':')) + '\n'
output = ROOT/'hmda.json'
if '--write' in sys.argv:
    output.write_text(payload, encoding='utf-8', newline='\n')
elif output.read_text(encoding='utf-8') != payload:
    raise ValueError('Output differs')
print('All 2,904 cells matched the independent extraction. Included 2,772 directional fares.')

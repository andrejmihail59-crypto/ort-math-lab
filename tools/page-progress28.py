"""Reconcile the local 26 page ledger by raster digest, never by file totals."""
import csv
import sys
from collections import Counter
from pathlib import Path

docs = Path(__file__).resolve().parents[1] / 'docs'


def records(file):
    with file.open(encoding="utf-8-sig", newline="") as source:
        return list(csv.DictReader(source))


def reconcile(folder):
    pages = {(r['Файл'], int(r['Страница'])): r['SHA256 растра']
             for r in records(folder / 'pages.csv')}
    if not all(pages.values()):
        raise ValueError('Empty raster digest')
    queue = [(r['Файл'], int(r['Страница'])) for r in records(folder / 'todo.csv')]
    pending = {pages[key] for key in queue if key in pages}
    unavailable = [key for key in queue if key not in pages]
    sources = {digest for (name, _), digest in pages.items() if not name.startswith('215-')}
    # Only confirmed page ranges. One row in a registry is insufficient to
    # close an arbitrary page. Pages containing only passage text are accounted for explicitly.
    done = {('02-1', 15), ('02-1', 21), ('02-3', 13), ('02-3', 19)}
    done.update(('03-2', page) for page in range(1, 11))
    done.add(('06-1', 15))
    done.add(('06-1', 17))
    done.add(('06-1', 21))
    done.add(('04-2', 5))  # First passage starts here. Page 11 also starts the paired passage.
    done.update(('04-3', page) for page in range(13, 21))
    done.update(('04-4', page) for page in range(5, 15))  # 13 repeats 12, with rotation
    done.update(('05-4', page) for page in range(1, 4))
    done.update(('05-3', page) for page in (1, 3, 4, 5, 6))
    done.update(('04-4', page) for page in (1, 2, 3, 4, 26))
    done.update(('05-1', page) for page in range(15, 29))
    done.update(('215-3', page) for page in range(10, 35))
    done.update(('215-3', page) for page in range(35, 51))
    done.update(('215-2', page) for page in [13, 14, *range(16, 20)])
    done.update(('215-2', page) for page in [*range(20, 31), *range(35, 44)])  # Subject previews stay in REVIEW.
    done.update(('215-3', page) for page in [6, *range(64, 78)])
    done.update(('04-4', page) for page in range(15, 26))
    done.update(('215-3', page) for page in [*range(1, 6), *range(7, 10), *range(51, 64)])
    done.update(('215-2', page) for page in [*range(1, 7), 15, *range(44, 49)])
    done.update(('215-2', page) for page in [*range(7, 13), *range(31, 35)])
    done.update(('04-7', page) for page in range(1, 8))
    for table in ['registry27', 'aliases27', 'registry28', 'aliases28']:
        for row in records(docs / (table + '.csv')):
            doc, page = row['pdf'], int(row['page'])
            if ((doc == '01-2' and 11 <= page <= 19) or
                (doc == '02-1' and 1 <= page <= 30) or
                (doc == '02-2' and 1 <= page <= 14) or
                (doc == '02-3' and 1 <= page <= 21) or
                (doc == '03-1' and (1 <= page <= 14 or 25 <= page <= 29)) or
                (doc == '03-3' and 1 <= page <= 24) or
                (doc == '03-4' and 1 <= page <= 6) or
                (doc == '04-2' and (1 <= page <= 16 or page == 19)) or
                (doc == '04-3' and 1 <= page <= 12) or
                (doc == '06-1' and 1 <= page <= 28) or
                (doc == '06-2' and 1 <= page <= 8) or
                (doc == '06-3' and 1 <= page <= 10) or
                (doc == '06-4' and 1 <= page <= 5) or
                (doc == '06-5' and 1 <= page <= 10) or
                (doc == '19.4-1' and 1 <= page <= 10 and (doc, page) in pages) or
                (doc == '06-6' and page == 6 and row['number'] == '20')):
                done.add((doc, page))
    resolved = pending.intersection(pages[key] for key in done)
    remaining = pending - resolved
    print('All distinct readable pages:', len(set(pages.values())))
    print('Queue before, resolved since 26, pending:', len(pending), len(resolved), len(remaining))
    print('Six archives, unique and pending:', len(sources), len(sources & remaining))
    print('Unavailable outside the raster index:', len(unavailable))
    print('Remaining by original queue document:',
          dict(Counter(key[0] for key in queue if pages.get(key) in remaining)))


if __name__ == '__main__':
    reconcile(Path(sys.argv[1]))

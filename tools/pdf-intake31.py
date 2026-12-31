"""Private PDF queue, independent of the published item bank. Requires PyMuPDF.
python tools/pdf-intake31.py --out /private/q.csv 08-1=/private/a.pdf
python tools/pdf-intake31.py --prior /private/q.csv --out /private/q2.csv 08-2=/private/b.pdf
Supply extracted, readable PDFs. Do not add files, output or OCR text to Git.
"""
import argparse
import csv
import hashlib
from pathlib import Path
import re
import sys
import fitz

FIELDS = ["document", "page", "status", "raster31", "matches", "engine"]
ENGINE = "gray1150-v1-" + fitz.VersionBind


def queue(documents, prior=None):
    # Never reinterpret the older raster hashes. Compare only matching engines.
    seen, names = {}, set()
    if prior:
        with prior.open(encoding="utf-8-sig", newline="") as source:
            rows = csv.DictReader(source)
            if rows.fieldnames != FIELDS:
                raise ValueError("Expected a 31 private queue")
            for row in rows:
                if row["engine"] != ENGINE:
                    raise ValueError("Use the same renderer or rebuild the private queue")
                names.add(row["document"])
                if row["raster31"]:
                    seen.setdefault(row["raster31"], row["document"] + "/" + row["page"])
                yield row
    for spec in documents:
        name, separator, file = spec.partition("=")
        if not separator or not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9_-]*", name) or name in names:
            raise ValueError("Use a unique alphanumeric document code, for example 08-2")
        names.add(name)
        try:
            doc = fitz.open(filename=file)
        except (OSError, RuntimeError, ValueError):
            yield dict(zip(FIELDS, [name, "", "OPEN_ERROR", "", "", ENGINE]))
            continue
        with doc:
            if not doc.is_pdf or not doc.page_count:
                yield dict(zip(FIELDS, [name, "", "INVALID_PDF", "", "", ENGINE]))
                continue
            for index in range(doc.page_count):
                row = dict(zip(FIELDS, [name, str(index+1), "LOCKED", "", "", ENGINE]))
                if doc.needs_pass:
                    yield row
                    continue
                try:
                    page = doc[index]
                    size = max(page.rect.width, page.rect.height)
                    if size <= 0:
                        raise ValueError("Empty page")
                    scale = 1150 / size
                    image = page.get_pixmap(matrix=fitz.Matrix(scale, scale), colorspace=fitz.csGRAY, alpha=False)
                    h = hashlib.sha256(f"{image.width}x{image.height}:".encode())
                    h.update(image.samples)
                    key = row["raster31"] = h.hexdigest()
                    row["matches"] = seen.get(key, "")
                    # Identical pixels are a triage hint, never a completion decision.
                    row["status"] = "COMPARE" if row["matches"] else "REVIEW"
                    seen.setdefault(key, f"{name}/{index+1}")
                except (RuntimeError, ValueError, IndexError):
                    row["status"] = "RENDER_ERROR"
                yield row


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--prior", type=Path)
    cli.add_argument("--out", type=Path, required=True)
    cli.add_argument("documents", nargs="+", metavar="CODE=FILE")
    args = cli.parse_args()
    if Path(__file__).resolve().parents[1] in args.out.resolve().parents:
        cli.error("Keep the private queue outside the repository")
    rows = list(queue(args.documents, args.prior))
    with args.out.open("x", newline="", encoding="utf-8") as dest:
        writer = csv.DictWriter(dest, fieldnames=FIELDS)
        writer.writeheader()
        writer.writerows(rows)
    for status in sorted({row["status"] for row in rows}):
        print(status, sum(row["status"] == status for row in rows))
    return int(any(row["status"] not in ("REVIEW", "COMPARE") for row in rows))


if __name__ == "__main__":
    sys.exit(main())

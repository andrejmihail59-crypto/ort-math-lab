"""Run with python3 tests/pdf_intake31.py in an environment with PyMuPDF."""
import csv
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

import fitz


class IntakeTest(unittest.TestCase):
    def test_append_and_protection(self):
        tool = Path(__file__).resolve().parents[1] / 'tools/pdf-intake31.py'
        with tempfile.TemporaryDirectory() as tmp:
            folder = Path(tmp)
            src = folder / 'new.pdf'
            locked = folder / 'locked.pdf'
            previous = folder / 'previous.csv'
            current = folder / 'next.csv'
            with fitz.open() as doc:
                for text in ['A', 'B']:
                    doc.new_page().insert_text((40, 40), text)
                doc.save(src)
                doc.save(locked, encryption=fitz.PDF_ENCRYPT_AES_256,
                         user_pw='sample', owner_pw='owner-test')
            cmd = [sys.executable, str(tool)]
            subprocess.run(cmd + ['--out', previous, f'01-1={src}'], check=True)
            old = previous.read_bytes()
            result = subprocess.run(cmd + ['--out', current, '--prior', previous,
                                           f'02-1={src}', f'02-2={locked}', f'02-3={folder / "missing.pdf"}'])
            self.assertEqual(result.returncode, 1)
            self.assertEqual(old, previous.read_bytes())
            with current.open(encoding='utf8') as handle:
                rows = list(csv.DictReader(handle))
            self.assertEqual([r['status'] for r in rows],
                             ['REVIEW', 'REVIEW', 'COMPARE', 'COMPARE', 'LOCKED', 'LOCKED', 'OPEN_ERROR'])
            self.assertEqual([r['matches'] for r in rows[2:4]], ['01-1/1', '01-1/2'])
            self.assertTrue(all(not r['raster31'] for r in rows[4:]))
            self.assertNotIn(tmp, current.read_text())
            result = subprocess.run(cmd + ['--out', previous, f'03-1={src}'], capture_output=True)
            self.assertNotEqual(result.returncode, 0)
            self.assertEqual(old, previous.read_bytes())


if __name__ == '__main__':
    unittest.main()

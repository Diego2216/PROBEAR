"""Synthetic OCR diagnostic, no account data. Requires existing Pillow, Node and Tesseract."""
import argparse
import json
from pathlib import Path
import subprocess
import tempfile
from PIL import Image, ImageDraw, ImageFont


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--font', required=True, help='Path to a local trusted font')
    args = parser.parse_args()
    engine = Path(__file__).resolve().with_name('ocr-candidate.cjs')
    results = []
    with tempfile.TemporaryDirectory() as directory:
        for bg, fg, size, label in [(255, 0, 100, 'claro-grande'), (22, 225, 60, 'escuro-medio'), (45, 175, 32, 'escuro-pequeno')]:
            for value in [0, 7, 42, 100]:
                im = Image.new('L', (300, 140), bg)
                font = ImageFont.truetype(args.font, size)
                ImageDraw.Draw(im).text((150, 70), str(value), font=font, fill=fg, anchor='mm')
                file = Path(directory) / f'{label}-{value}.pgm'
                im.save(file)
                run = subprocess.run(['node', str(engine), str(file)], capture_output=True, text=True, check=True, timeout=10)
                result = json.loads(run.stdout)['result']
                results.append({'fixture': label, 'expected': value, 'result': result})
    correct = sum(x['result'] is not None and x['result']['candidate'] == x['expected'] for x in results)
    rejected = sum(x['result'] is None for x in results)
    wrong = len(results) - correct - rejected
    print(json.dumps({'scope': 'synthetic-only', 'correct': correct, 'rejected': rejected, 'wrong': wrong, 'results': results}, indent=2))
    return 1 if wrong else 0


if __name__ == '__main__':
    raise SystemExit(main())

"""Build the Storybook-only lookup shards from Japan Post's UTF-8 ZIP archive."""
import argparse
import csv
import io
import json
from pathlib import Path
from zipfile import ZipFile

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("archive", type=Path, help="Japan Post's utf_ken_all.zip")
archive = parser.parse_args().archive
destination = Path(__file__).resolve().parents[1] / "stories" / "assets" / "japan-postal"
shards = [{"localities": [], "codes": {}} for _ in range(10)]
indices = [{} for _ in shards]

with ZipFile(archive) as zipped, zipped.open("utf_ken_all.csv") as member:
    for row in csv.reader(io.TextIOWrapper(member, encoding="utf-8-sig", newline="")):
        code = row[2]
        if len(row) != 15 or len(code) != 7 or not code.isascii() or not code.isdigit():
            raise ValueError("Unexpected Japan Post CSV record")
        digit = int(code[0])
        shard = shards[digit]
        area = (row[6], row[7])
        if area not in indices[digit]:
            indices[digit][area] = len(shard["localities"])
            shard["localities"].append(area)
        candidate = [indices[digit][area], row[8]]
        entries = shard["codes"].setdefault(code[1:], [])
        if candidate not in entries:
            entries.append(candidate)

if sum(len(shard["codes"]) for shard in shards) < 100_000:
    raise ValueError("Expected Japan Post's nationwide data")

destination.mkdir(parents=True, exist_ok=True)
def encode(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"))

for digit, shard in enumerate(shards):
    lines = [encode(key) + ":" + encode(entries) for key, entries in sorted(shard["codes"].items())]
    (destination / f"{digit}.json").write_text(
        '{"localities":' + encode(shard["localities"]) + ',"codes":{\n' + ",\n".join(lines) + "\n}}\n",
        encoding="utf-8",
    )

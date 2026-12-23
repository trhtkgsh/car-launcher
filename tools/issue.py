"""Writes maps.json, the list that the launcher reads before it updates its maps.

    python issue.py FOLDER https://github.com/OWNER/NAME [previous maps.json]

FOLDER holds israel.pmtiles and israel.nav. They get a name with their date, so that a car in the middle of a
download never receives half of one map and half of another.
"""
import gzip
import hashlib
import json
import pathlib
import struct
import sys


def section(path, start, length):
    with open(path, "rb") as file:
        file.seek(start)
        return file.read(length)


def date_of(path):
    if path.suffix == ".nav":
        head = section(path, 0, 32)
        assert head[:8] == b"CARNAV\x00\x01", "not a navigation file"
        return json.loads(section(path, *struct.unpack("<qq", head[16:32])))["date"]
    head = section(path, 0, 127)
    assert head[:8] == b"PMTiles\x03", "not a map file"
    return json.loads(gzip.decompress(section(path, *struct.unpack("<QQ", head[24:40]))))["planet_date"]


def main():
    folder, repository = pathlib.Path(sys.argv[1]), sys.argv[2]
    before = {f["name"]: f for f in json.loads(pathlib.Path(sys.argv[3]).read_text("utf-8"))["files"]} if len(sys.argv) > 3 else {}
    files = []
    for name in ("israel.pmtiles", "israel.nav"):
        path = folder / name
        date, size = date_of(path), path.stat().st_size
        if name in before:  # A broken build must not reach a car.
            assert 0.8 < size / before[name]["size"] < 1.3, f"{name}: {size} bytes, was {before[name]['size']}"
            assert date >= before[name]["date"], f"{name}: older than the published one"
        with open(path, "rb") as file:
            digest = hashlib.file_digest(file, "sha256").hexdigest()
        dated = f"{path.stem}-{date}{path.suffix}"
        path.rename(folder / dated)
        files.append({"name": name, "date": date, "url": f"{repository}/releases/download/maps/{dated}", "size": size, "sha256": digest})
    (folder / "maps.json").write_text(json.dumps({"files": files}, indent=1) + "\n", "utf-8")
    print(json.dumps(files, indent=1))


if __name__ == "__main__":
    main()

"""Cuts a region out of the Protomaps world map (PMTiles v3) without downloading the rest.

    python extract_map.py --size                 only reports the download size
    python extract_map.py maps/israel.pmtiles    downloads and verifies

Data: OpenStreetMap contributors, ODbL. The map must show that credit.
"""
import argparse
import concurrent.futures
import datetime
import gzip
import json
import math
import os
import struct
import sys
import time
import urllib.error
import urllib.request

ISRAEL = (34.15, 29.40, 35.95, 33.45)  # west, south, east, north
HEADER = struct.Struct("<7sB11Q6B4iB2i")
MERGE_GAP = 64 * 1024
MAX_REQUEST = 8 * 1024 * 1024


def fetch(url, offset, length):
    for attempt in range(4):
        try:
            request = urllib.request.Request(url, headers={
                "Range": f"bytes={offset}-{offset + length - 1}", "User-Agent": "map-region-extractor/1.0"})
            with urllib.request.urlopen(request, timeout=60) as response:
                if response.status != 206:
                    raise OSError(f"server ignored the range request ({response.status})")
                data = response.read()
            if len(data) == length:
                return data
        except (urllib.error.URLError, OSError) as error:
            if attempt == 3:
                raise
            print("retry:", error, file=sys.stderr)
        time.sleep(2 ** attempt)
    raise OSError("incomplete download")


def read_directory(data):
    data, position = gzip.decompress(data), 0

    def varint():
        nonlocal position
        result = shift = 0
        while True:
            byte = data[position]
            position += 1
            result |= (byte & 127) << shift
            if byte < 128:
                return result
            shift += 7

    count = varint()
    ids, last = [], 0
    for _ in range(count):
        last += varint()
        ids.append(last)
    runs = [varint() for _ in range(count)]
    lengths = [varint() for _ in range(count)]
    offsets = []
    for i in range(count):
        value = varint()
        offsets.append(offsets[-1] + lengths[i - 1] if value == 0 and i else value - 1)
    return list(zip(ids, runs, lengths, offsets))


def write_directory(entries):
    out = bytearray()

    def varint(value):
        while value > 127:
            out.append(value & 127 | 128)
            value >>= 7
        out.append(value)

    varint(len(entries))
    last = 0
    for entry in entries:
        varint(entry[0] - last)
        last = entry[0]
    for column in (1, 2):
        for entry in entries:
            varint(entry[column])
    for i, entry in enumerate(entries):
        follows = i and entry[3] == entries[i - 1][3] + entries[i - 1][2]
        varint(0 if follows else entry[3] + 1)
    return gzip.compress(bytes(out), mtime=0)


def tile_id(z, x, y):
    result, side = (4 ** z - 1) // 3, 1 << z
    s = side >> 1
    while s:
        rx, ry = int(x & s > 0), int(y & s > 0)
        result += s * s * ((3 * rx) ^ ry)
        if ry == 0:
            if rx:
                x, y = side - 1 - x, side - 1 - y
            x, y = y, x
        s >>= 1
    return result


def wanted_tiles(box, max_zoom):
    west, south, east, north = box

    def column(lon, z):
        return int((lon + 180) / 360 * (1 << z))

    def row(lat, z):
        return int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * (1 << z))

    return sorted(tile_id(z, x, y) for z in range(max_zoom + 1)
                  for x in range(column(west, z), column(east, z) + 1)
                  for y in range(row(north, z), row(south, z) + 1))


def locate(url, header, wanted, pool):
    """Returns [(tile id, length, offset)] for the wanted tiles that exist."""
    import bisect
    found = []

    def visit(entries):
        leaves = []
        for i, (first, run, length, offset) in enumerate(entries):
            end = first + run if run else (entries[i + 1][0] if i + 1 < len(entries) else 1 << 62)
            low, high = bisect.bisect_left(wanted, first), bisect.bisect_left(wanted, end)
            if low < high:
                if run:
                    found.extend((wanted[k], length, offset) for k in range(low, high))
                else:
                    leaves.append((offset, length))
        for data in pool.map(lambda leaf: fetch(url, header["leaves"] + leaf[0], leaf[1]), leaves):
            visit(read_directory(data))

    visit(read_directory(fetch(url, header["root"][0], header["root"][1])))
    return sorted(found)


def requests_for(tiles):
    """Joins neighbouring tiles into fewer, larger requests."""
    spans = []
    for offset, length in sorted({(t[2], t[1]) for t in tiles}):
        if spans and offset - spans[-1][1] <= MERGE_GAP and offset + length - spans[-1][0] <= MAX_REQUEST:
            spans[-1][1] = max(spans[-1][1], offset + length)
        else:
            spans.append([offset, offset + length])
    return spans


def read_header(raw):
    fields = HEADER.unpack(raw)
    if fields[0] != b"PMTiles" or fields[1] != 3:
        raise ValueError("not a PMTiles v3 file")
    return {"root": fields[2:4], "meta": fields[4:6], "leaves": fields[6], "data": fields[8],
            "clustered": fields[13], "compression": fields[14:16], "type": fields[16], "zooms": fields[17:19]}


def build(path, box, max_zoom, header, metadata, tiles, blobs):
    entries, position, places = [], 0, {}
    with open(path + ".data", "wb") as data:
        for number, length, offset in tiles:
            if offset not in places:
                places[offset] = position
                data.write(blobs(offset, length))
                position += length
            place = places[offset]
            last = entries[-1] if entries else None
            if last and last[0] + last[1] == number and last[3] == place:
                last[1] += 1
            else:
                entries.append([number, 1, length, place])
    # Readers expect the root directory within the first 16 KiB, so the rest goes into leaves.
    size = 4096
    while True:
        leaves, root = bytearray(), []
        for i in range(0, len(entries), size):
            leaf = write_directory(entries[i:i + size])
            root.append([entries[i][0], 0, len(leaf), len(leaves)])
            leaves += leaf
        packed = write_directory(root)
        if len(packed) <= 16384 - HEADER.size:
            break
        size *= 2
    e7 = [round(v * 1e7) for v in box]
    start = HEADER.size + len(packed)
    offsets = (HEADER.size, len(packed), start, len(metadata), start + len(metadata), len(leaves),
               start + len(metadata) + len(leaves), position)
    with open(path + ".part", "wb") as out, open(path + ".data", "rb") as data:
        out.write(HEADER.pack(b"PMTiles", 3, *offsets, len(tiles), len(entries), len(places), 1, *header["compression"],
                              header["type"], 0, max_zoom, *e7, 10, (e7[0] + e7[2]) // 2, (e7[1] + e7[3]) // 2))
        out.write(packed + metadata + leaves)
        while chunk := data.read(1 << 20):
            out.write(chunk)
    os.remove(path + ".data")


def verify(path, tiles, blobs):
    """Reads every tile back through the written directories."""
    with open(path, "rb") as file:
        header = read_header(file.read(HEADER.size))

        def part(offset, length):
            file.seek(offset)
            return file.read(length)

        index = {}
        for _, _, length, offset in read_directory(part(*header["root"])):
            for first, run, size, place in read_directory(part(header["leaves"] + offset, length)):
                for k in range(run):
                    index[first + k] = (place, size)
        assert len(index) == len(tiles), "tile count differs"
        for number, length, offset in tiles:
            place, size = index[number]
            stored = part(header["data"] + place, size)
            assert stored == blobs(offset, length), f"tile {number} differs"
            gzip.decompress(stored)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("output", nargs="?")
    parser.add_argument("--size", action="store_true")
    parser.add_argument("--date", default=(datetime.date.today() - datetime.timedelta(days=1)).strftime("%Y%m%d"))
    parser.add_argument("--maxzoom", type=int, default=15)
    parser.add_argument("--box", type=lambda text: tuple(map(float, text.split(","))), default=ISRAEL, help="west,south,east,north")
    options = parser.parse_args()
    url = f"https://build.protomaps.com/{options.date}.pmtiles"
    header = read_header(fetch(url, 0, HEADER.size))
    assert header["compression"] == (2, 2), "expected gzip"
    with concurrent.futures.ThreadPoolExecutor(6) as pool:
        tiles = locate(url, header, wanted_tiles(options.box, options.maxzoom), pool)
        spans = requests_for(tiles)
        for z in range(options.maxzoom + 1):
            low, high = (4 ** z - 1) // 3, (4 ** (z + 1) - 1) // 3
            level = {t[2]: t[1] for t in tiles if low <= t[0] < high}
            print(f"zoom {z:2}: {len(level):6} tiles {sum(level.values()) / 1e6:8.1f} MB")
        print(f"map {options.date}: {sum(dict((t[2], t[1]) for t in tiles).values()) / 1e6:.1f} MB, "
              f"download {sum(b - a for a, b in spans) / 1e6:.1f} MB in {len(spans)} requests")
        if options.size or not options.output:
            return
        store = {}
        for (start, _), data in zip(spans, pool.map(lambda s: fetch(url, header["data"] + s[0], s[1] - s[0]), spans)):
            store[start] = data
        metadata = json.loads(gzip.decompress(fetch(url, *header["meta"])))
    metadata["planet_date"] = f"{options.date[:4]}-{options.date[4:6]}-{options.date[6:]}"
    starts = sorted(store)

    def blobs(offset, length):
        import bisect
        start = starts[bisect.bisect_right(starts, offset) - 1]
        return store[start][offset - start:offset - start + length]

    build(options.output, options.box, options.maxzoom, header, gzip.compress(json.dumps(metadata, ensure_ascii=False).encode(), mtime=0), tiles, blobs)
    verify(options.output + ".part", tiles, blobs)
    os.replace(options.output + ".part", options.output)
    print(f"written and verified: {options.output}, {os.path.getsize(options.output) / 1e6:.1f} MB")


if __name__ == "__main__":
    main()

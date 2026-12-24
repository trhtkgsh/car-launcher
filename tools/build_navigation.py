"""Turns OpenStreetMap data into the launcher's navigation file: roads, turn bans, places and addresses.

    python build_navigation.py israel-and-palestine-latest.osm.pbf maps/israel.nav [date of the data]

Needs: osmium, numpy, scipy. Data: OpenStreetMap contributors, ODbL.
The reader is platform/navigation/.../RoadMap.kt; both sides must agree on SECTIONS. What came later stands behind the sections and
in "meta", where older launchers do not look, so they can still read a new file.
"""
import collections
import datetime
import json
import math
import re
import struct
import sys

import numpy as np
import osmium
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

MAGIC = b"CARNAV\x00\x01"
SECTIONS = ["meta", "node_lat", "node_lon", "node_first", "node_wait", "arc_to", "arc_edge", "edge_length", "edge_speed", "edge_kind",
            "edge_flags", "edge_start", "edge_end", "edge_name", "edge_ref", "shape_first", "shapes", "bans", "cell_first", "cell_edges", "text_first", "texts",
            "place_lat", "place_lon", "place_kind", "place_name", "place_city", "house_first", "house_number", "house_lat", "house_lon",
            "key_first", "keys"]

KINDS = {  # kind, and the speed when the map names none
    "motorway": (0, 100), "motorway_link": (0, 60), "trunk": (1, 80), "trunk_link": (1, 50), "primary": (2, 65), "primary_link": (2, 45),
    "secondary": (3, 55), "secondary_link": (3, 40), "tertiary": (4, 45), "tertiary_link": (4, 35), "unclassified": (5, 38),
    "residential": (6, 28), "road": (6, 28), "living_street": (7, 14), "service": (8, 15)}
ROUNDABOUT, LINK, PRIVATE, CAUTION, TOLL = 1, 2, 4, 8, 16
CLOSED = {"no", "agricultural", "forestry", "agricultural;forestry", "emergency", "psv", "bus", "military"}
LIMITED = {"private", "customers", "destination", "delivery", "permit", "residents"}
SHUT = {"bollard", "block", "jersey_barrier", "log", "debris", "cycle_barrier", "chain", "kerb", "turnstile", "stile", "wall", "fence"}
GATES = {"gate", "lift_gate", "swing_gate", "sliding_gate", "barrier"}
BLOCKED = 255
CELL = 0.01

PLACE, STREET = 0, 1
POINTS = [  # kind, key, values. The order is the number that the launcher knows.
    (10, "amenity", {"fuel"}), (11, "amenity", {"parking"}), (13, "amenity", {"hospital", "clinic"}), (14, "amenity", {"pharmacy"}),
    (15, "shop", {"supermarket", "convenience", "mall", "department_store", "bakery"}), (15, "amenity", {"marketplace"}),
    (16, "amenity", {"restaurant", "cafe", "fast_food"}), (17, "tourism", {"hotel", "guest_house", "hostel", "attraction", "viewpoint", "museum", "picnic_site"}),
    (17, "leisure", {"park", "nature_reserve", "water_park"}), (18, "amenity", {"school", "kindergarten", "college", "university", "library"}),
    (19, "amenity", {"police", "townhall", "post_office", "bank", "courthouse", "fire_station", "community_centre"}),
    (20, "railway", {"station"}), (20, "amenity", {"bus_station"}), (20, "aeroway", {"aerodrome", "terminal"}), (21, "highway", {"services", "rest_area"}),
    (15, "shop", None), (19, "office", {"government"}), (22, "landuse", {"industrial", "cemetery"})]
SETTLEMENTS = {"city": 7000, "town": 3500, "village": 1500, "hamlet": 700, "isolated_dwelling": 400}
QUARTERS = {"suburb", "neighbourhood", "quarter"}
HEBREW = re.compile("[\u05d0-\u05ea]")
ARABIC = re.compile("[\u0621-\u064a]")


def name_of(tags):
    he = tags.get("name:he")
    if he:
        return he.strip()
    name = tags.get("name", "")
    if HEBREW.search(name) or name.isascii():
        return name.strip()
    return tags.get("name:en", "").strip()


def key_of(text):
    """One byte for each letter: what a person types, without signs. Must equal keyOf in PlaceSearch.kt."""
    out = bytearray()
    for c in text.lower():
        if "\u05d0" <= c <= "\u05ea":
            out.append(0xE0 + ord(c) - 0x5D0)
        elif c.isascii() and c.isalnum():
            out.append(ord(c))
        elif c in "\"'\u05f3\u05f4`\u2019\u201d":
            continue
        elif out and out[-1] != 32:
            out.append(32)
    # Spelling with one or two of these is a matter of taste.
    return bytes(out).replace(b"\xe9\xe9", b"\xe9").replace(b"\xe5\xe5", b"\xe5").strip()


def other_names(tags):
    return " ".join(v for k in ("alt_name:he", "alt_name", "short_name:he", "short_name", "official_name:he", "old_name:he") if (v := tags.get(k)) and HEBREW.search(v))


def speed_of(tags, usual):
    raw = tags.get("maxspeed", "")
    found = re.match(r"\d+", raw)
    if not found:
        return usual
    limit = int(found[0])
    if not 5 <= limit <= 120:
        return usual
    # Nobody averages the limit; town streets lose the most.
    return max(8, round(limit * (0.95 if limit >= 80 else 0.85 if limit >= 60 else 0.72)))


LAW = {"IL:urban": 50, "IL:rural": 80, "IL:zone30": 30, "IL:living_street": 30}


def limit_of(tags):
    """The limit on the sign, or 0 when the map does not say. It is never guessed."""
    raw = tags.get("maxspeed", "")
    if raw in LAW:
        return LAW[raw]
    if not re.fullmatch(r"\d+(\s*;\s*\d+)*", raw):
        return 0
    limit = min(int(n) for n in re.findall(r"\d+", raw))
    return limit if 10 <= limit <= 130 else 0


def distance(lat1, lon1, lat2, lon2):
    x = (lon2 - lon1) * np.cos(np.radians((lat1 + lat2) / 2)) * 111_320
    return np.hypot(x, (lat2 - lat1) * 110_900)


class Texts:
    def __init__(self):
        self.index, self.list = {"": 0}, [""]

    def add(self, text):
        if text not in self.index:
            self.index[text] = len(self.list)
            self.list.append(text)
        return self.index[text]


def read(path):
    roads, bans, points, houses, areas, gates, signals = [], [], [], [], [], {}, set()
    limits, cameras, watched = {}, {}, []
    regions = {"west": [], "gaza": [], "closed": []}
    for o in osmium.FileProcessor(path).with_locations().with_areas().with_filter(osmium.filter.EmptyTagFilter()):
        tags = o.tags
        if o.is_node():
            barrier = tags.get("barrier")
            access = tags.get("motor_vehicle") or tags.get("vehicle") or tags.get("access")
            if barrier in SHUT and access not in ("yes", "permissive", "destination"):
                gates[o.id] = BLOCKED
            elif barrier in GATES:
                gates[o.id] = BLOCKED if access in ("no", "private", "military", "emergency") else 30
            elif tags.get("highway") == "traffic_signals":
                signals.add(o.id)
            elif tags.get("highway") == "speed_camera":
                cameras[o.id] = [o.location.lat, o.location.lon, int(tags.get("enforcement") == "traffic_signals"), limit_of(tags), None]
            place(tags, o.location.lat, o.location.lon, points, houses)
        elif o.is_way():
            highway = tags.get("highway")
            if highway in KINDS and tags.get("area") != "yes":
                access = tags.get("motorcar") or tags.get("motor_vehicle") or tags.get("vehicle") or tags.get("access") or "yes"
                if access in CLOSED or tags.get("service") in ("emergency_access", "drive-through"):
                    continue
                kind, usual = KINDS[highway]
                flags = LINK if highway.endswith("_link") else 0
                if access in LIMITED or tags.get("service") in ("driveway", "parking_aisle"):
                    flags |= PRIVATE
                round_ = tags.get("junction") in ("roundabout", "circular")
                if round_:
                    flags |= ROUNDABOUT
                if tags.get("toll") == "yes":
                    flags |= TOLL
                way = tags.get("oneway")
                direction = -1 if way == "-1" else 1 if way in ("yes", "1", "true") or way is None and (round_ or kind == 0) else 0
                try:
                    shape = [(n.ref, n.lat, n.lon) for n in o.nodes]
                except osmium.InvalidLocationError:
                    continue
                if len(shape) > 1:
                    roads.append((o.id, kind, speed_of(tags, usual), flags, direction, name_of(tags), tags.get("ref", "").split(";")[0].strip(), shape))
                    limits[o.id] = limit_of(tags)
        elif o.is_relation() and tags.get("type") == "enforcement":
            if tags.get("enforcement") in ("maxspeed", "traffic_signals"):
                watched.append((tags["enforcement"], limit_of(tags), {m.role: m.ref for m in o.members if m.type == "n"}))
        elif o.is_relation():
            rule = tags.get("restriction") or tags.get("restriction:motorcar")
            if tags.get("type") == "restriction" and rule and "motorcar" not in tags.get("except", ""):
                parts = {m.role: (m.type, m.ref) for m in o.members}
                if all(r in parts for r in ("from", "via", "to")) and parts["via"][0] == "n":
                    bans.append((rule, parts["from"][1], parts["via"][1], parts["to"][1]))
        elif o.is_area():
            rings = None
            if tags.get("boundary") == "administrative" and tags.get("admin_level") == "8" and name_of(tags):
                # A village of a regional council is known by its own name.
                if not name_of(tags).startswith("מועצה אזורית"):
                    areas.append((name_of(tags).removeprefix("מועצה מקומית ").strip(), rings_of(o)))
            elif tags.get("boundary") == "administrative" and tags.get("name:en") in ("West Bank", "Gaza Strip"):
                regions["gaza" if tags["name:en"] == "Gaza Strip" else "west"] += rings_of(o)
            elif tags.get("boundary") == "administrative" and tags.get("source") == "geomolg.ps":
                regions["closed"] += rings_of(o)
            elif interesting(tags):
                ring = next(iter(o.outer_rings()), None)
                if ring:
                    spots = [(n.lat, n.lon) for n in ring]
                    lat, lon = (sum(v) / len(spots) for v in zip(*spots))
                    place(tags, lat, lon, points, houses)
    return roads, bans, points, houses, areas, gates, signals, regions, limits, headed(cameras, watched, roads)


def headed(cameras, watched, roads):
    """Cameras as [latitude, longitude, 1 at a traffic light, limit, the direction of the cars it watches or -1]."""
    for sort, limit, members in watched:
        camera = cameras.get(members.get("device"))
        if camera:
            camera[2] = int(sort == "traffic_signals")
            camera[3] = camera[3] or limit
    for _, _, _, _, direction, _, _, shape in roads:
        if direction == 0:
            continue
        for i, (ref, lat, lon) in enumerate(shape):
            if ref in cameras:
                (_, y1, x1), (_, y2, x2) = shape[max(0, i - 1)], shape[min(len(shape) - 1, i + 1)]
                way = math.degrees(math.atan2((x2 - x1) * math.cos(math.radians(y1)), y2 - y1))
                cameras[ref][4] = round(way if direction > 0 else way + 180) % 360
    return [[round(lat, 6), round(lon, 6), sort, limit, -1 if way is None else way] for lat, lon, sort, limit, way in cameras.values()]


def rings_of(area):
    return [np.array([(n.lon, n.lat) for n in ring]) for ring in area.outer_rings()]


def inside(ring, lat, lon):
    x, y = ring[:, 0], ring[:, 1]
    result = np.zeros(len(lat), bool)
    near = np.flatnonzero((lon >= x.min()) & (lon <= x.max()) & (lat >= y.min()) & (lat <= y.max()))
    if len(near):
        px, py, found = lon[near], lat[near], np.zeros(len(near), bool)
        for x1, y1, x2, y2 in zip(x[:-1], y[:-1], x[1:], y[1:]):
            if y1 != y2:
                found ^= ((y1 > py) != (y2 > py)) & (px < (x2 - x1) * (py - y1) / (y2 - y1) + x1)
        result[near] = found
    return result


def caution(roads, regions, points):
    """
    Marks roads inside Palestinian towns and Gaza, to be avoided. The data does not say where areas A and B are; part of their
    borders is there without a name, and the rest is guessed from the nearest town. Numbered through roads are not marked.
    """
    middle = [r[7][len(r[7]) // 2] for r in roads]
    lat, lon = np.array([m[1] for m in middle]), np.array([m[2] for m in middle])
    of = lambda name: np.logical_or.reduce([inside(ring, lat, lon) for ring in regions[name]] or [np.zeros(len(lat), bool)])
    west, closed, gaza = of("west"), of("closed"), of("gaza")
    towns = [(y, x, SETTLEMENTS[size], arabic) for kind, size, _, y, x, _, arabic in points if kind == PLACE and size in SETTLEMENTS]
    if towns:
        ty, tx, reach, arabic = (np.array(v) for v in zip(*towns))
        for i in np.flatnonzero(west & ~closed):
            far = distance(lat[i], lon[i], ty, tx) / reach
            best = far.argmin()
            closed[i] = far[best] < 1 and arabic[best]
    through = np.array([r[1] <= 3 and r[6][:1].isdigit() for r in roads])
    marked = closed & west & ~through | gaza
    print(f"{marked.sum()} roads to avoid")
    return [(*r[:3], r[3] | CAUTION, *r[4:]) if m else r for r, m in zip(roads, marked)]


def interesting(tags):
    return "addr:housenumber" in tags or kind_of(tags) is not None


def kind_of(tags):
    if tags.get("place") in SETTLEMENTS or tags.get("place") in QUARTERS:
        return PLACE
    if tags.get("amenity") == "place_of_worship":
        return 12 if tags.get("religion") == "jewish" else None
    if tags.get("access") in ("private", "no"):
        return None
    for kind, key, values in POINTS:
        if key in tags and (values is None or tags[key] in values):
            return kind
    return None


def place(tags, lat, lon, points, houses):
    number = re.match(r"\d+", tags.get("addr:housenumber", ""))
    street = tags.get("addr:street:he") or tags.get("addr:street")
    if number and street and int(number[0]) < 5000:
        houses.append((street.strip(), tags.get("addr:city:he") or tags.get("addr:city", ""), int(number[0]), lat, lon))
    kind = kind_of(tags)
    if kind is None:
        return
    name = name_of(tags) or tags.get("brand:he") or (tags.get("brand") or tags.get("operator") or "" if kind == 10 else "")
    # Most car parks have no name. Those kept for a shop's customers are of no use to others.
    if name or kind == 10 or kind == 11 and tags.get("access") not in ("customers", "permit", "military"):
        own = tags.get("name", "")
        points.append((kind, tags.get("place", ""), name, lat, lon, other_names(tags), bool(ARABIC.search(own)) and not HEBREW.search(own)))


def graph(roads, gates, signals, texts):
    uses = collections.Counter()
    for *_, shape in roads:
        for ref, _, _ in shape:
            uses[ref] += 1
        uses[shape[0][0]] += 1
        uses[shape[-1][0]] += 1
    number, lat, lon, wait = {}, [], [], []

    def node(ref, y, x):
        if ref not in number:
            number[ref] = len(lat)
            lat.append(y)
            lon.append(x)
            wait.append(gates.get(ref, 6 if ref in signals else 0))
        return number[ref]

    edges, ways, shapes, first = [], [], bytearray(), [0]

    def bearing(spots):
        """Of the first 15 metres, as 256 steps clockwise from north: the very first point is often a tiny corner."""
        _, y1, x1 = spots[0]
        for _, y2, x2 in spots[1:]:
            east, north = (x2 - x1) * math.cos(math.radians(y1)) * 111_320, (y2 - y1) * 110_900
            if math.hypot(east, north) >= 15:
                break
        return round(math.degrees(math.atan2(east, north)) % 360 / 360 * 256) % 256

    def varint(value):
        value = value * 2 if value >= 0 else -value * 2 - 1
        while value > 127:
            shapes.append(value & 127 | 128)
            value >>= 7
        shapes.append(value)

    for way, kind, speed, flags, direction, name, ref, shape in roads:
        name, ref = texts.add(name), texts.add(ref)
        start = 0
        for i in range(1, len(shape)):
            if uses[shape[i][0]] < 2 and shape[i][0] not in gates and i < len(shape) - 1:
                continue
            part = shape[start:i + 1]
            start = i
            a, b = node(*part[0]), node(*part[-1])
            y, x = round(part[0][1] * 1e6), round(part[0][2] * 1e6)
            length = 0.0
            for (_, y1, x1), (_, y2, x2) in zip(part, part[1:]):
                length += math.hypot((x2 - x1) * math.cos(math.radians(y1)) * 111_320, (y2 - y1) * 110_900)
            for _, y2, x2 in part[1:-1]:
                y2, x2 = round(y2 * 1e6), round(x2 * 1e6)
                varint(y2 - y)
                varint(x2 - x)
                y, x = y2, x2
            first.append(len(shapes))
            edges.append((a, b, max(1, round(length * 10)), speed, kind, flags, name, ref, direction, bearing(part), (bearing(part[::-1]) + 128) % 256))
            ways.append(way)
    return number, np.array(lat), np.array(lon), np.array(wait, np.uint8), np.array(edges, np.int64), ways, shapes, first


def cities(areas, points, lat, lon):
    """The name of the town around each point: by its official border, otherwise by the nearest settlement."""
    lat, lon = np.asarray(lat), np.asarray(lon)
    result = np.full(len(lat), -1, np.int64)
    names = []
    for name, rings in areas:
        for ring in rings:
            result[inside(ring, lat, lon) & (result < 0)] = len(names)
        names.append(name)
    towns = [(name, y, x, SETTLEMENTS[size]) for kind, size, name, y, x, *_ in points if kind == PLACE and size in SETTLEMENTS and name]
    base = len(names)
    names += [t[0] for t in towns]
    ty, tx, reach = (np.array(v, float) for v in list(zip(*towns))[1:])
    for i in np.flatnonzero(result < 0):
        far = distance(lat[i], lon[i], ty, tx) / reach
        best = far.argmin()
        if far[best] < 2:
            result[i] = base + best
    return [names[r] if r >= 0 else "" for r in result]


def places(roads, points, houses, areas, texts):
    streets = {}  # (name, city) -> the middle of its longest part
    named = [r for r in roads if r[5] and not r[3] & PRIVATE]
    middle = [r[7][len(r[7]) // 2] for r in named]
    where = cities(areas, points, [m[1] for m in middle], [m[2] for m in middle])
    for road, spot, city in zip(named, middle, where):
        best = streets.get((road[5], city))
        if best is None or len(road[7]) > best[0]:
            streets[road[5], city] = (len(road[7]), spot[1], spot[2])
    around = cities(areas, points, [h[3] for h in houses], [h[4] for h in houses])
    numbers = collections.defaultdict(dict)
    for (street, _, number, y, x), city in zip(houses, around):
        numbers[street, city].setdefault(number, (y, x))
    for (street, city), found in numbers.items():
        if (street, city) not in streets:
            y, x = next(iter(found.values()))
            streets[street, city] = (0, y, x)
    rows, seen = [], set()
    town = cities(areas, [p for p in points], [p[3] for p in points], [p[4] for p in points])
    for (kind, size, name, y, x, others, _), city in zip(points, town):
        # A town is there both as a point, which is its middle, and as an area. Points were read first.
        mark = (kind, name, round(y, 3), round(x, 3)) if kind != PLACE else (kind, name, round(y, 0), round(x, 0))
        if mark in seen:
            continue
        seen.add(mark)
        if kind == PLACE:
            kind = 0 if size in ("city", "town") else 2 if size in SETTLEMENTS else 3
            city = "" if size in SETTLEMENTS else city
        rows.append((kind, name, city, y, x, {}, others))
    rows += [(STREET, name, city, y, x, numbers.get((name, city), {}), "") for (name, city), (_, y, x) in streets.items()]
    rows.sort(key=lambda r: (r[0], r[1], r[2]))
    out = {k: [] for k in ("lat", "lon", "kind", "name", "city", "number", "hlat", "hlon")}
    first, key_first, keys = [0], [0], bytearray()
    for kind, name, city, y, x, homes, others in rows:
        out["lat"].append(round(y * 1e6)); out["lon"].append(round(x * 1e6)); out["kind"].append(kind)
        out["name"].append(texts.add(name)); out["city"].append(texts.add(city))
        for number in sorted(homes):
            out["number"].append(number)
            out["hlat"].append(round(homes[number][0] * 1e6)); out["hlon"].append(round(homes[number][1] * 1e6))
        first.append(len(out["number"]))
        keys += key_of(name) + b"|" + key_of(others) + b"|" + key_of(city)
        key_first.append(len(keys))
    return out, first, key_first, keys


def main():
    source, target = sys.argv[1:3]
    date = sys.argv[3] if len(sys.argv) > 3 else osmium.io.Reader(source).header().get("osmosis_replication_timestamp", "")[:10]
    datetime.date.fromisoformat(date)  # The launcher compares dates, so a file without one is useless.
    roads, rules, points, houses, areas, gates, signals, regions, limits, cameras = read(source)
    print(f"{len(roads)} roads, {len(rules)} turn rules, {len(points)} places, {len(houses)} houses, {len(areas)} town borders, {len(cameras)} cameras")
    roads = caution(roads, regions, points)
    texts = Texts()
    number, lat, lon, wait, edges, ways, shapes, shape_first = graph(roads, gates, signals, texts)
    a, b, direction = edges[:, 0], edges[:, 1], edges[:, 8]
    index = np.arange(len(edges))
    forth, back = direction >= 0, direction <= 0
    tail = np.concatenate([a[forth], b[back]])
    head = np.concatenate([b[forth], a[back]])
    arc = np.concatenate([index[forth] * 2, index[back] * 2 + 1])
    order = np.lexsort((arc, tail))
    tail, head, arc = tail[order], head[order], arc[order]
    node_first = np.searchsorted(tail, np.arange(len(lat) + 1))

    by_way = collections.defaultdict(list)
    for i in range(len(arc)):
        by_way[ways[arc[i] >> 1]].append(i)
    bans = set()
    for rule, from_way, via, to_way in rules:
        node = number.get(via)
        if node is None:
            continue
        ins = [i for i in by_way.get(from_way, ()) if head[i] == node]
        outs = range(node_first[node], node_first[node + 1])
        aims = [i for i in outs if ways[arc[i] >> 1] == to_way]
        if not aims:
            continue
        for i in ins:
            if rule.startswith("no_"):
                bans.update((i, j) for j in aims if rule == "no_u_turn" or (arc[i] ^ 1) != arc[j])
            elif rule.startswith("only_"):
                bans.update((i, j) for j in outs if j not in aims and (arc[i] ^ 1) != arc[j])
    bans = sorted((int(i) << 32) | int(j) for i, j in bans)

    # Only roads from which one can get everywhere may start or end a route, or a click on an island finds no way.
    open_ = wait[head] != BLOCKED
    _, component = connected_components(coo_matrix((np.ones(open_.sum()), (tail[open_], head[open_])), (len(lat), len(lat))), True, "strong")
    main_part = np.bincount(component).argmax()
    joined = (component[a] == main_part) & (component[b] == main_part)
    print(f"{len(lat)} junctions, {len(edges)} road parts, {joined.mean():.1%} of them connected, {len(bans)} banned turns")

    west, south = lon.min() - CELL, lat.min() - CELL
    columns, rows = int((lon.max() - west) / CELL) + 2, int((lat.max() - south) / CELL) + 2
    cells = collections.defaultdict(set)
    position = 0
    for i, road in enumerate(edges):
        spots = [(lat[road[0]], lon[road[0]])]
        y, x = round(spots[0][0] * 1e6), round(spots[0][1] * 1e6)
        position = shape_first[i]
        while position < shape_first[i + 1]:
            pair = []
            for _ in (0, 1):
                value = shift = 0
                while True:
                    byte = shapes[position]
                    position += 1
                    value |= (byte & 127) << shift
                    shift += 7
                    if byte < 128:
                        break
                pair.append(value >> 1 if not value & 1 else -(value + 1 >> 1))
            y, x = y + pair[0], x + pair[1]
            spots.append((y / 1e6, x / 1e6))
        spots.append((lat[road[1]], lon[road[1]]))
        if not joined[i]:
            continue
        for (y1, x1), (y2, x2) in zip(spots, spots[1:]):
            steps = int(max(abs(y2 - y1), abs(x2 - x1)) / (CELL / 2)) + 1
            for s in range(steps + 1):
                cells[int((y1 + (y2 - y1) * s / steps - south) / CELL) * columns + int((x1 + (x2 - x1) * s / steps - west) / CELL)].add(i)
    cell_first, cell_edges = [0], []
    for c in range(columns * rows):
        cell_edges += sorted(cells.get(c, ()))
        cell_first.append(len(cell_edges))

    spots, house_first, key_first, keys = places(roads, points, houses, areas, texts)
    print(f"{len(spots['lat'])} searchable places, {len(spots['number'])} house numbers")
    packed = [t.encode() for t in texts.list]
    text_first = np.concatenate([[0], np.cumsum([len(t) for t in packed])])
    edge_limit = np.array([limits[way] for way in ways], "u1")
    known = edges[edge_limit > 0, 2].sum() / edges[:, 2].sum()
    print(f"the speed limit is known on {known:.1%} of the roads, {(edges[:, 5] & TOLL > 0).sum()} road parts cost a toll")
    meta = {"limits": len(edge_limit), "cameras": cameras, "date": date, "west": west, "south": south, "columns": columns, "rows": rows, "cell": CELL,
            "source": "OpenStreetMap contributors, ODbL"}
    i4, u1 = "<i4", "u1"
    data = {
        "meta": json.dumps(meta).encode(), "node_lat": np.rint(lat * 1e6).astype(i4), "node_lon": np.rint(lon * 1e6).astype(i4),
        "node_first": node_first.astype(i4), "node_wait": wait, "arc_to": head.astype(i4), "arc_edge": arc.astype(i4),
        "edge_length": edges[:, 2].astype(i4), "edge_speed": edges[:, 3].astype(u1), "edge_kind": edges[:, 4].astype(u1),
        "edge_flags": edges[:, 5].astype(u1), "edge_start": edges[:, 9].astype(u1), "edge_end": edges[:, 10].astype(u1), "edge_name": edges[:, 6].astype(i4), "edge_ref": edges[:, 7].astype(i4),
        "shape_first": np.array(shape_first, i4), "shapes": bytes(shapes), "bans": np.array(bans, "<i8"),
        "cell_first": np.array(cell_first, i4), "cell_edges": np.array(cell_edges, i4), "text_first": text_first.astype(i4), "texts": b"".join(packed),
        "place_lat": np.array(spots["lat"], i4), "place_lon": np.array(spots["lon"], i4), "place_kind": np.array(spots["kind"], u1),
        "place_name": np.array(spots["name"], i4), "place_city": np.array(spots["city"], i4), "house_first": np.array(house_first, i4),
        "house_number": np.array(spots["number"], i4), "house_lat": np.array(spots["hlat"], i4), "house_lon": np.array(spots["hlon"], i4),
        "key_first": np.array(key_first, i4), "keys": bytes(keys)}
    blobs = [data[name] if isinstance(data[name], bytes) else data[name].tobytes() for name in SECTIONS]
    offset = len(MAGIC) + 8 + 16 * len(blobs)
    table = b""
    padded = []
    for blob in blobs:
        table += struct.pack("<qq", offset, len(blob))
        blob += b"\0" * (-len(blob) % 8)
        padded.append(blob)
        offset += len(blob)
    with open(target, "wb") as out:
        out.write(MAGIC + struct.pack("<q", len(blobs)) + table + b"".join(padded) + edge_limit.tobytes())
    print(f"{target}: {offset / 1e6:.1f} MB, data of {date}")


if __name__ == "__main__":
    main()

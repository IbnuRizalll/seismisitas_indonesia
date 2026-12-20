import json, datetime
from collections import Counter

d = json.load(open('data/usgs_raw.geojson'))
INDONESIA_SEAS = {'Banda Sea', 'Molucca Sea', 'Flores Sea', 'Arafura Sea', 'Savu Sea'}

def is_indonesia(place):
    suffix = (place or '').rsplit(', ', 1)[-1]
    return suffix == 'Indonesia' or suffix in INDONESIA_SEAS

def region(lon, lat):
    # Zona wilayah berdasarkan koordinat (pendekatan pengelompokan geografis)
    if 124 <= lon <= 133 and -8.5 <= lat <= -2.8:
        return 'Laut Banda'
    if lon > 130.5:
        return 'Papua'
    if lon >= 126 and lat > -2.8:
        return 'Maluku'
    if 118.5 <= lon < 126 and lat > -6.5:
        return 'Sulawesi'
    if 114 <= lon < 124 and lat <= -4.0:
        return 'Bali dan Nusa Tenggara'
    if 105 <= lon < 114.5 and lat < -5:
        return 'Jawa'
    if lon < 105.5:
        return 'Sumatra'
    if 105.5 <= lon < 118.5 and lat >= -5:
        return 'Kalimantan'
    return 'Lainnya'

events = []
excluded = 0
for f in d['features']:
    p = f['properties']
    lon, lat, depth = f['geometry']['coordinates']
    if not is_indonesia(p['place']):
        excluded += 1
        continue
    t = datetime.datetime.fromtimestamp(p['time'] / 1000, datetime.timezone.utc)
    events.append({
        't': t.strftime('%Y-%m-%d'),
        'ts': p['time'],
        'm': p['mag'],
        'd': round(depth, 1),
        'lat': round(lat, 3),
        'lon': round(lon, 3),
        'r': region(lon, lat),
        'p': p['place'],
        'tsu': p['tsunami'],
    })

events.sort(key=lambda e: e['ts'])
print('total bbox:', len(d['features']), '| excluded (non-Indonesia):', excluded, '| kept:', len(events))
print('regions:', Counter(e['r'] for e in events).most_common())
print('years:', sorted(Counter(e['t'][:4] for e in events).items()))
months = Counter(e['t'][:7] for e in events)
print('peak month:', months.most_common(3))
print('M>=6:', sum(1 for e in events if e['m'] >= 6), '| M>=6.5:', sum(1 for e in events if e['m'] >= 6.5), '| M>=7:', sum(1 for e in events if e['m'] >= 7))
print('depth <60:', sum(1 for e in events if e['d'] < 60),
      '| 60-300:', sum(1 for e in events if 60 <= e['d'] <= 300),
      '| >300:', sum(1 for e in events if e['d'] > 300))
print('tsunami flag:', sum(e['tsu'] for e in events))
print('avg per month:', round(len(events) / 60, 1))
top = sorted(events, key=lambda e: -e['m'])[:10]
for e in top:
    print(f"M{e['m']} {e['t']} depth {e['d']:.0f}km [{e['r']}] {e['p']}")
# strongest per year
for y in ['2021', '2022', '2023', '2024', '2025']:
    ev = [e for e in events if e['t'].startswith(y)]
    b = max(ev, key=lambda e: e['m'])
    print(y, 'n=', len(ev), 'max M', b['m'], b['t'], b['p'])

json.dump(events, open('data/events.json', 'w'), separators=(',', ':'))
import os
print('events.json KB:', round(os.path.getsize('data/events.json') / 1024))

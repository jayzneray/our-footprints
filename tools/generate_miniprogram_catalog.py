import hashlib
import json
import math
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'miniprogram/data/catalog.js'
BASE = 'https://jayzneray.github.io/our-footprints/'
LEAD = {'2026-korea':'korea/02','2024-paris-winter':'paris24/03','2024-iceland':'iceland/02','2024-iberia-may':'iberia-t56-lisbon/01','2024-switzerland':'switzerland/01','2024-thailand':'thailand/04','2024-cornwall-zx':'cornwall-zx/03','2024-highlands-zx':'highlands/07','2024-scotland-dec-zx':'scotland-dec/03','2024-morocco':'morocco/07','2025-wales':'wales/06','2025-france':'france/06','2025-italy-spring':'vatican/02','2025-greece':'greece/04','2025-spain-summer':'spain/12','2025-car-day':'birmingham/06','2024-uk-loop':'ukloop24/04','2024-cornwall':'cornwall24/04','2025-family-uk':'london-dec25/07','2026-singapore-zx':'singapore/01','2026-sea-honeymoon':'honeymoon/14','2026-moscow-zx':'moscow/05','2026-jakarta-zx':'jakarta/01','2026-seoul-mom':'seoul-mom/10','edinburgh-again':'edinburgh/04','uk-years':'london/06','china':'qinhuangdao/04'}
SECOND = {'2026-korea':'korea/03','2024-paris-winter':'paris24/04','2024-iceland':'iceland/04','2024-iberia-may':'iberia-t56-barcelona/01','2024-switzerland':'switzerland/05','2024-thailand':'thailand/05','2024-cornwall-zx':'cornwall-zx/06','2024-highlands-zx':'highlands/05','2024-scotland-dec-zx':'scotland-dec/06','2024-morocco':'morocco/02','2025-wales':'wales2/02','2025-italy-spring':'italy/02','2025-greece':'greece/06','2025-spain-summer':'spain/06','2025-car-day':'birmingham/03','2025-family-uk':'london-dec25/03','2026-singapore-zx':'singapore/02','2026-sea-honeymoon':'honeymoon/09','2026-moscow-zx':'moscow/02','2026-jakarta-zx':'jakarta/05','2026-seoul-mom':'seoul-mom/06'}
PHOTO_META = {
    'honeymoon/11': {'country':'马来西亚','place':'吉隆坡'},
    'honeymoon/14': {'country':'马来西亚','place':'吉隆坡'},
    'malaysia/03': {'country':'马来西亚','place':'吉隆坡'},
    'honeymoon/06': {'country':'泰国','place':''},
    'thailand/03': {'country':'泰国','place':'曼谷'},
}
MIXED = {'thailand','malaysia','honeymoon'}
WHO = {'jy':'嘉怡一个人','zx':'兴兴一个人','sis':'嘉怡一个人','friend':'嘉怡一个人','tg':'兴兴嘉怡一起','fam':'兴兴嘉怡一起','zxbiz':'兴兴一个人','zxwork':'兴兴一个人','mom':'嘉怡一个人'}
COUNTRY_EN = {'韩国':'Korea','法国':'France','冰岛':'Iceland','葡萄牙':'Portugal','西班牙':'Spain','瑞士':'Switzerland','泰国':'Thailand','摩洛哥':'Morocco','英国':'United Kingdom','意大利':'Italy','梵蒂冈':'Vatican City','希腊':'Greece','马来西亚':'Malaysia','中国':'China','新加坡':'Singapore','俄罗斯':'Russia','印度尼西亚':'Indonesia'}
SEOUL_POI = {
    '2026-seoul-mom':[{'city':'狎鸥亭','lng':127.0286,'lat':37.5273},{'city':'圣水','lng':127.0556,'lat':37.5445},{'city':'光化门','lng':126.9769,'lat':37.5759},{'city':'西村','lng':126.9668,'lat':37.5788},{'city':'三清','lng':126.9816,'lat':37.5845},{'city':'林荫道','lng':127.023175,'lat':37.5206268},{'city':'汝矣岛','lng':126.9245,'lat':37.5219},{'city':'弘大','lng':126.9237,'lat':37.5563},{'city':'延南','lng':126.9253,'lat':37.5662},{'city':'仁川机场','lng':126.4407,'lat':37.4602},{'city':'岛山','lng':127.0363,'lat':37.5226}],
    '2026-korea':[{'city':'明洞','lng':126.9849,'lat':37.5636},{'city':'景福宫','lng':126.977,'lat':37.5796},{'city':'南山塔','lng':126.9882,'lat':37.5512},{'city':'仁寺洞','lng':126.986,'lat':37.574},{'city':'广藏市场','lng':126.9996,'lat':37.570}],
}

def read(path):
    raw = (ROOT / path).read_bytes()
    return json.loads(raw), hashlib.sha256(raw).hexdigest()

def key_of(src):
    return src.split('photos/',1)[-1].removesuffix('.webp')

def remote(src, edge=None):
    if edge:
        src = src.removesuffix('.webp') + f'-{edge}.webp'
    return BASE + 'public/' + src

def distance(a, b):
    radius = 6371
    lon1, lat1, lon2, lat2 = map(math.radians, [a['lng'],a['lat'],b['lng'],b['lat']])
    h = math.sin((lat2-lat1)/2)**2 + math.cos(lat1)*math.cos(lat2)*math.sin((lon2-lon1)/2)**2
    return 2 * radius * math.asin(math.sqrt(h))

def iso_plus(start, offset):
    return (date.fromisoformat(start) + timedelta(days=offset-1)).isoformat()

trips_data, trips_hash = read('public/data/trips.json')
places_data, places_hash = read('public/data/places.json')
stories_data, stories_hash = read('data/trips-story.json')
briefs_data, briefs_hash = read('data/trips-brief.kimi.json')
places = {item['id']: item for item in places_data['places']}
stories = {item['id']: item for item in stories_data['trips']}
briefs = {item['id']: item for item in briefs_data['trips']}
options = stories_data.get('options', {})
source_trips = [t for t in trips_data['trips'] if t['id'] != 'edinburgh-again' and not (options.get('cornwall_split') is False and t['id'] == '2024-cornwall-zx')]
result = []
for source in source_trips:
    story = stories.get(source['id'], {})
    brief = briefs.get('china-diary' if source['id'] == 'china' else source['id'], {})
    trip_id = 'china-diary' if source['id'] == 'china' else source['id']
    photos = []
    for place_id in source.get('places', []):
        place = places.get(place_id)
        if not place:
            continue
        for photo in place.get('photos', []):
            if photo.get('hidden'):
                continue
            key = key_of(photo['src'])
            folder = key.split('/')[0]
            meta = PHOTO_META.get(key, {}) if folder in MIXED else {}
            country = meta.get('country') if folder in MIXED else (photo.get('country') or place.get('country'))
            photo_place = meta.get('place','') if folder in MIXED else (photo.get('place') or place.get('name',''))
            photos.append({
                'key': key, 'src': remote(photo['src']), 'thumb': remote(photo['src'],480),
                'large': remote(photo['src'],960), 'w': photo.get('w',3), 'h': photo.get('h',4),
                'focusY': photo.get('focusY'), 'place': photo_place, 'country': country,
                'province': place.get('province',''), 'placeId': place_id,
            })
    lead_key = LEAD.get(trip_id) or LEAD.get(source['id'])
    cover = next((p for p in photos if p['key'] == lead_key), photos[0] if photos else None)
    second_key = SECOND.get(trip_id) or SECOND.get(source['id'])
    second = next((p for p in photos if p['key'] == second_key), next((p for p in photos if p != cover), None))
    stops = []
    if source['id'] == 'china':
        for place_id in source.get('places',[]):
            place = places.get(place_id)
            if place and place.get('lat') is not None and place.get('lng') is not None:
                stops.append({'city':place['name'],'placeId':place_id,'country':'中国','province':place.get('province',''),'lat':place['lat'],'lng':place['lng'],'area':False,'days':[]})
    elif story.get('route'):
        for route in sorted(story['route'], key=lambda item:item.get('order',0)):
            stops.append({'city':route['city'],'country':route.get('country',''),'lat':route['lat'],'lng':route['lng'],'area':bool(route.get('area')),'days':route.get('days',[]),'arriveBy':route.get('arrive_by',''),'note':route.get('note','')})
    elif story.get('moments'):
        seen = set()
        for moment in story['moments']:
            if moment['city'] not in seen:
                seen.add(moment['city'])
                stops.append({'city':moment['city'],'country':'英国','lat':moment['lat'],'lng':moment['lng'],'area':False,'days':[]})
    start, end = source.get('start'), source.get('end')
    day_count = (date.fromisoformat(end)-date.fromisoformat(start)).days+1 if start and end and source.get('kind') == 'trip' else 0
    days = []
    for item in story.get('days', story.get('itinerary', [])):
        if item.get('draft'):
            continue
        days.append({'day':item.get('day'),'date':item.get('date',''),'city':item.get('city',''),'title':item.get('title',''),'text':item.get('text') or item.get('note') or '','weather':item.get('weather',''),'stay':item.get('stay',''),'food':item.get('food',''),'photoKeys':item.get('photos',[])})
    timeline = []
    for stop in stops:
        if stop.get('area'):
            continue
        valid_days = [d for d in stop.get('days',[]) if isinstance(d,(int,float)) and d > 0]
        date_range = ''
        if valid_days and start:
            a, b = iso_plus(start,min(valid_days)), iso_plus(start,max(valid_days))
            date_range = a if a == b else f'{a} — {b}'
        timeline.append({'city':stop['city'],'dateRange':date_range,'days':len(valid_days),'province':stop.get('province',''),'country':stop.get('country','')})
    km = 0 if story.get('unordered') or story.get('orderedRoute') is False or source['id'] == 'china' else sum(distance(stops[i-1],stops[i]) for i in range(1,len(stops)))
    countries = list(dict.fromkeys(source.get('countries',[]) + [s.get('country','') for s in stops if s.get('country') and not (s.get('country') == '中国' and trip_id != 'china-diary')]))
    real_cities = list(dict.fromkeys(s['city'] for s in stops if not s.get('area')))
    who = source.get('who') or story.get('who','')
    if not who and source.get('kind') == 'trip' and start:
        companion = '兴兴嘉怡一起' if start >= '2024-12-22' else '嘉怡一个人'
    else:
        companion = WHO.get(who,'')
    result.append({
        'id':trip_id,'title':brief.get('title') or ('国内旅行' if source['id']=='china' else source['title']),
        'kind':source.get('kind'),'year':source.get('year'),'who':who,'companion':companion,
        'start':start,'end':end,'nights':source.get('nights') or 0,'countries':countries,
        'summary':brief.get('line') or story.get('summary',''),'highlights':story.get('highlights',[]),
        'transport':story.get('transport',[]),'unordered':bool(story.get('unordered') or story.get('orderedRoute') is False or source['id']=='china'),
        'photos':photos,'cover':cover,'second':second,'portrait':bool(cover and cover['h']>cover['w']),
        'stops':stops,'timeline':timeline,'days':days,'moments':[m for m in story.get('moments',[]) if not m.get('draft')] or None,'visits':[v for v in story.get('visits',[]) if not v.get('draft')] or None,
        'dayCount':day_count,'km':round(km),'cityCount':len(real_cities),'legs':source.get('legs',[]),
        'pois':[p for p in SEOUL_POI.get(trip_id,[]) if p['city'] != '仁川机场'],
        'direction':{'2026-moscow-zx':['去程 济南—北京—莫斯科','返程 莫斯科—青岛—济南'],'2026-jakarta-zx':['去程 济南—成都—雅加达','返程 雅加达—成都—济南']}.get(trip_id,[]),
    })
result.sort(key=lambda t:(0, t['start'], t['title']) if t['kind']=='trip' else (1, 0 if t['id']=='uk-years' else 1, ''), reverse=False)
result.sort(key=lambda t:(0, '') if t['kind']=='trip' else (1, t['id']), reverse=True)
# Restore the exact website sequence: dated trips newest first, then UK years and China diary.
result.sort(key=lambda t: (0, -date.fromisoformat(t['start']).toordinal()) if t['kind']=='trip' else (1, 0 if t['id']=='uk-years' else 1))
used_place_ids = {place_id for trip in trips_data['trips'] for place_id in trip.get('places',[])}
loose_photos = []
for place_id, place in places.items():
    if place_id in used_place_ids or place.get('scope') == 'china':
        continue
    for photo in place.get('photos',[]):
        if photo.get('hidden'):
            continue
        key = key_of(photo['src'])
        folder = key.split('/')[0]
        meta = PHOTO_META.get(key,{}) if folder in MIXED else {}
        loose_photos.append({
            'key':key,'src':remote(photo['src']),'thumb':remote(photo['src'],480),
            'large':remote(photo['src'],960),'w':photo.get('w',3),'h':photo.get('h',4),
            'place':meta.get('place','') if folder in MIXED else (photo.get('place') or place.get('name','')),
            'country':meta.get('country') if folder in MIXED else (photo.get('country') or place.get('country')),
            'province':place.get('province',''),'placeId':place_id,
        })
country_order = []
for trip in result:
    for country in trip['countries']:
        if country not in country_order:
            country_order.append(country)
country_order.sort(key=lambda c:(c != '中国', c))
catalog = {
    'version':'2026-12-04.full-migration','baseUrl':BASE,'trips':result,'countryEn':COUNTRY_EN,
    'countryOrder':country_order,'loosePhotos':loose_photos,
    'stats':{'entries':len(result),'trips':sum(t['kind']=='trip' for t in result),'collections':sum(t['kind']!='trip' for t in result),'countries':len(country_order),'cities':len({s['city'] for t in result for s in t['stops']}),'photos':sum(len(t['photos']) for t in result),'archivePhotos':sum(len(t['photos']) for t in result)+len(loose_photos),'kilometers':sum(t['km'] for t in result)},
    'sourceHashes':{'trips':trips_hash,'places':places_hash,'stories':stories_hash,'briefs':briefs_hash},
    'audio':{'main':BASE+'public/audio/bgm-main.mp3','intro':BASE+'public/audio/bgm-intro.mp3','alt':BASE+'public/audio/bgm-alt.mp3'},
}
OUT.parent.mkdir(parents=True,exist_ok=True)
OUT.write_text('// Generated from the approved public website data. Draft day stories are excluded.\nconst CATALOG = '+json.dumps(catalog,ensure_ascii=False,separators=(',',':'))+';\n\nmodule.exports = CATALOG;\n')
print(json.dumps({'output':str(OUT),'bytes':OUT.stat().st_size,'stats':catalog['stats'],'publishedDays':sum(len(t['days']) for t in result),'first':result[0]['id'],'last':result[-1]['id']},ensure_ascii=False,indent=2))

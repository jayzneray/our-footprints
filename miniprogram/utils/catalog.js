const CATALOG = require('../data/catalog');

const WHO_CLASS = { tg: 'tg', fam: 'tg', zx: 'zx', zxbiz: 'zx', zxwork: 'zx' };

function pad(value) {
  return String(value).padStart(2, '0');
}

function formatRange(start, end) {
  if (!start) return '';
  const a = start.split('-');
  const b = (end || start).split('-');
  if (a.length < 3) return start;
  if (!end || start === end) return `${a[0]}.${a[1]}.${a[2]}`;
  if (a[0] !== b[0]) return `${a[0]}.${a[1]}.${a[2]} — ${b[0]}.${b[1]}.${b[2]}`;
  return `${a[0]}.${a[1]}.${a[2]} — ${b[1]}.${b[2]}`;
}

function tripCountries(trip) {
  return trip.countries || [];
}

function decorate(trip) {
  const collection = trip.kind !== 'trip';
  const route = (trip.timeline || []).map((stop) => stop.city).filter((city, index, all) => all.indexOf(city) === index);
  const dateLabel = trip.id === 'china-diary' ? '国内合集' : trip.moments ? '2024 — 2026' : trip.visits ? `${trip.visits.length} 次到访` : formatRange(trip.start, trip.end);
  const meta = [];
  if (trip.dayCount) meta.push(`${trip.dayCount} 天`);
  if (trip.moments) meta.push(`${trip.moments.length} 个生活片段`);
  if (trip.visits) meta.push(`${trip.visits.length} 次到访`);
  if (trip.id === 'china-diary') meta.push('山东、河北、江苏、江西');
  if (trip.cityCount) meta.push(`${trip.cityCount} 座城`);
  if (trip.days && trip.days.length) meta.push(`${trip.days.length} 篇公开日记`);
  const searchParts = [trip.title, trip.summary, trip.start, trip.end, trip.year, trip.companion, dateLabel, ...trip.countries, ...trip.highlights, ...route];
  (trip.days || []).forEach((day) => searchParts.push(day.title, day.text, day.city));
  (trip.moments || []).forEach((moment) => searchParts.push(moment.city, moment.text));
  return {
    ...trip,
    isLocal: !!trip.custom,
    custom: !!trip.custom,
    collection,
    coverUrl: trip.cover ? trip.cover.thumb : '',
    coverLarge: trip.cover ? trip.cover.large : '',
    coverLocal: trip.cover ? `/assets/covers/${trip.id}.webp` : '',
    thumbUrl: trip.cover ? trip.cover.thumb : '',
    coverKey: trip.cover ? trip.cover.key : trip.id,
    isChina: (trip.countries || []).includes('中国') || trip.id === 'china-diary',
    photoCount: trip.photos.length,
    dateLabel,
    yearLabel: trip.start ? trip.start.slice(0, 4) : '合集',
    whoClass: WHO_CLASS[trip.who] || (trip.companion === '兴兴嘉怡一起' ? 'tg' : 'solo'),
    routeLabel: route.join(trip.unordered ? ' · ' : ' — '),
    metaLabel: meta.filter(Boolean).join(' · '),
    searchText: searchParts.filter(Boolean).join(' ').toLocaleLowerCase()
  };
}

const TRIPS = CATALOG.trips.map(decorate);
const BY_ID = Object.fromEntries(TRIPS.map((trip) => [trip.id, trip]));

function listTrips() {
  return TRIPS.slice();
}

function getTrip(id) {
  return BY_ID[id] || null;
}

function years() {
  return [...new Set(TRIPS.map((trip) => trip.yearLabel))].sort((a, b) => {
    if (a === '合集') return 1;
    if (b === '合集') return -1;
    return Number(b) - Number(a);
  });
}

function countrySummary() {
  return CATALOG.countryOrder.map((name) => {
    const trips = TRIPS.filter((trip) => tripCountries(trip).includes(name));
    const stops = [];
    trips.forEach((trip) => (trip.stops || []).forEach((stop) => {
      if (stop.country === name && !stop.area && !stops.some((item) => item.city === stop.city)) stops.push(stop);
    }));
    const loose = CATALOG.loosePhotos.filter((photo) => photo.country === name);
    const coverTrip = trips.find((trip) => trip.cover && trip.cover.country === name) || trips.find((trip) => trip.cover);
    return {
      name,
      english: CATALOG.countryEn[name] || '',
      tripCount: trips.length,
      photoCount: trips.reduce((sum, trip) => sum + trip.photos.filter((photo) => photo.country === name).length, 0) + loose.length,
      cityCount: stops.length,
      cover: coverTrip ? coverTrip.thumbUrl : (loose[0] ? loose[0].thumb : ''),
      longitude: stops.length ? stops.reduce((sum, stop) => sum + Number(stop.lng), 0) / stops.length : 0,
      latitude: stops.length ? stops.reduce((sum, stop) => sum + Number(stop.lat), 0) / stops.length : 0,
      markerId: CATALOG.countryOrder.indexOf(name) + 1
    };
  }).sort((a, b) => b.tripCount - a.tripCount || a.name.localeCompare(b.name, 'zh-CN'));
}

function getCountry(name) {
  const trips = TRIPS.filter((trip) => tripCountries(trip).includes(name));
  if (!trips.length) return null;
  const photosByKey = {};
  trips.forEach((trip) => trip.photos.forEach((photo) => {
    if (photo.country === name) photosByKey[`${trip.id}:${photo.key}`] = { ...photo, tripId: trip.id, tripTitle: trip.title };
  }));
  CATALOG.loosePhotos.filter((photo) => photo.country === name).forEach((photo) => {
    photosByKey[`archive:${photo.key}`] = { ...photo, tripId: '', tripTitle: '国家档案' };
  });
  const stops = [];
  trips.forEach((trip) => (trip.stops || []).forEach((stop) => {
    if (stop.country === name && !stop.area && !stops.some((item) => item.city === stop.city)) stops.push(stop);
  }));
  const summary = countrySummary().find((country) => country.name === name);
  return { ...summary, trips, stops, photos: Object.values(photosByKey) };
}

function chinaCities() {
  const china = getTrip('china-diary');
  if (!china) return [];
  return china.stops.map((stop, index) => ({
    ...stop,
    name: stop.city,
    markerId: index + 1,
    longitude: Number(stop.lng),
    latitude: Number(stop.lat),
    photoCount: china.photos.filter((photo) => photo.place === stop.city).length,
    cover: (china.photos.find((photo) => photo.place === stop.city) || {}).thumb || '',
    photos: china.photos.filter((photo) => photo.place === stop.city)
  }));
}

function mapScale(points, fallback) {
  if (!points.length) return fallback || 4;
  const lats = points.map((point) => Number(point.latitude));
  const lngs = points.map((point) => Number(point.longitude));
  const span = Math.max(Math.max(...lats) - Math.min(...lats), Math.max(...lngs) - Math.min(...lngs));
  if (span < 0.12) return 13;
  if (span < 0.5) return 11;
  if (span < 2) return 9;
  if (span < 6) return 8;
  if (span < 15) return 6;
  if (span < 40) return 4;
  if (span < 100) return 3;
  return 2;
}

function tripMap(trip) {
  const source = trip.pois && trip.pois.length ? trip.pois : (trip.stops || []).filter((stop) => !stop.area);
  const markers = source.map((stop, index) => ({
    id: index + 1,
    latitude: Number(stop.lat),
    longitude: Number(stop.lng),
    iconPath: '/assets/marker.png',
    width: 24,
    height: 24,
    anchor: { x: 0.5, y: 0.5 },
    callout: {
      content: stop.city,
      color: '#f5f0e8',
      fontSize: 12,
      bgColor: '#29231c',
      borderRadius: 8,
      padding: 8,
      display: index === 0 ? 'ALWAYS' : 'BYCLICK',
      textAlign: 'center'
    }
  }));
  const polylines = [];
  if (!trip.unordered && source.length > 1 && !(trip.pois && trip.pois.length)) {
    polylines.push({
      points: source.map((stop) => ({ latitude: Number(stop.lat), longitude: Number(stop.lng) })),
      color: '#d7b982', width: 3, dottedLine: false, arrowLine: true
    });
  }
  (trip.legs || []).forEach((leg) => {
    const points = (leg || []).filter((point) => point.lat != null && point.lng != null).map((point) => ({ latitude: Number(point.lat), longitude: Number(point.lng) }));
    if (points.length > 1) polylines.push({ points, color: '#9f9384', width: 2, dottedLine: true, arrowLine: true });
  });
  const allPoints = markers.concat(polylines.reduce((all, line) => all.concat(line.points), []));
  const center = allPoints.length ? {
    latitude: allPoints.reduce((sum, point) => sum + Number(point.latitude), 0) / allPoints.length,
    longitude: allPoints.reduce((sum, point) => sum + Number(point.longitude), 0) / allPoints.length
  } : { latitude: 30, longitude: 110 };
  return { ...center, scale: mapScale(allPoints, trip.id === 'china-diary' ? 4 : 5), markers, polylines, places: source };
}

module.exports = {
  catalog: CATALOG,
  stats: CATALOG.stats,
  decorate,
  formatRange,
  listTrips,
  getTrip,
  years,
  countrySummary,
  getCountry,
  chinaCities,
  tripMap,
  mapScale
};

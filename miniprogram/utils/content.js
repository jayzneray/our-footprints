const base = require('./catalog');
const legacyStore = require('./store');
const legacyContributions = require('./contributions');

const CONTENT_KEY = 'our-footprints.content.v2';
let cachedState = null;

function clone(value) {
  return value == null ? value : JSON.parse(JSON.stringify(value));
}

function baseTrip(id) {
  return base.catalog.trips.find((trip) => trip.id === id) || null;
}

function normalizePhoto(photo, index) {
  if (!photo) return null;
  const source = String(photo.path || photo.src || photo.large || photo.thumb || '');
  if (!source) return null;
  const id = String(photo.id || photo.key || `photo-${Date.now()}-${index}`);
  return {
    ...clone(photo),
    id,
    key: String(photo.key || id),
    path: source,
    src: String(photo.src || source),
    thumb: String(photo.thumb || photo.src || source),
    large: String(photo.large || photo.src || source),
    w: Number(photo.w) || 0,
    h: Number(photo.h) || 0,
    focusY: photo.focusY != null ? photo.focusY : (photo.fy != null ? photo.fy : 0.5),
    place: String(photo.place || ''),
    country: String(photo.country || ''),
    province: String(photo.province || ''),
    createdAt: Number(photo.createdAt) || Date.now()
  };
}

function normalizeTrip(input) {
  if (!input || !input.id) return null;
  const original = baseTrip(input.id);
  const photos = (Array.isArray(input.photos) ? input.photos : []).map(normalizePhoto).filter(Boolean);
  const requestedCover = String(input.coverKey || (input.cover && input.cover.key) || '');
  const cover = photos.find((photo) => photo.key === requestedCover || photo.id === requestedCover) || photos[0] || null;
  const second = photos.find((photo) => !cover || photo.key !== cover.key) || null;
  const start = String(input.start || input.date || '');
  const end = String(input.end || input.date || start);
  const summary = String(input.summary != null ? input.summary : (input.description || ''));
  const custom = input.custom != null ? !!input.custom : !original;
  const days = (Array.isArray(input.days) ? input.days : []).map((day, index) => ({
    ...clone(day),
    day: Number(day.day) || index + 1,
    date: String(day.date || start),
    city: String(day.city || input.location || ''),
    title: String(day.title || ''),
    text: String(day.text || ''),
    photoKeys: Array.isArray(day.photoKeys) ? day.photoKeys.slice() : (Array.isArray(day.pk) ? day.pk.slice() : [])
  }));
  return {
    ...clone(input),
    id: String(input.id),
    title: String(input.title || '未命名旅行'),
    kind: input.kind === 'local' ? 'trip' : String(input.kind || 'trip'),
    custom,
    edited: input.edited != null ? !!input.edited : false,
    year: start ? Number(start.slice(0, 4)) : (input.year || null),
    who: String(input.who || (custom ? 'tg' : '')),
    companion: String(input.companion || (custom ? '兴兴嘉怡一起' : '')),
    start,
    end,
    nights: Number(input.nights) || 0,
    location: String(input.location || ''),
    countries: Array.isArray(input.countries) ? input.countries.slice() : [],
    summary,
    description: summary,
    highlights: Array.isArray(input.highlights) ? input.highlights.slice() : [],
    transport: Array.isArray(input.transport) ? input.transport.slice() : [],
    unordered: !!input.unordered,
    photos,
    coverKey: cover ? cover.key : '',
    cover,
    second,
    portrait: !!(cover && cover.h > cover.w),
    stops: Array.isArray(input.stops) ? clone(input.stops) : [],
    timeline: Array.isArray(input.timeline) ? clone(input.timeline) : [],
    days,
    moments: Array.isArray(input.moments) ? clone(input.moments) : null,
    visits: Array.isArray(input.visits) ? clone(input.visits) : null,
    dayCount: Number(input.dayCount) || (start && end ? Math.max(1, Math.round((new Date(end) - new Date(start)) / 86400000) + 1) : 0),
    km: Number(input.km) || 0,
    cityCount: Number(input.cityCount) || new Set((input.stops || []).filter((stop) => !stop.area).map((stop) => stop.city)).size,
    legs: Array.isArray(input.legs) ? clone(input.legs) : [],
    pois: Array.isArray(input.pois) ? clone(input.pois) : [],
    direction: Array.isArray(input.direction) ? clone(input.direction) : [],
    createdAt: Number(input.createdAt) || (original ? 0 : Date.now()),
    updatedAt: Number(input.updatedAt) || Number(input.createdAt) || (original ? 0 : Date.now()),
    dirty: !!input.dirty
  };
}

function emptyState() {
  return { version: 2, migrated: false, trips: {}, deleted: {} };
}

function migrate(state) {
  if (state.migrated) return state;
  try {
    legacyStore.listTrips().forEach((trip) => {
      state.trips[trip.id] = normalizeTrip({
        ...trip,
        kind: 'trip',
        custom: true,
        edited: true,
        start: trip.date,
        end: trip.date,
        summary: trip.description,
        dirty: true
      });
    });
  } catch (error) {}
  try {
    legacyContributions.list().forEach((item) => {
      const original = baseTrip(item.tripId);
      if (!original) return;
      const existing = state.trips[item.tripId] || clone(original);
      const added = item.photos.map((photo) => ({
        ...photo,
        key: photo.id,
        src: photo.path,
        thumb: photo.path,
        large: photo.path,
        place: original.stops && original.stops[0] ? original.stops[0].city : '旅行途中',
        country: original.countries && original.countries[0] || ''
      }));
      state.trips[item.tripId] = normalizeTrip({
        ...existing,
        photos: (existing.photos || []).concat(added),
        summary: [existing.summary, item.text].filter((text) => text && text.trim()).join('\n\n'),
        edited: true,
        updatedAt: item.updatedAt,
        dirty: true
      });
    });
  } catch (error) {}
  state.migrated = true;
  writeState(state);
  return state;
}

function readState() {
  if (cachedState) return cachedState;
  let raw;
  try { raw = wx.getStorageSync(CONTENT_KEY); }
  catch (error) { throw new Error('无法读取旅行档案，请稍后重试'); }
  if (typeof raw === 'string' && raw) {
    try { raw = JSON.parse(raw); }
    catch (error) { throw new Error('旅行档案暂时无法读取，原数据尚未被覆盖'); }
  }
  const state = raw && typeof raw === 'object' ? raw : emptyState();
  state.trips = state.trips && typeof state.trips === 'object' ? state.trips : {};
  state.deleted = state.deleted && typeof state.deleted === 'object' ? state.deleted : {};
  Object.keys(state.trips).forEach((id) => { state.trips[id] = normalizeTrip(state.trips[id]); });
  cachedState = migrate(state);
  return cachedState;
}

function writeState(state) {
  try {
    wx.setStorageSync(CONTENT_KEY, state);
    cachedState = state;
  } catch (error) {
    throw new Error('保存空间不足或微信暂时无法写入，请先备份并释放空间');
  }
}

function rawTrip(id) {
  const state = readState();
  if (!id || state.deleted[id]) return null;
  return normalizeTrip(state.trips[id] || baseTrip(id));
}

function listRawTrips() {
  const state = readState();
  const all = base.catalog.trips.filter((trip) => !state.deleted[trip.id]).map((trip) => normalizeTrip(state.trips[trip.id] || trip));
  Object.keys(state.trips).forEach((id) => {
    if (!baseTrip(id) && !state.deleted[id]) all.push(normalizeTrip(state.trips[id]));
  });
  const regular = all.filter((trip) => trip.kind === 'trip').sort((a, b) => b.start.localeCompare(a.start) || b.updatedAt - a.updatedAt);
  return regular.concat(all.filter((trip) => trip.kind !== 'trip'));
}

function listTrips() {
  return listRawTrips().map((trip) => base.decorate(trip));
}

function getTrip(id) {
  const trip = rawTrip(id);
  return trip ? base.decorate(trip) : null;
}

function saveTrip(id, input) {
  const state = readState();
  const previous = rawTrip(id);
  const now = Date.now();
  const trip = normalizeTrip({
    ...(previous || {}),
    ...clone(input),
    id,
    custom: previous ? previous.custom : true,
    edited: true,
    createdAt: previous ? previous.createdAt : now,
    updatedAt: now,
    dirty: true
  });
  delete state.deleted[id];
  state.trips[id] = trip;
  writeState(state);
  return base.decorate(trip);
}

function deleteTrip(id) {
  const state = readState();
  const removed = rawTrip(id);
  if (!removed) return null;
  delete state.trips[id];
  state.deleted[id] = { id, updatedAt: Date.now(), dirty: true };
  writeState(state);
  removeUnusedPhotos(removed.photos);
  return removed;
}

function restoreTrip(id) {
  const original = baseTrip(id);
  if (!original) throw new Error('只有原站已有旅行可以恢复原版本');
  const state = readState();
  const previous = rawTrip(id);
  delete state.trips[id];
  delete state.deleted[id];
  writeState(state);
  if (previous) removeUnusedPhotos(previous.photos);
  return getTrip(id);
}

function applyRemote(records) {
  const state = readState();
  (Array.isArray(records) ? records : []).forEach((record) => {
    if (!record || !record.id) return;
    const remoteTime = Number(record.updatedAt) || 0;
    const local = state.trips[record.id];
    const tombstone = state.deleted[record.id];
    const localTime = Math.max(local && local.updatedAt || 0, tombstone && tombstone.updatedAt || 0);
    if ((local && local.dirty) || (tombstone && tombstone.dirty) || remoteTime < localTime) return;
    if (record.deleted) {
      delete state.trips[record.id];
      state.deleted[record.id] = { id: record.id, updatedAt: remoteTime, dirty: false };
    } else if (record.trip) {
      state.trips[record.id] = normalizeTrip({ ...record.trip, updatedAt: remoteTime, dirty: false });
      delete state.deleted[record.id];
    }
  });
  writeState(state);
}

function dirtyRecords() {
  const state = readState();
  const records = Object.values(state.trips).filter((trip) => trip.dirty).map((trip) => ({ id: trip.id, updatedAt: trip.updatedAt, trip: clone(trip), deleted: false }));
  Object.values(state.deleted).filter((item) => item.dirty).forEach((item) => records.push({ ...clone(item), deleted: true, trip: null }));
  return records;
}

function stats() {
  const trips = listRawTrips();
  const countries = new Set();
  const cities = new Set();
  trips.forEach((trip) => {
    (trip.countries || []).forEach((country) => countries.add(country));
    (trip.stops || []).forEach((stop) => { if (stop.city) cities.add(stop.city); });
  });
  return {
    trips: trips.filter((trip) => trip.kind === 'trip').length,
    entries: trips.length,
    countries: countries.size,
    cities: cities.size,
    photos: trips.reduce((sum, trip) => sum + trip.photos.length, 0)
  };
}

function years() {
  return [...new Set(listTrips().map((trip) => trip.yearLabel))].sort((a, b) => {
    if (a === '合集') return 1;
    if (b === '合集') return -1;
    return Number(b) - Number(a);
  });
}

function countrySummary() {
  const trips = listTrips();
  const names = [...new Set(trips.reduce((all, trip) => all.concat(trip.countries || []), []))];
  return names.map((name) => {
    const matches = trips.filter((trip) => (trip.countries || []).includes(name));
    const stops = [];
    matches.forEach((trip) => (trip.stops || []).forEach((stop) => {
      if (stop.country === name && !stop.area && !stops.some((item) => item.city === stop.city)) stops.push(stop);
    }));
    const loose = base.catalog.loosePhotos.filter((photo) => photo.country === name);
    const coverTrip = matches.find((trip) => trip.cover && trip.cover.country === name) || matches.find((trip) => trip.cover);
    return {
      name,
      english: base.catalog.countryEn[name] || '',
      tripCount: matches.length,
      photoCount: matches.reduce((sum, trip) => sum + trip.photos.filter((photo) => photo.country === name).length, 0) + loose.length,
      cityCount: stops.length,
      cover: coverTrip ? coverTrip.thumbUrl : (loose[0] ? loose[0].thumb : ''),
      longitude: stops.length ? stops.reduce((sum, stop) => sum + Number(stop.lng), 0) / stops.length : 0,
      latitude: stops.length ? stops.reduce((sum, stop) => sum + Number(stop.lat), 0) / stops.length : 0,
      markerId: names.indexOf(name) + 1
    };
  }).sort((a, b) => b.tripCount - a.tripCount || a.name.localeCompare(b.name, 'zh-CN'));
}

function getCountry(name) {
  const trips = listTrips().filter((trip) => (trip.countries || []).includes(name));
  if (!trips.length) return null;
  const photosByKey = {};
  trips.forEach((trip) => trip.photos.forEach((photo) => {
    if (photo.country === name) photosByKey[`${trip.id}:${photo.key}`] = { ...photo, tripId: trip.id, tripTitle: trip.title };
  }));
  base.catalog.loosePhotos.filter((photo) => photo.country === name).forEach((photo) => {
    photosByKey[`archive:${photo.key}`] = { ...photo, tripId: '', tripTitle: '国家档案' };
  });
  const stops = [];
  trips.forEach((trip) => (trip.stops || []).forEach((stop) => {
    if (stop.country === name && !stop.area && !stops.some((item) => item.city === stop.city)) stops.push(stop);
  }));
  return { ...countrySummary().find((country) => country.name === name), trips, stops, photos: Object.values(photosByKey) };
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

function removeUnusedPhotos(photos) {
  const state = readState();
  const referenced = new Set();
  Object.values(state.trips).forEach((trip) => trip.photos.forEach((photo) => referenced.add(photo.path)));
  (photos || []).map(normalizePhoto).filter(Boolean).forEach((photo) => {
    if (referenced.has(photo.path)) return;
    if (legacyStore.isManagedPhoto(photo.path) || legacyContributions.isManagedPhoto(photo.path)) {
      try { wx.getFileSystemManager().unlinkSync(photo.path); } catch (error) {}
    }
  });
}

module.exports = {
  CONTENT_KEY,
  catalog: base.catalog,
  createTripId: legacyStore.createTripId,
  savePhotos: legacyStore.savePhotos,
  listTrips,
  listRawTrips,
  getTrip,
  rawTrip,
  saveTrip,
  deleteTrip,
  restoreTrip,
  applyRemote,
  dirtyRecords,
  removeUnusedPhotos,
  stats,
  years,
  countrySummary,
  getCountry,
  chinaCities,
  tripMap: base.tripMap,
  mapScale: base.mapScale,
  formatRange: base.formatRange
};

import type { IncomingMessage, ServerResponse } from 'node:http';
import GtfsRealtimeBindings from 'gtfs-realtime-bindings';

const TFNSW_BASE = 'https://api.transport.nsw.gov.au';

type GtfsModeKey =
  | 'sydneytrains'
  | 'metro'
  | 'buses'
  | 'ferries'
  | 'lightrail_innerwest'
  | 'lightrail_cbd'
  | 'lightrail_parramatta'
  | 'lightrail_newcastle';

const VEHICLE_POS_ENDPOINTS: Record<GtfsModeKey, string> = {
  sydneytrains: '/v2/gtfs/vehiclepos/sydneytrains',
  metro: '/v2/gtfs/vehiclepos/metro',
  buses: '/v1/gtfs/vehiclepos/buses',
  ferries: '/v1/gtfs/vehiclepos/ferries/sydneyferries',
  lightrail_innerwest: '/v2/gtfs/vehiclepos/lightrail/innerwest',
  lightrail_cbd: '/v1/gtfs/vehiclepos/lightrail/cbdandsoutheast',
  lightrail_parramatta: '/v1/gtfs/vehiclepos/lightrail/parramatta',
  lightrail_newcastle: '/v1/gtfs/vehiclepos/lightrail/newcastle',
};

const TRIP_UPDATES_ENDPOINTS: Partial<Record<GtfsModeKey, string>> = {
  sydneytrains: '/v2/gtfs/realtime/sydneytrains',
  metro: '/v2/gtfs/realtime/metro',
  buses: '/v1/gtfs/realtime/buses',
  ferries: '/v1/gtfs/realtime/ferries/sydneyferries',
};

const ALERTS_ENDPOINTS: Record<string, string> = {
  all: '/v2/gtfs/alerts/all',
  sydneytrains: '/v2/gtfs/alerts/sydneytrains',
  metro: '/v2/gtfs/alerts/metro',
  buses: '/v2/gtfs/alerts/buses',
  ferries: '/v2/gtfs/alerts/ferries',
  lightrail: '/v2/gtfs/alerts/lightrail',
  nswtrains: '/v2/gtfs/alerts/nswtrains',
};

const SYDNEY_TRAIN_COLORS: Record<string, string> = {
  T1: '#F99D1C',
  T2: '#0098CD',
  T3: '#F37021',
  T4: '#005AA3',
  T5: '#C4258F',
  T6: '#7C3E21',
  T7: '#6F818E',
  T8: '#00954C',
  T9: '#D11F2F',
  BMT: '#F99D1C',
  CCN: '#D11F2F',
  HUN: '#833134',
  SCO: '#005AA3',
  SHL: '#00954C',
};

const LIGHT_RAIL_COLORS: Record<string, string> = {
  L1: '#BE1622',
  L2: '#DD1E25',
  L3: '#781140',
  L4: '#BB2043',
  NLR: '#BE1622',
};

const FERRY_COLORS: Record<string, string> = {
  F1: '#00774B',
  F2: '#144734',
  F3: '#648C3C',
  F4: '#82A61E',
  F5: '#286142',
  F6: '#00AB51',
  F7: '#00B189',
  F8: '#55622B',
  F9: '#5AB031',
  F10: '#5AB031',
};

function getLineColor(lineShortName?: string, modeClass?: number): string {
  const code = (lineShortName || '').trim().toUpperCase();
  if (code) {
    if (SYDNEY_TRAIN_COLORS[code]) return SYDNEY_TRAIN_COLORS[code];
    if (code === 'M1' || code === 'M' || code.startsWith('SMNW') || code.includes('METRO')) {
      return '#009B77';
    }
    if (LIGHT_RAIL_COLORS[code]) return LIGHT_RAIL_COLORS[code];
    if (FERRY_COLORS[code]) return FERRY_COLORS[code];
    const twoChar = code.slice(0, 2);
    if (SYDNEY_TRAIN_COLORS[twoChar]) return SYDNEY_TRAIN_COLORS[twoChar];
    if (LIGHT_RAIL_COLORS[twoChar]) return LIGHT_RAIL_COLORS[twoChar];
    if (FERRY_COLORS[twoChar]) return FERRY_COLORS[twoChar];
    if (/^F\d+$/.test(code)) return '#5AB031';
    if (/^L\d+$/.test(code)) return '#BE1622';
    if (/^B\d+$/.test(code)) return '#F9B233';
  }
  switch (modeClass) {
    case 1:
      return '#F99D1C';
    case 2:
      return '#009B77';
    case 4:
      return '#BE1622';
    case 5:
    case 11:
      return '#00B5EF';
    case 7:
      return '#732A82';
    case 9:
      return '#5AB031';
    default:
      return '#8E8E93';
  }
}

interface CacheEntry {
  fetchedAt: number;
  feed: any;
}

const feedCache = new Map<string, CacheEntry>();

function getTransitRealtime() {
  const mod = GtfsRealtimeBindings as any;
  const rt = mod?.transit_realtime || mod?.default?.transit_realtime;
  if (!rt?.FeedMessage) {
    throw new Error('GTFS Realtime protobuf decoder is unavailable in this runtime.');
  }
  return rt;
}

function getApiKey(): string {
  const key = (process.env.TFNSW_API_KEY || '').trim();
  if (!key) {
    throw new Error(
      'TFNSW_API_KEY environment variable is not configured on the server. Please add TFNSW_API_KEY in Vercel/Netlify Environment Variables and redeploy.'
    );
  }
  return key;
}

async function tfnswFetch(pathAndQuery: string): Promise<Response> {
  const key = getApiKey();
  return fetch(`${TFNSW_BASE}${pathAndQuery}`, {
    headers: {
      Authorization: `apikey ${key}`,
      Accept: 'application/json, application/x-google-protobuf, */*',
    },
  });
}

async function readUpstreamError(resp: Response, label: string): Promise<string> {
  try {
    const text = await resp.text();
    if (text) {
      try {
        const json = JSON.parse(text);
        const detail =
          json?.ErrorDetails?.Message ||
          json?.error?.message ||
          (typeof json?.error === 'string' ? json.error : null) ||
          json?.message;
        if (detail) return `${label} (${resp.status}): ${detail}`;
      } catch {
        return `${label} (${resp.status}): ${text.slice(0, 180)}`;
      }
    }
  } catch {
    // ignore
  }
  return `${label} failed with HTTP ${resp.status}`;
}

async function getDecodedFeed(endpoint: string, ttlMs: number): Promise<any> {
  const now = Date.now();
  const cached = feedCache.get(endpoint);
  if (cached && now - cached.fetchedAt < ttlMs) {
    return cached.feed;
  }
  const resp = await tfnswFetch(endpoint);
  if (!resp.ok) {
    throw new Error(await readUpstreamError(resp, 'TfNSW GTFS-RT feed'));
  }
  const buffer = await resp.arrayBuffer();
  const rt = getTransitRealtime();
  const feed = rt.FeedMessage.decode(new Uint8Array(buffer));
  feedCache.set(endpoint, { fetchedAt: now, feed });
  return feed;
}

function toNumberTimestamp(val: any): number {
  if (val === undefined || val === null) return 0;
  if (typeof val === 'number') return val;
  if (typeof val === 'object' && typeof val.toNumber === 'function') return val.toNumber();
  return Number(val) || 0;
}

function decodeTrainSetType(realtimeTripId?: string, numberOfCars?: number): string | undefined {
  if (!realtimeTripId) return numberOfCars ? `${numberOfCars}-car train` : undefined;
  const parts = realtimeTripId.split('.');
  if (parts.length >= 6) {
    const typeCode = parts[4].toUpperCase();
    const carCode = Number(parts[5]) || numberOfCars;
    const typeMap: Record<string, string> = {
      A: 'Waratah (Series 1)',
      B: 'Waratah (Series 2)',
      T: 'Tangara',
      M: 'Millennium',
      H: 'OSCAR',
      K: 'K-set',
      V: 'V-set',
      D: 'Mariyung',
      J: 'Hunter',
      N: 'Endeavour',
      P: 'Xplorer',
      Z: 'Tangara',
      C: 'C-set',
    };
    const label = typeMap[typeCode];
    if (label && carCode) return `${label} • ${carCode}-car train`;
    if (label) return label;
    if (carCode) return `${carCode}-car train`;
  }
  return numberOfCars ? `${numberOfCars}-car train` : undefined;
}

function mapModeToGtfs(modeClass: number, lineShortName: string): GtfsModeKey | undefined {
  const code = lineShortName.toUpperCase();
  if (modeClass === 2 || code === 'M1' || code.includes('METRO')) return 'metro';
  if (modeClass === 1) return 'sydneytrains';
  if (modeClass === 5 || modeClass === 11) return 'buses';
  if (modeClass === 9) return 'ferries';
  if (modeClass === 4) {
    if (code === 'L1') return 'lightrail_innerwest';
    if (code === 'L4') return 'lightrail_parramatta';
    if (code === 'NLR') return 'lightrail_newcastle';
    return 'lightrail_cbd';
  }
  return undefined;
}

function computeDelayMinutes(planned?: string, estimated?: string): number {
  if (!planned || !estimated) return 0;
  const p = Date.parse(planned);
  const e = Date.parse(estimated);
  if (Number.isNaN(p) || Number.isNaN(e)) return 0;
  return Math.round((e - p) / 60000);
}

function stripHtml(text: string): string {
  return text
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&#x27;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function normalizeStopName(raw: string): string {
  return raw
    .replace(/,\s*Platform\s+\d+.*$/i, '')
    .replace(/,\s*Wharf\s+\d+.*$/i, '')
    .replace(/,\s*Stand\s+\w+.*$/i, '')
    .replace(/,\s*Sydney$/i, '')
    .replace(/\s+Station$/i, '')
    .trim();
}

function parseModeFilter(mode?: string): number[] | null {
  if (!mode || mode === 'auto' || mode === 'all') return null;
  switch (mode) {
    case 'train':
      return [1, 2];
    case 'metro':
      return [2];
    case 'bus':
      return [5, 7];
    case 'ferry':
      return [9];
    case 'lightrail':
      return [4];
    case 'school':
      return [11, 5];
    default:
      return null;
  }
}

function mapStopLocation(loc: any) {
  if (!loc || (loc.type !== 'stop' && loc.type !== 'platform')) return null;
  const coord = Array.isArray(loc.coord) ? loc.coord : loc.parent?.coord;
  if (!coord || coord.length < 2) return null;
  const lat = Number(coord[0]);
  const lng = Number(coord[1]);
  if (Number.isNaN(lat) || Number.isNaN(lng)) return null;

  const modes: number[] = Array.isArray(loc.modes)
    ? loc.modes
    : Array.isArray(loc.productClasses)
      ? loc.productClasses
      : Array.isArray(loc.parent?.modes)
        ? loc.parent.modes
        : [];

  const fullName: string = loc.name || loc.disassembledName || 'Unknown Stop';
  const shortName: string = normalizeStopName(loc.disassembledName || fullName);
  const suburb: string | undefined =
    loc.parent?.type === 'locality'
      ? loc.parent.name
      : loc.parent?.parent?.type === 'locality'
        ? loc.parent.parent.name
        : undefined;

  return {
    id: String(loc.id),
    name: fullName,
    shortName: shortName || fullName,
    suburb,
    lat,
    lng,
    modes,
    type: loc.type,
    distanceMeters:
      typeof loc.properties?.distance === 'number'
        ? loc.properties.distance
        : loc.properties?.distance
          ? Number(loc.properties.distance)
          : undefined,
    parentId: loc.parent?.id ? String(loc.parent.id) : undefined,
  };
}

function parseTripInfos(infos: any[], fallbackLine?: string) {
  if (!Array.isArray(infos)) return [];
  const seen = new Set<string>();
  const out: any[] = [];
  for (const info of infos) {
    const id = String(info.id || info.urlText || info.subtitle || Math.random());
    if (seen.has(id)) continue;
    seen.add(id);
    const title = stripHtml(String(info.subtitle || info.urlText || info.properties?.smsText || 'Service Update'));
    const rawContent = info.content || info.infoLinks?.[0]?.content || info.properties?.speechText || title;
    const content = stripHtml(String(rawContent));
    const priorityRaw = String(info.priority || 'normal');
    const priority =
      priorityRaw === 'veryHigh' || priorityRaw === 'high' || priorityRaw === 'low'
        ? priorityRaw
        : 'normal';
    out.push({
      id,
      title,
      content,
      priority,
      url: info.url || info.infoLinks?.[0]?.url,
      type: info.type || info.properties?.infoType,
      affectedLine: fallbackLine,
    });
  }
  return out;
}

function getLegLineShortName(leg: any): string {
  const modeClass = Number(leg.transportation?.product?.class ?? leg.transportation?.product?.id ?? 0);
  if (modeClass === 99 || modeClass === 100) return 'Walk';
  const raw =
    leg.transportation?.disassembledName ||
    leg.transportation?.number ||
    leg.transportation?.name ||
    '';
  const trimmed = String(raw).trim();
  if (modeClass === 2) {
    return /^M\d+/i.test(trimmed) ? trimmed.toUpperCase() : 'M1';
  }
  if (modeClass === 1 && /^[A-Z]\d+/i.test(trimmed)) {
    return trimmed.split(/\s+/)[0].toUpperCase();
  }
  if (modeClass === 4 && /^L\d+/i.test(trimmed)) {
    return trimmed.split(/\s+/)[0].toUpperCase();
  }
  if (modeClass === 9 && /^F\d+/i.test(trimmed)) {
    return trimmed.split(/\s+/)[0].toUpperCase();
  }
  if (trimmed.length <= 6) return trimmed;
  return trimmed.split(/\s+/)[0];
}

function formatOccupancyStatus(code?: number | string): string | undefined {
  if (code === undefined || code === null) return undefined;
  const map: Record<number, string> = {
    0: 'EMPTY',
    1: 'MANY_SEATS_AVAILABLE',
    2: 'FEW_SEATS_AVAILABLE',
    3: 'STANDING_ROOM_ONLY',
    4: 'CRUSHED_STANDING_ROOM_ONLY',
    5: 'FULL',
    6: 'NOT_ACCEPTING_PASSENGERS',
  };
  if (typeof code === 'number') return map[code];
  return String(code);
}

function formatVehicleStopStatus(code?: number | string): string | undefined {
  if (code === undefined || code === null) return undefined;
  const map: Record<number, string> = {
    0: 'INCOMING_AT',
    1: 'STOPPED_AT',
    2: 'IN_TRANSIT_TO',
  };
  if (typeof code === 'number') return map[code];
  return String(code);
}

async function handleStopFinder(params: URLSearchParams) {
  const q = (params.get('q') || '').trim();
  if (!q) return { status: 200, body: { stops: [] } };

  const mode = params.get('mode') || undefined;
  const allowedModes = parseModeFilter(mode);

  const apiParams = new URLSearchParams({
    outputFormat: 'rapidJSON',
    type_sf: 'any',
    name_sf: q,
    coordOutputFormat: 'EPSG:4326',
    anyObjFilter_sf: '2',
    TfNSWSF: 'true',
    version: '10.2.1.42',
  });

  const resp = await tfnswFetch(`/v1/tp/stop_finder?${apiParams.toString()}`);
  if (!resp.ok) {
    return { status: resp.status, body: { error: await readUpstreamError(resp, 'TfNSW stop_finder') } };
  }
  const data: any = await resp.json();
  const locations: any[] = Array.isArray(data.locations) ? data.locations : [];

  const seen = new Set<string>();
  const stops: any[] = [];
  for (const loc of locations) {
    const mapped = mapStopLocation(loc);
    if (!mapped) continue;
    const dedupKey = mapped.parentId || mapped.id;
    if (seen.has(dedupKey)) continue;
    if (allowedModes && mapped.modes.length > 0 && !mapped.modes.some((m: number) => allowedModes.includes(m))) {
      continue;
    }
    seen.add(dedupKey);
    stops.push(mapped);
    if (stops.length >= 25) break;
  }

  return { status: 200, body: { stops } };
}

async function handleCoord(params: URLSearchParams) {
  const lat = Number(params.get('lat'));
  const lng = Number(params.get('lng'));
  if (Number.isNaN(lat) || Number.isNaN(lng)) {
    return { status: 400, body: { error: 'Valid lat and lng query parameters are required.' } };
  }
  const radius = Math.min(Math.max(Number(params.get('radius') || 2500), 200), 10000);
  const mode = params.get('mode') || undefined;
  const allowedModes = parseModeFilter(mode);

  const apiParams = new URLSearchParams({
    outputFormat: 'rapidJSON',
    coord: `${lng}:${lat}:EPSG:4326`,
    coordOutputFormat: 'EPSG:4326',
    inclFilter: '1',
    type_1: 'BUS_POINT',
    radius_1: String(radius),
    PoisOnMapMacro: 'true',
    version: '10.2.1.42',
  });

  const resp = await tfnswFetch(`/v1/tp/coord?${apiParams.toString()}`);
  if (!resp.ok) {
    return { status: resp.status, body: { error: await readUpstreamError(resp, 'TfNSW coord') } };
  }
  const data: any = await resp.json();
  const locations: any[] = Array.isArray(data.locations) ? data.locations : [];

  const seen = new Set<string>();
  const stops: any[] = [];
  for (const loc of locations) {
    const parentStop = loc.parent?.type === 'stop' ? loc.parent : null;
    const rawTarget = parentStop
      ? {
          ...parentStop,
          coord: parentStop.coord || loc.coord,
          modes: parentStop.modes || loc.modes || loc.productClasses || [],
          properties: { ...parentStop.properties, distance: loc.properties?.distance },
        }
      : loc;
    const mapped = mapStopLocation(rawTarget);
    if (!mapped) continue;
    if (seen.has(mapped.id)) continue;
    if (allowedModes && mapped.modes.length > 0 && !mapped.modes.some((m: number) => allowedModes.includes(m))) {
      continue;
    }
    seen.add(mapped.id);
    stops.push(mapped);
  }

  stops.sort((a, b) => (a.distanceMeters ?? 999999) - (b.distanceMeters ?? 999999));
  return { status: 200, body: { stops: stops.slice(0, 40) } };
}

async function handleTrip(params: URLSearchParams) {
  const from = (params.get('from') || '').trim();
  const to = (params.get('to') || '').trim();
  if (!from || !to) {
    return { status: 400, body: { error: 'Both from and to stop IDs are required.' } };
  }

  const count = Math.min(Math.max(Number(params.get('count') || 10), 1), 15);
  const mode = (params.get('mode') || 'auto').toLowerCase();

  const apiParams = new URLSearchParams({
    outputFormat: 'rapidJSON',
    coordOutputFormat: 'EPSG:4326',
    depArrMacro: 'dep',
    type_origin: 'any',
    name_origin: from,
    type_destination: 'any',
    name_destination: to,
    calcNumberOfTrips: String(count),
    TfNSWTR: 'true',
    version: '10.2.1.42',
  });

  if (mode === 'ferry') {
    apiParams.set('excludedMeans', 'checkbox');
    ['1', '2', '4', '5', '7', '11'].forEach((id) => apiParams.set(`exclMOT_${id}`, '1'));
  } else if (mode === 'lightrail') {
    apiParams.set('excludedMeans', 'checkbox');
    ['1', '2', '5', '7', '9', '11'].forEach((id) => apiParams.set(`exclMOT_${id}`, '1'));
  } else if (mode === 'bus' || mode === 'school') {
    apiParams.set('excludedMeans', 'checkbox');
    ['1', '2', '4', '9'].forEach((id) => apiParams.set(`exclMOT_${id}`, '1'));
  } else if (mode === 'train' || mode === 'metro') {
    apiParams.set('excludedMeans', 'checkbox');
    ['4', '5', '7', '9', '11'].forEach((id) => apiParams.set(`exclMOT_${id}`, '1'));
  }

  const dateParam = params.get('date');
  const timeParam = params.get('time');
  if (dateParam) apiParams.set('itdDate', dateParam);
  if (timeParam) apiParams.set('itdTime', timeParam);

  let resp = await tfnswFetch(`/v1/tp/trip?${apiParams.toString()}`);
  if (!resp.ok) {
    return { status: resp.status, body: { error: await readUpstreamError(resp, 'TfNSW trip') } };
  }
  let data: any = await resp.json();
  let journeys: any[] = Array.isArray(data.journeys) ? data.journeys : [];

  if (journeys.length === 0 && mode !== 'auto') {
    const fallbackParams = new URLSearchParams({
      outputFormat: 'rapidJSON',
      coordOutputFormat: 'EPSG:4326',
      depArrMacro: 'dep',
      type_origin: 'any',
      name_origin: from,
      type_destination: 'any',
      name_destination: to,
      calcNumberOfTrips: String(count),
      TfNSWTR: 'true',
      version: '10.2.1.42',
    });
    resp = await tfnswFetch(`/v1/tp/trip?${fallbackParams.toString()}`);
    if (resp.ok) {
      data = await resp.json();
      journeys = Array.isArray(data.journeys) ? data.journeys : [];
    }
  }

  const departures: any[] = journeys.map((journey, idx) => {
    const rawLegs: any[] = Array.isArray(journey.legs) ? journey.legs : [];
    const legs = rawLegs.map((leg) => {
      const modeClass = Number(leg.transportation?.product?.class ?? leg.transportation?.product?.id ?? 100);
      const isWalk = modeClass === 99 || modeClass === 100;
      const lineShortName = getLegLineShortName(leg);
      const lineColor = isWalk ? '#8E8E93' : getLineColor(lineShortName, modeClass);
      const realtimeTripId = leg.transportation?.properties?.RealtimeTripId || leg.transportation?.properties?.AVMSTripID;
      const gtfsTripId = leg.transportation?.properties?.gtfsTripId;
      const numberOfCars = leg.origin?.properties?.NumberOfCars
        ? Number(leg.origin.properties.NumberOfCars)
        : undefined;

      const depPlanned = leg.origin?.departureTimePlanned || leg.origin?.departureTimeBaseTimetable || '';
      const depEst = leg.origin?.departureTimeEstimated || depPlanned;
      const arrPlanned = leg.destination?.arrivalTimePlanned || leg.destination?.arrivalTimeBaseTimetable || '';
      const arrEst = leg.destination?.arrivalTimeEstimated || arrPlanned;
      const isRealtime = Boolean(leg.isRealtimeControlled || leg.origin?.departureTimeEstimated);

      const stopSequence = (Array.isArray(leg.stopSequence) ? leg.stopSequence : []).map((s: any) => {
        const sDepPlanned = s.departureTimePlanned || s.departureTimeBaseTimetable || s.arrivalTimePlanned;
        const sDepEst = s.departureTimeEstimated || s.arrivalTimeEstimated || sDepPlanned;
        const sArrPlanned = s.arrivalTimePlanned || s.arrivalTimeBaseTimetable || s.departureTimePlanned;
        const sArrEst = s.arrivalTimeEstimated || s.departureTimeEstimated || sArrPlanned;
        const sCoord = Array.isArray(s.coord) ? s.coord : [0, 0];
        return {
          id: String(s.id || s.properties?.stopId || ''),
          name: String(s.name || s.disassembledName || ''),
          shortName: normalizeStopName(String(s.disassembledName || s.name || '')),
          lat: Number(sCoord[0]) || 0,
          lng: Number(sCoord[1]) || 0,
          platformName: s.properties?.platformName || s.properties?.plannedPlatformName || undefined,
          arrivalTimePlanned: sArrPlanned || undefined,
          arrivalTimeEstimated: sArrEst || undefined,
          departureTimePlanned: sDepPlanned || undefined,
          departureTimeEstimated: sDepEst || undefined,
          delayMinutes: computeDelayMinutes(sArrPlanned || sDepPlanned, sArrEst || sDepEst),
          isRealtime: Boolean(s.arrivalTimeEstimated || s.departureTimeEstimated || leg.isRealtimeControlled),
          occupancy: s.properties?.occupancy || undefined,
          wheelchairAccessible: s.properties?.WheelchairAccess === 'true',
        };
      });

      const coords = (Array.isArray(leg.coords) ? leg.coords : [])
        .filter((c: any) => Array.isArray(c) && c.length >= 2)
        .map((c: any) => [Number(c[0]), Number(c[1])]);

      return {
        durationSeconds: Number(leg.duration || 0),
        isRealtimeControlled: isRealtime,
        isWalk,
        modeClass,
        modeName: String(leg.transportation?.product?.name || (isWalk ? 'Walk' : 'Transit')),
        lineShortName,
        lineFullName: String(leg.transportation?.name || lineShortName),
        lineDescription: String(leg.transportation?.description || ''),
        lineColor,
        destinationName: String(leg.transportation?.destination?.name || leg.destination?.disassembledName || ''),
        realtimeTripId: realtimeTripId ? String(realtimeTripId) : undefined,
        gtfsTripId: gtfsTripId ? String(gtfsTripId) : undefined,
        gtfsMode: isWalk ? undefined : mapModeToGtfs(modeClass, lineShortName),
        numberOfCars,
        trainSetType: modeClass === 1 ? decodeTrainSetType(realtimeTripId, numberOfCars) : undefined,
        occupancy: leg.origin?.properties?.occupancy || undefined,
        origin: {
          id: String(leg.origin?.id || ''),
          name: String(leg.origin?.name || ''),
          shortName: normalizeStopName(String(leg.origin?.disassembledName || leg.origin?.name || '')),
          platformName: leg.origin?.properties?.platformName || leg.origin?.properties?.plannedPlatformName,
          lat: Number(leg.origin?.coord?.[0] || 0),
          lng: Number(leg.origin?.coord?.[1] || 0),
          departureTimePlanned: depPlanned,
          departureTimeEstimated: depEst,
        },
        destination: {
          id: String(leg.destination?.id || ''),
          name: String(leg.destination?.name || ''),
          shortName: normalizeStopName(String(leg.destination?.disassembledName || leg.destination?.name || '')),
          platformName: leg.destination?.properties?.platformName || leg.destination?.properties?.plannedPlatformName,
          lat: Number(leg.destination?.coord?.[0] || 0),
          lng: Number(leg.destination?.coord?.[1] || 0),
          arrivalTimePlanned: arrPlanned,
          arrivalTimeEstimated: arrEst,
        },
        delayMinutes: computeDelayMinutes(depPlanned, depEst),
        stopSequence,
        coords,
        infos: parseTripInfos(leg.infos, lineShortName),
      };
    });

    const transitLegs = legs.filter((l: any) => !l.isWalk);
    const primaryLeg = transitLegs[0] || legs[0];
    const lastLeg = legs[legs.length - 1] || primaryLeg;
    const totalDuration = legs.reduce((acc: number, l: any) => acc + l.durationSeconds, 0);

    const allInfosMap = new Map<string, any>();
    for (const l of legs) {
      for (const info of l.infos) {
        if (!allInfosMap.has(info.id)) allInfosMap.set(info.id, info);
      }
    }

    const depPlanned = primaryLeg?.origin.departureTimePlanned || '';
    const depEst = primaryLeg?.origin.departureTimeEstimated || depPlanned;
    const arrPlanned = lastLeg?.destination.arrivalTimePlanned || '';
    const arrEst = lastLeg?.destination.arrivalTimeEstimated || arrPlanned;
    const platformPart = primaryLeg?.origin.platformName ? ` ${primaryLeg.origin.platformName}` : '';

    return {
      id: `${primaryLeg?.realtimeTripId || primaryLeg?.gtfsTripId || idx}-${depPlanned}`,
      isRealtime: transitLegs.some((l: any) => l.isRealtimeControlled),
      durationSeconds: totalDuration,
      departureTimePlanned: depPlanned,
      departureTimeEstimated: depEst,
      arrivalTimePlanned: arrPlanned,
      arrivalTimeEstimated: arrEst,
      delayMinutes: primaryLeg ? primaryLeg.delayMinutes : 0,
      primaryLine: primaryLeg?.lineShortName || 'Trip',
      primaryColor: primaryLeg?.lineColor || '#8E8E93',
      primaryModeClass: primaryLeg?.modeClass ?? 1,
      originLabel: primaryLeg ? `${primaryLeg.origin.shortName}${platformPart}` : '',
      platformLabel: primaryLeg?.origin.platformName || '',
      destinationLabel: primaryLeg?.destinationName || lastLeg?.destination.shortName || '',
      serviceDescription: primaryLeg?.lineDescription || primaryLeg?.lineFullName || '',
      interchanges: Math.max(0, transitLegs.length - 1),
      isAutomaticRouting: transitLegs.length > 1,
      legs,
      infos: Array.from(allInfosMap.values()),
    };
  });

  const withTransit = departures.filter((d) => d.legs.some((l: any) => !l.isWalk));
  const candidateDepartures = withTransit.length > 0 ? withTransit : departures;

  const dedupMap = new Map<string, any>();
  for (const dep of candidateDepartures) {
    const key = `${dep.primaryLine}|${dep.departureTimePlanned}|${dep.originLabel}`;
    const existing = dedupMap.get(key);
    if (
      !existing ||
      dep.interchanges < existing.interchanges ||
      (dep.interchanges === existing.interchanges && dep.durationSeconds < existing.durationSeconds)
    ) {
      dedupMap.set(key, dep);
    }
  }
  const finalDepartures = Array.from(dedupMap.values());
  finalDepartures.sort((a, b) => Date.parse(a.departureTimeEstimated) - Date.parse(b.departureTimeEstimated));
  finalDepartures.forEach((d, idx) => {
    d.id = `${d.id}-${d.interchanges}-${idx}`;
  });

  const alertMap = new Map<string, any>();
  for (const dep of finalDepartures) {
    for (const info of dep.infos) {
      if (!alertMap.has(info.id)) alertMap.set(info.id, info);
    }
  }

  return {
    status: 200,
    body: {
      updatedAt: new Date().toISOString(),
      departures: finalDepartures,
      alerts: Array.from(alertMap.values()),
    },
  };
}

async function handleVehiclePos(params: URLSearchParams) {
  const modeParam = (params.get('mode') || 'sydneytrains') as GtfsModeKey;
  const endpoint = VEHICLE_POS_ENDPOINTS[modeParam] || VEHICLE_POS_ENDPOINTS.sydneytrains;
  const tripId = (params.get('tripId') || '').trim();
  const routeHint = (params.get('route') || '').trim().toUpperCase();

  const feed = await getDecodedFeed(endpoint, 10000);
  const entities: any[] = Array.isArray(feed.entity) ? feed.entity : [];

  if (!tripId) {
    const active = entities
      .filter((e) => e.vehicle?.position?.latitude && e.vehicle?.position?.longitude)
      .filter((e) => !routeHint || String(e.vehicle?.trip?.routeId || '').toUpperCase().includes(routeHint))
      .slice(0, 60)
      .map((e) => ({
        id: String(e.id || e.vehicle?.vehicle?.id || ''),
        tripId: String(e.vehicle?.trip?.tripId || ''),
        routeId: String(e.vehicle?.trip?.routeId || ''),
        label: e.vehicle?.vehicle?.label ? String(e.vehicle.vehicle.label) : undefined,
        lat: Number(e.vehicle.position.latitude),
        lng: Number(e.vehicle.position.longitude),
        bearing: e.vehicle.position.bearing !== undefined ? Number(e.vehicle.position.bearing) : undefined,
        speed: e.vehicle.position.speed !== undefined ? Number(e.vehicle.position.speed) : undefined,
        timestamp: toNumberTimestamp(e.vehicle.timestamp),
        occupancyStatus: formatOccupancyStatus(e.vehicle.occupancyStatus),
      }));

    return {
      status: 200,
      body: {
        mode: modeParam,
        updatedAt: new Date().toISOString(),
        feedTimestamp: toNumberTimestamp(feed.header?.timestamp),
        count: entities.length,
        vehicles: active,
      },
    };
  }

  const normalizedTarget = tripId.toLowerCase();
  const match =
    entities.find((e) => String(e.vehicle?.trip?.tripId || '').toLowerCase() === normalizedTarget) ||
    entities.find((e) => {
      const tid = String(e.vehicle?.trip?.tripId || '').toLowerCase();
      return tid && (tid.includes(normalizedTarget) || normalizedTarget.includes(tid));
    });

  if (!match || !match.vehicle?.position) {
    return {
      status: 200,
      body: {
        found: false,
        updatedAt: new Date().toISOString(),
        feedTimestamp: toNumberTimestamp(feed.header?.timestamp),
      },
    };
  }

  const v = match.vehicle;
  const matchedTripId = String(v.trip?.tripId || tripId);
  return {
    status: 200,
    body: {
      found: true,
      updatedAt: new Date().toISOString(),
      feedTimestamp: toNumberTimestamp(feed.header?.timestamp),
      vehicle: {
        id: String(v.vehicle?.id || match.id || ''),
        label: v.vehicle?.label ? String(v.vehicle.label) : undefined,
        tripId: matchedTripId,
        routeId: v.trip?.routeId ? String(v.trip.routeId) : undefined,
        lat: Number(v.position.latitude),
        lng: Number(v.position.longitude),
        bearing: v.position.bearing !== undefined ? Number(v.position.bearing) : undefined,
        speed: v.position.speed !== undefined ? Number(v.position.speed) : undefined,
        timestamp: toNumberTimestamp(v.timestamp) || toNumberTimestamp(feed.header?.timestamp),
        currentStatus: formatVehicleStopStatus(v.currentStatus),
        occupancyStatus: formatOccupancyStatus(v.occupancyStatus),
        stopId: v.stopId ? String(v.stopId) : undefined,
        trainSetInfo:
          modeParam === 'sydneytrains'
            ? decodeTrainSetType(matchedTripId)
            : v.vehicle?.label
              ? String(v.vehicle.label)
              : undefined,
      },
    },
  };
}

async function handleTripUpdates(params: URLSearchParams) {
  const modeParam = (params.get('mode') || 'sydneytrains') as GtfsModeKey;
  const tripId = (params.get('tripId') || '').trim();
  const endpoint = TRIP_UPDATES_ENDPOINTS[modeParam];
  if (!endpoint || !tripId) {
    return { status: 200, body: { found: false, updatedAt: new Date().toISOString(), stops: [] } };
  }

  const feed = await getDecodedFeed(endpoint, 10000);
  const entities: any[] = Array.isArray(feed.entity) ? feed.entity : [];
  const normalizedTarget = tripId.toLowerCase();
  const match = entities.find((e) => {
    const tid = String(e.tripUpdate?.trip?.tripId || '').toLowerCase();
    return tid && (tid === normalizedTarget || tid.includes(normalizedTarget) || normalizedTarget.includes(tid));
  });

  if (!match || !match.tripUpdate?.stopTimeUpdate) {
    return { status: 200, body: { found: false, updatedAt: new Date().toISOString(), stops: [] } };
  }

  const stops = (match.tripUpdate.stopTimeUpdate || []).map((stu: any) => ({
    stopId: String(stu.stopId || ''),
    stopSequence: stu.stopSequence !== undefined ? Number(stu.stopSequence) : undefined,
    arrivalTime: stu.arrival?.time ? toNumberTimestamp(stu.arrival.time) : undefined,
    arrivalDelay: stu.arrival?.delay !== undefined ? Number(stu.arrival.delay) : undefined,
    departureTime: stu.departure?.time ? toNumberTimestamp(stu.departure.time) : undefined,
    departureDelay: stu.departure?.delay !== undefined ? Number(stu.departure.delay) : undefined,
  }));

  return {
    status: 200,
    body: {
      found: true,
      updatedAt: new Date().toISOString(),
      tripId: String(match.tripUpdate.trip?.tripId || tripId),
      stops,
    },
  };
}

async function handleAlerts(params: URLSearchParams) {
  const modeParam = (params.get('mode') || 'all').toLowerCase();
  const endpoint = ALERTS_ENDPOINTS[modeParam] || ALERTS_ENDPOINTS.all;
  const lineFilter = (params.get('line') || '').trim().toUpperCase();
  const stopFilter = (params.get('stopId') || '').trim();

  const feed = await getDecodedFeed(endpoint, 30000);
  const entities: any[] = Array.isArray(feed.entity) ? feed.entity : [];

  const alerts: any[] = [];
  for (const e of entities) {
    const alert = e.alert;
    if (!alert) continue;

    const informed: any[] = Array.isArray(alert.informedEntity) ? alert.informedEntity : [];
    if (lineFilter || stopFilter) {
      const matches = informed.some((ent) => {
        const rid = String(ent.routeId || '').toUpperCase();
        const sid = String(ent.stopId || '');
        return (!lineFilter || rid.includes(lineFilter)) && (!stopFilter || sid === stopFilter);
      });
      if (!matches) continue;
    }

    const header = alert.headerText?.translation?.[0]?.text || 'Service Alert';
    const desc = alert.descriptionText?.translation?.[0]?.text || header;
    const url = alert.url?.translation?.[0]?.text || undefined;

    alerts.push({
      id: String(e.id || header),
      title: stripHtml(String(header)),
      content: stripHtml(String(desc)),
      priority: 'normal',
      url,
      affectedLine: lineFilter || undefined,
    });
    if (alerts.length >= 20) break;
  }

  return { status: 200, body: { updatedAt: new Date().toISOString(), alerts } };
}

async function handleDepartureMon(params: URLSearchParams) {
  const stopId = (params.get('stopId') || '').trim();
  if (!stopId) return { status: 400, body: { error: 'stopId is required.' } };
  const apiParams = new URLSearchParams({
    outputFormat: 'rapidJSON',
    coordOutputFormat: 'EPSG:4326',
    mode: 'direct',
    type_dm: 'stop',
    name_dm: stopId,
    departureMonitorMacro: 'true',
    TfNSWDM: 'true',
    version: '10.2.1.42',
  });
  const resp = await tfnswFetch(`/v1/tp/departure_mon?${apiParams.toString()}`);
  if (!resp.ok) {
    return { status: resp.status, body: { error: await readUpstreamError(resp, 'TfNSW departure_mon') } };
  }
  return { status: 200, body: await resp.json() };
}

export async function dispatchTfnswRequest(searchParams: URLSearchParams): Promise<{
  status: number;
  body: unknown;
}> {
  const action = (searchParams.get('action') || '').trim();
  try {
    switch (action) {
      case 'stop_finder':
        return await handleStopFinder(searchParams);
      case 'coord':
        return await handleCoord(searchParams);
      case 'trip':
        return await handleTrip(searchParams);
      case 'vehicle_pos':
        return await handleVehiclePos(searchParams);
      case 'trip_updates':
        return await handleTripUpdates(searchParams);
      case 'alerts':
        return await handleAlerts(searchParams);
      case 'departure_mon':
        return await handleDepartureMon(searchParams);
      default:
        return {
          status: 400,
          body: {
            error:
              'Invalid action. Supported: stop_finder, coord, trip, vehicle_pos, trip_updates, alerts, departure_mon',
          },
        };
    }
  } catch (err: any) {
    const message = err instanceof Error ? err.message : String(err || 'Unexpected server error');
    const safeMsg = message.replace(/apikey\s+[A-Za-z0-9._-]+/gi, 'apikey [REDACTED]');
    return { status: 500, body: { error: safeMsg } };
  }
}

export default async function handler(
  req: IncomingMessage & { url?: string; query?: Record<string, string | string[] | undefined> },
  res: ServerResponse
) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  const parsed = new URL(req.url || '/', 'http://localhost');
  const searchParams = new URLSearchParams(parsed.searchParams);
  if (req.query && typeof req.query === 'object') {
    for (const [k, v] of Object.entries(req.query)) {
      if (v === undefined || searchParams.has(k)) continue;
      searchParams.set(k, Array.isArray(v) ? v[0] : v);
    }
  }

  const result = await dispatchTfnswRequest(searchParams);
  res.statusCode = result.status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(result.body));
}

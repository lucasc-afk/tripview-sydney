import type {
  GtfsModeKey,
  ServiceAlertItem,
  StopItem,
  TransportModeKey,
  TripDeparture,
  TripUpdatesDTO,
  VehiclePositionDTO,
} from '../types/transit';

const API_BASE = '/api/tfnsw';

function extractErrorMessage(errData: unknown, rawText: string, status: number): string {
  if (errData && typeof errData === 'object') {
    const obj = errData as Record<string, any>;
    if (typeof obj.error === 'string' && obj.error.trim()) {
      return `HTTP ${status}: ${obj.error.trim()}`;
    }
    if (obj.error && typeof obj.error === 'object') {
      const code = obj.error.code ? `[${obj.error.code}] ` : '';
      const message =
        typeof obj.error.message === 'string'
          ? obj.error.message
          : JSON.stringify(obj.error);
      return `HTTP ${status}: ${code}${message}`;
    }
    if (typeof obj.ErrorDetails?.Message === 'string' && obj.ErrorDetails.Message.trim()) {
      return `HTTP ${status}: ${obj.ErrorDetails.Message.trim()}`;
    }
    if (typeof obj.message === 'string' && obj.message.trim()) {
      return `HTTP ${status}: ${obj.message.trim()}`;
    }
    try {
      return `HTTP ${status}: ${JSON.stringify(obj)}`;
    } catch {
      // fall through
    }
  }
  if (rawText.trim()) {
    return `HTTP ${status}: ${rawText.trim().slice(0, 240)}`;
  }
  return `HTTP ${status}: Request failed`;
}

async function fetchJson<T>(params: Record<string, string | number | undefined>): Promise<T> {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') qs.set(k, String(v));
  }
  const resp = await fetch(`${API_BASE}?${qs.toString()}`, {
    headers: { Accept: 'application/json' },
  });
  const rawText = await resp.text();
  let parsed: unknown = null;
  if (rawText) {
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = null;
    }
  }
  if (!resp.ok) {
    throw new Error(extractErrorMessage(parsed, rawText, resp.status));
  }
  if (parsed === null) {
    throw new Error(`HTTP ${resp.status}: Server returned non-JSON response (${rawText.slice(0, 120)})`);
  }
  return parsed as T;
}

export async function searchStops(query: string, mode?: TransportModeKey): Promise<StopItem[]> {
  if (!query.trim()) return [];
  const data = await fetchJson<{ stops: StopItem[] }>({
    action: 'stop_finder',
    q: query.trim(),
    mode: mode && mode !== 'auto' ? mode : undefined,
  });
  return data.stops || [];
}

export async function findNearbyStops(
  lat: number,
  lng: number,
  mode?: TransportModeKey,
  radius = 2500
): Promise<StopItem[]> {
  const data = await fetchJson<{ stops: StopItem[] }>({
    action: 'coord',
    lat,
    lng,
    radius,
    mode: mode && mode !== 'auto' ? mode : undefined,
  });
  return data.stops || [];
}

export async function fetchTrips(
  fromStopId: string,
  toStopId: string,
  mode: TransportModeKey = 'auto',
  count = 10
): Promise<{
  updatedAt: string;
  departures: TripDeparture[];
  alerts: ServiceAlertItem[];
}> {
  return fetchJson({
    action: 'trip',
    from: fromStopId,
    to: toStopId,
    mode,
    count,
  });
}

export async function fetchVehiclePosition(
  mode: GtfsModeKey,
  tripId: string,
  route?: string
): Promise<VehiclePositionDTO> {
  return fetchJson<VehiclePositionDTO>({
    action: 'vehicle_pos',
    mode,
    tripId,
    route,
  });
}

export async function fetchTripUpdates(
  mode: GtfsModeKey,
  tripId: string
): Promise<TripUpdatesDTO> {
  return fetchJson<TripUpdatesDTO>({
    action: 'trip_updates',
    mode,
    tripId,
  });
}

export async function fetchAlerts(
  mode = 'all',
  line?: string,
  stopId?: string
): Promise<{ updatedAt: string; alerts: ServiceAlertItem[] }> {
  return fetchJson({
    action: 'alerts',
    mode,
    line,
    stopId,
  });
}

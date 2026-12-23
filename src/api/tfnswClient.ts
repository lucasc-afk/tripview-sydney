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

async function fetchJson<T>(params: Record<string, string | number | undefined>): Promise<T> {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') qs.set(k, String(v));
  }
  const resp = await fetch(`${API_BASE}?${qs.toString()}`, {
    headers: { Accept: 'application/json' },
  });
  if (!resp.ok) {
    let msg = `Request failed (${resp.status})`;
    try {
      const errData = await resp.json();
      if (errData?.error) msg = errData.error;
    } catch {
      // ignore parse failure
    }
    throw new Error(msg);
  }
  return resp.json() as Promise<T>;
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

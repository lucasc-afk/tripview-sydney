export type TransportModeKey =
  | 'auto'
  | 'train'
  | 'metro'
  | 'bus'
  | 'ferry'
  | 'lightrail'
  | 'school';

export type GtfsModeKey =
  | 'sydneytrains'
  | 'metro'
  | 'buses'
  | 'ferries'
  | 'lightrail_innerwest'
  | 'lightrail_cbd'
  | 'lightrail_parramatta'
  | 'lightrail_newcastle';

export interface StopItem {
  id: string;
  name: string;
  shortName: string;
  suburb?: string;
  lat: number;
  lng: number;
  modes: number[]; // TfNSW product classes: 1=Train, 2=Metro, 4=LightRail, 5=Bus, 7=Coach, 9=Ferry, 11=SchoolBus
  type?: 'stop' | 'platform';
  distanceMeters?: number;
  parentId?: string;
  lines?: string[]; // optional hint e.g. ['T1', 'M1']
}

export interface ServiceAlertItem {
  id: string;
  title: string;
  content: string;
  priority: 'veryHigh' | 'high' | 'normal' | 'low';
  url?: string;
  type?: string;
  affectedLine?: string;
}

export interface StopTimeItem {
  id: string;
  name: string;
  shortName: string;
  lat: number;
  lng: number;
  platformName?: string;
  arrivalTimePlanned?: string;
  arrivalTimeEstimated?: string;
  departureTimePlanned?: string;
  departureTimeEstimated?: string;
  delayMinutes: number;
  isRealtime: boolean;
  occupancy?: string;
  wheelchairAccessible?: boolean;
}

export interface TripLegDTO {
  durationSeconds: number;
  isRealtimeControlled: boolean;
  isWalk: boolean;
  modeClass: number; // 1 Train, 2 Metro, 4 LightRail, 5 Bus, 7 Coach, 9 Ferry, 11 School, 99/100 Walk
  modeName: string;
  lineShortName: string; // e.g. T1, M1, F1, 333, L1
  lineFullName: string;
  lineDescription: string;
  lineColor: string;
  destinationName: string;
  realtimeTripId?: string;
  gtfsTripId?: string;
  gtfsMode?: GtfsModeKey;
  numberOfCars?: number;
  trainSetType?: string;
  occupancy?: string;
  origin: {
    id: string;
    name: string;
    shortName: string;
    platformName?: string;
    lat: number;
    lng: number;
    departureTimePlanned: string;
    departureTimeEstimated: string;
  };
  destination: {
    id: string;
    name: string;
    shortName: string;
    platformName?: string;
    lat: number;
    lng: number;
    arrivalTimePlanned: string;
    arrivalTimeEstimated: string;
  };
  delayMinutes: number;
  stopSequence: StopTimeItem[];
  coords: [number, number][]; // [lat, lng]
  infos: ServiceAlertItem[];
}

export interface TripDeparture {
  id: string;
  isRealtime: boolean;
  durationSeconds: number;
  departureTimePlanned: string;
  departureTimeEstimated: string;
  arrivalTimePlanned: string;
  arrivalTimeEstimated: string;
  delayMinutes: number;
  primaryLine: string;
  primaryColor: string;
  primaryModeClass: number;
  originLabel: string;
  platformLabel: string;
  destinationLabel: string;
  serviceDescription: string;
  interchanges: number;
  isAutomaticRouting: boolean;
  legs: TripLegDTO[];
  infos: ServiceAlertItem[];
}

export interface VehiclePositionDTO {
  found: boolean;
  updatedAt: string;
  feedTimestamp?: number;
  vehicle?: {
    id: string;
    label?: string;
    tripId: string;
    routeId?: string;
    lat: number;
    lng: number;
    bearing?: number;
    speed?: number; // m/s
    timestamp: number; // unix seconds
    currentStatus?: string;
    occupancyStatus?: string;
    stopId?: string;
    trainSetInfo?: string;
  };
}

export interface TripUpdateStopDTO {
  stopId: string;
  stopSequence?: number;
  arrivalTime?: number; // unix seconds
  arrivalDelay?: number; // seconds
  departureTime?: number; // unix seconds
  departureDelay?: number; // seconds
}

export interface TripUpdatesDTO {
  found: boolean;
  updatedAt: string;
  tripId?: string;
  stops: TripUpdateStopDTO[];
}

export interface SavedTrip {
  id: string;
  origin: StopItem;
  destination: StopItem;
  modeLabel: string;
  transportMode: TransportModeKey;
  lineHint?: string;
  accentColor: string;
  folderId: string | null;
  createdAt: number;
}

export interface TripFolder {
  id: string;
  name: string;
  collapsed: boolean;
}

export interface BusRouteCatalogItem {
  key: string;
  number: string;
  group: string;
  groupFile: string;
  description: string;
  directionId: string;
  stopCount: number;
  isSchool?: boolean;
}

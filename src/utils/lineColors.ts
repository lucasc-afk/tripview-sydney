import type { TransportModeKey } from '../types/transit';

export const SYDNEY_TRAIN_COLORS: Record<string, string> = {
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

export const METRO_COLOR = '#009B77';

export const LIGHT_RAIL_COLORS: Record<string, string> = {
  L1: '#BE1622',
  L2: '#DD1E25',
  L3: '#781140',
  L4: '#BB2043',
  NLR: '#BE1622',
};

export const FERRY_COLORS: Record<string, string> = {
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

export const BUS_COLOR = '#00B5EF';
export const FERRY_DEFAULT_COLOR = '#5AB031';
export const LIGHT_RAIL_DEFAULT_COLOR = '#BE1622';
export const COACH_COLOR = '#732A82';
export const INTERCITY_COLOR = '#F6891F';

export function getLineColor(lineShortName?: string, modeClass?: number): string {
  const code = (lineShortName || '').trim().toUpperCase();

  if (code) {
    if (SYDNEY_TRAIN_COLORS[code]) return SYDNEY_TRAIN_COLORS[code];
    if (code === 'M1' || code === 'M' || code.startsWith('SMNW') || code.includes('METRO')) {
      return METRO_COLOR;
    }
    if (LIGHT_RAIL_COLORS[code]) return LIGHT_RAIL_COLORS[code];
    if (FERRY_COLORS[code]) return FERRY_COLORS[code];
    // Handle prefix matches like "T1A", "T4...", "F1..."
    const twoChar = code.slice(0, 2);
    if (SYDNEY_TRAIN_COLORS[twoChar]) return SYDNEY_TRAIN_COLORS[twoChar];
    if (LIGHT_RAIL_COLORS[twoChar]) return LIGHT_RAIL_COLORS[twoChar];
    if (FERRY_COLORS[twoChar]) return FERRY_COLORS[twoChar];
    if (/^F\d+$/.test(code)) return FERRY_DEFAULT_COLOR;
    if (/^L\d+$/.test(code)) return LIGHT_RAIL_DEFAULT_COLOR;
    if (/^B\d+$/.test(code)) return '#F9B233';
  }

  switch (modeClass) {
    case 1:
      return '#F99D1C';
    case 2:
      return METRO_COLOR;
    case 4:
      return LIGHT_RAIL_DEFAULT_COLOR;
    case 5:
    case 11:
      return BUS_COLOR;
    case 7:
      return COACH_COLOR;
    case 9:
      return FERRY_DEFAULT_COLOR;
    default:
      return '#8E8E93';
  }
}

export function getDefaultModeColor(mode: TransportModeKey): string {
  switch (mode) {
    case 'train':
    case 'auto':
      return '#F99D1C';
    case 'metro':
      return METRO_COLOR;
    case 'bus':
    case 'school':
      return BUS_COLOR;
    case 'ferry':
      return FERRY_DEFAULT_COLOR;
    case 'lightrail':
      return LIGHT_RAIL_DEFAULT_COLOR;
    default:
      return '#F99D1C';
  }
}

export function getModeLabel(mode: TransportModeKey): string {
  switch (mode) {
    case 'auto':
      return 'Automatic Routing';
    case 'train':
      return 'Sydney Trains & Metro';
    case 'metro':
      return 'Sydney Metro';
    case 'bus':
      return 'Sydney & Regional Buses';
    case 'ferry':
      return 'Sydney Ferries';
    case 'lightrail':
      return 'Sydney & Newcastle Light Rail';
    case 'school':
      return 'Sydney & Regional School Buses';
    default:
      return 'Automatic Routing';
  }
}

export function needsDarkText(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.68;
}

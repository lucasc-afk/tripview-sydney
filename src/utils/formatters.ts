export function formatCountdown(isoTime: string, nowMs = Date.now()): {
  primary: string;
  unit: string;
  minutes: number;
  isPast: boolean;
} {
  const targetMs = Date.parse(isoTime);
  if (Number.isNaN(targetMs)) {
    return { primary: '--', unit: '', minutes: 0, isPast: false };
  }
  const diffSec = Math.round((targetMs - nowMs) / 1000);
  const diffMin = Math.floor(diffSec / 60);

  if (diffSec <= 45) {
    return { primary: 'Now', unit: '', minutes: 0, isPast: diffSec < -30 };
  }
  if (diffMin < 1) {
    return { primary: '1', unit: 'min', minutes: 1, isPast: false };
  }
  if (diffMin === 1) {
    return { primary: '1', unit: 'min', minutes: 1, isPast: false };
  }
  if (diffMin < 60) {
    return { primary: `${diffMin}`, unit: 'mins', minutes: diffMin, isPast: false };
  }
  const hours = Math.floor(diffMin / 60);
  const remMins = diffMin % 60;
  return {
    primary: `${hours}h${remMins > 0 ? ` ${remMins}m` : ''}`,
    unit: '',
    minutes: diffMin,
    isPast: false,
  };
}

export function formatTimeAmPm(isoTime?: string): string {
  if (!isoTime) return '--:--';
  const date = new Date(isoTime);
  if (Number.isNaN(date.getTime())) return '--:--';
  try {
    return new Intl.DateTimeFormat('en-AU', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      timeZone: 'Australia/Sydney',
    })
      .format(date)
      .toLowerCase()
      .replace(/\s+/g, ' ');
  } catch {
    return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).toLowerCase();
  }
}

export function formatTimeHMS(dateOrIso: Date | string | number): string {
  const date = dateOrIso instanceof Date ? dateOrIso : new Date(dateOrIso);
  if (Number.isNaN(date.getTime())) return '--:--:--';
  try {
    return new Intl.DateTimeFormat('en-AU', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
      timeZone: 'Australia/Sydney',
    }).format(date);
  } catch {
    return date.toTimeString().slice(0, 8);
  }
}

export function formatDuration(seconds: number): string {
  const mins = Math.max(1, Math.round(seconds / 60));
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function formatDistance(meters?: number): string {
  if (meters === undefined || Number.isNaN(meters)) return '';
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

export function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function cleanStopShortName(name: string): string {
  return name
    .replace(/,\s*Platform\s+\d+.*$/i, '')
    .replace(/,\s*Wharf\s+\d+.*$/i, '')
    .replace(/,\s*Stand\s+\w+.*$/i, '')
    .replace(/,\s*Sydney$/i, '')
    .replace(/\s+Light Rail Station/i, ' LR')
    .trim();
}

export function formatOccupancyLabel(occupancy?: string): string | undefined {
  if (!occupancy) return undefined;
  const norm = occupancy.toUpperCase();
  if (norm.includes('EMPTY')) return 'Empty';
  if (norm.includes('MANY_SEATS')) return 'Many seats available';
  if (norm.includes('FEW_SEATS')) return 'Few seats available';
  if (norm.includes('STANDING_ROOM_ONLY')) return 'Standing room only';
  if (norm.includes('CRUSHED')) return 'Very crowded';
  if (norm.includes('FULL')) return 'Full';
  if (norm.includes('NOT_ACCEPTING')) return 'Not accepting passengers';
  return undefined;
}

export function getPunctualityStatus(delayMinutes: number, isRealtime: boolean): {
  label: string;
  shortLabel: string;
  tone: 'ontime' | 'late' | 'early' | 'scheduled';
  dotColor: string;
  textColor: string;
} {
  if (!isRealtime) {
    return {
      label: 'Scheduled',
      shortLabel: 'Scheduled',
      tone: 'scheduled',
      dotColor: '#8E8E93',
      textColor: '#8E8E93',
    };
  }
  if (delayMinutes >= 1) {
    return {
      label: `Late ${delayMinutes} min`,
      shortLabel: `Late ${delayMinutes}m`,
      tone: 'late',
      dotColor: '#FF9F0A',
      textColor: '#FF9F0A',
    };
  }
  if (delayMinutes <= -1) {
    const abs = Math.abs(delayMinutes);
    return {
      label: `Early ${abs} min`,
      shortLabel: `Early ${abs}m`,
      tone: 'early',
      dotColor: '#30D158',
      textColor: '#30D158',
    };
  }
  return {
    label: 'Running on time',
    shortLabel: 'On Time',
    tone: 'ontime',
    dotColor: '#30D158',
    textColor: '#30D158',
  };
}

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { ChevronLeft, Info, RefreshCw } from 'lucide-react';
import type { TripDeparture, TripUpdateStopDTO, VehiclePositionDTO } from '../types/transit';
import { fetchTripUpdates, fetchVehiclePosition } from '../api/tfnswClient';
import {
  formatOccupancyLabel,
  formatTimeAmPm,
  formatTimeHMS,
  getPunctualityStatus,
} from '../utils/formatters';

interface LiveTripTrackerViewProps {
  departure: TripDeparture;
  onBack: () => void;
}

const DARK_BASE_TILE_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}';
const DARK_REF_TILE_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}';

export const LiveTripTrackerView: React.FC<LiveTripTrackerViewProps> = ({
  departure,
  onBack,
}) => {
  const transitLeg = useMemo(
    () => departure.legs.find((l) => !l.isWalk) || departure.legs[0],
    [departure.legs]
  );

  const [vehicleData, setVehicleData] = useState<VehiclePositionDTO | null>(null);
  const [tripUpdatesMap, setTripUpdatesMap] = useState<Record<string, TripUpdateStopDTO>>({});
  const [lastPolled, setLastPolled] = useState<string>(new Date().toISOString());
  const [polling, setPolling] = useState(false);

  const mapElRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const vehicleMarkerRef = useRef<L.Marker | null>(null);

  const modeNoun = useMemo(() => {
    switch (transitLeg?.modeClass) {
      case 1:
        return 'Train';
      case 2:
        return 'Metro';
      case 4:
        return 'Light rail';
      case 5:
      case 11:
        return 'Bus';
      case 9:
        return 'Ferry';
      default:
        return 'Vehicle';
    }
  }, [transitLeg?.modeClass]);

  const pollRealtime = useCallback(async () => {
    if (!transitLeg?.gtfsMode || !transitLeg?.realtimeTripId) return;
    setPolling(true);
    try {
      const [vp, tu] = await Promise.all([
        fetchVehiclePosition(
          transitLeg.gtfsMode,
          transitLeg.realtimeTripId,
          transitLeg.lineShortName
        ).catch(() => null),
        fetchTripUpdates(transitLeg.gtfsMode, transitLeg.realtimeTripId).catch(() => null),
      ]);
      if (vp) setVehicleData(vp);
      if (tu?.found && Array.isArray(tu.stops)) {
        const nextMap: Record<string, TripUpdateStopDTO> = {};
        for (const s of tu.stops) {
          if (s.stopId) nextMap[s.stopId] = s;
        }
        setTripUpdatesMap(nextMap);
      }
      setLastPolled(new Date().toISOString());
    } finally {
      setPolling(false);
    }
  }, [transitLeg?.gtfsMode, transitLeg?.realtimeTripId, transitLeg?.lineShortName]);

  useEffect(() => {
    pollRealtime();
    const id = setInterval(pollRealtime, 15000);
    return () => clearInterval(id);
  }, [pollRealtime]);

  // Build polyline points from leg.coords or fallback to stopSequence coords
  const routeLatLngs = useMemo<[number, number][]>(() => {
    if (!transitLeg) return [];
    if (transitLeg.coords && transitLeg.coords.length >= 2) {
      return transitLeg.coords.filter((c) => !Number.isNaN(c[0]) && !Number.isNaN(c[1]) && c[0] !== 0);
    }
    return transitLeg.stopSequence
      .filter((s) => s.lat !== 0 && s.lng !== 0)
      .map((s) => [s.lat, s.lng] as [number, number]);
  }, [transitLeg]);

  // Initialize Leaflet dark map
  useEffect(() => {
    if (!mapElRef.current || mapRef.current) return;

    const map = L.map(mapElRef.current, {
      center: routeLatLngs[0] || [-33.8688, 151.2093],
      zoom: 13,
      zoomControl: false,
      attributionControl: true,
    });

    L.tileLayer(DARK_BASE_TILE_URL, {
      maxZoom: 16,
      attribution: 'Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ',
    }).addTo(map);
    L.tileLayer(DARK_REF_TILE_URL, {
      maxZoom: 16,
    }).addTo(map);

    if (routeLatLngs.length >= 2) {
      L.polyline(routeLatLngs, {
        color: transitLeg?.lineColor || '#F99D1C',
        weight: 5,
        opacity: 0.92,
        lineJoin: 'round',
      }).addTo(map);
      map.fitBounds(L.latLngBounds(routeLatLngs), { padding: [38, 38] });
    }

    // Plot stop dots along route
    (transitLeg?.stopSequence || []).forEach((s, idx, arr) => {
      if (!s.lat || !s.lng) return;
      const isEndpoint = idx === 0 || idx === arr.length - 1;
      L.circleMarker([s.lat, s.lng], {
        radius: isEndpoint ? 6 : 3.5,
        color: transitLeg?.lineColor || '#F99D1C',
        weight: isEndpoint ? 2.5 : 1.5,
        fillColor: '#FFFFFF',
        fillOpacity: 1,
      })
        .bindTooltip(s.shortName, { direction: 'top', offset: [0, -6] })
        .addTo(map);
    });

    mapRef.current = map;
    setTimeout(() => map.invalidateSize(), 120);

    return () => {
      map.remove();
      mapRef.current = null;
      vehicleMarkerRef.current = null;
    };
  }, [routeLatLngs, transitLeg]);

  // Update live GPS vehicle marker & floating callout
  useEffect(() => {
    const map = mapRef.current;
    const v = vehicleData?.vehicle;
    if (!map || !vehicleData?.found || !v) return;

    const lineColor = transitLeg?.lineColor || '#F99D1C';
    const calloutText = `${transitLeg?.lineShortName || ''} • ${transitLeg?.destinationName || ''}`;
    const safeCallout = calloutText.replace(/</g, '&lt;').replace(/>/g, '&gt;');

    const icon = L.divIcon({
      className: '',
      html: `<div class="tv-vehicle-marker-wrap">
        <div class="tv-vehicle-callout">
          <span style="display:inline-block;width:8px;height:8px;border-radius:9999px;background:${lineColor};"></span>
          <span>${safeCallout}</span>
        </div>
        <div class="tv-vehicle-dot" style="background:${lineColor};"></div>
      </div>`,
      iconSize: [20, 20],
      iconAnchor: [10, 10],
    });

    if (vehicleMarkerRef.current) {
      vehicleMarkerRef.current.setLatLng([v.lat, v.lng]).setIcon(icon);
    } else {
      vehicleMarkerRef.current = L.marker([v.lat, v.lng], { icon, zIndexOffset: 600 }).addTo(map);
    }
  }, [vehicleData, transitLeg?.lineColor, transitLeg?.lineShortName, transitLeg?.destinationName]);

  const consistText = useMemo(() => {
    const parts: string[] = [];
    if (vehicleData?.vehicle?.trainSetInfo) {
      parts.push(vehicleData.vehicle.trainSetInfo);
    } else if (transitLeg?.trainSetType) {
      parts.push(transitLeg.trainSetType);
    } else if (transitLeg?.numberOfCars) {
      parts.push(`${transitLeg.numberOfCars}-car train`);
    }
    const occ = formatOccupancyLabel(
      vehicleData?.vehicle?.occupancyStatus || transitLeg?.occupancy
    );
    if (occ) parts.push(occ);
    if (parts.length === 0) return `${transitLeg?.lineFullName || modeNoun} real-time service`;
    return parts.join(' • ');
  }, [vehicleData, transitLeg, modeNoun]);

  const updatedTimestamp = vehicleData?.vehicle?.timestamp
    ? formatTimeHMS(vehicleData.vehicle.timestamp * 1000)
    : formatTimeHMS(lastPolled);

  return (
    <div className="flex flex-col flex-1 h-full bg-[#111113]">
      {/* Header */}
      <header className="ios-header-glass pt-safe flex items-center justify-between px-3.5 pb-2.5 shrink-0 z-30 gap-2">
        <button type="button" onClick={onBack} className="ios-glass-btn shrink-0" aria-label="Back to departures">
          <ChevronLeft className="w-6 h-6 -ml-0.5" />
        </button>

        <div className="flex-1 min-w-0 flex flex-col items-center">
          <div className="flex items-center gap-1.5">
            <span
              className="px-2 py-0.5 rounded-md text-[11px] font-bold text-white"
              style={{ backgroundColor: transitLeg?.lineColor || '#F99D1C' }}
            >
              {transitLeg?.lineShortName}
            </span>
            <span className="text-[14.5px] font-semibold text-white truncate max-w-[200px]">
              {transitLeg?.destinationName}
            </span>
          </div>
          <span className="text-[11px] text-white/50 truncate">
            {departure.originLabel} → {transitLeg?.destination.shortName}
          </span>
        </div>

        <button
          type="button"
          onClick={pollRealtime}
          className="ios-glass-btn shrink-0"
          aria-label="Refresh live vehicle location"
        >
          <RefreshCw className={`w-[17px] h-[17px] ${polling ? 'animate-spin' : ''}`} />
        </button>
      </header>

      {/* Upper Half: Interactive Dark Map */}
      <div className="relative h-[38%] min-h-[240px] w-full shrink-0 border-b border-white/10 isolate">
        <div ref={mapElRef} className="w-full h-full" />

        {!vehicleData?.found && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-[400] px-3 py-1.5 rounded-full bg-[#1C1C1E]/90 border border-white/15 text-[11.5px] text-white/80 whitespace-nowrap backdrop-blur-md">
            Live GPS begins once this service departs
          </div>
        )}
      </div>

      {/* Middle Info Bar (Blue 'i' icon + Consist info + updated timestamp) */}
      <div className="flex items-center gap-3 px-4 py-3 bg-[#1A1A1D] border-b border-white/10 shrink-0">
        <div className="w-7 h-7 rounded-full bg-[#0A84FF]/20 flex items-center justify-center shrink-0">
          <Info className="w-4 h-4 text-[#0A84FF]" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[13px] font-medium text-white/90 truncate">{consistText}</div>
          <div className="text-[12px] text-white/55 tabular-nums">
            {vehicleData?.found
              ? `${modeNoun} location updated at ${updatedTimestamp}`
              : `Timetable updated at ${updatedTimestamp}`}
          </div>
        </div>
      </div>

      {/* Lower Half: Stopping Pattern */}
      <div className="tv-scroll flex-1 pb-safe bg-[#121214]">
        {departure.legs.map((leg, legIdx) => {
          if (leg.isWalk) {
            return (
              <div
                key={`walk-${legIdx}`}
                className="px-4 py-2.5 bg-[#1B1B1F] border-b border-white/[0.08] text-[12.5px] text-white/65"
              >
                Transfer walk ({Math.max(1, Math.round(leg.durationSeconds / 60))} min) to{' '}
                <span className="text-white font-medium">{leg.destination.shortName}</span>
              </div>
            );
          }

          return (
            <div key={`leg-${legIdx}`}>
              {legIdx > 0 && (
                <div className="px-4 py-2 bg-[#1D1D22] border-y border-white/10 flex items-center gap-2 text-[12.5px] font-semibold">
                  <span
                    className="px-2 py-0.5 rounded text-[11px] text-white"
                    style={{ backgroundColor: leg.lineColor }}
                  >
                    {leg.lineShortName}
                  </span>
                  <span className="text-white/85">Change to {leg.destinationName}</span>
                </div>
              )}

              <div className="divide-y divide-white/[0.06]">
                {leg.stopSequence.map((stop, sIdx, arr) => {
                  const isFirst = sIdx === 0;
                  const isLast = sIdx === arr.length - 1;

                  // Overlay GTFS-RT trip update delay if matched
                  const rtUpdate = tripUpdatesMap[stop.id];
                  const effectiveDelay =
                    rtUpdate?.departureDelay !== undefined
                      ? Math.round(rtUpdate.departureDelay / 60)
                      : rtUpdate?.arrivalDelay !== undefined
                        ? Math.round(rtUpdate.arrivalDelay / 60)
                        : stop.delayMinutes;

                  const effectiveTime =
                    rtUpdate?.departureTime
                      ? new Date(rtUpdate.departureTime * 1000).toISOString()
                      : rtUpdate?.arrivalTime
                        ? new Date(rtUpdate.arrivalTime * 1000).toISOString()
                        : stop.departureTimeEstimated ||
                          stop.arrivalTimeEstimated ||
                          stop.departureTimePlanned ||
                          stop.arrivalTimePlanned;

                  const status = getPunctualityStatus(
                    effectiveDelay,
                    Boolean(rtUpdate || stop.isRealtime || leg.isRealtimeControlled)
                  );

                  return (
                    <div
                      key={`${stop.id}-${sIdx}`}
                      className="flex items-stretch px-4 min-h-[56px] relative"
                    >
                      {/* Vertical Route Timeline */}
                      <div className="w-6 flex flex-col items-center shrink-0 mr-3">
                        <div
                          className="w-[3px] flex-1"
                          style={{
                            backgroundColor: isFirst ? 'transparent' : leg.lineColor,
                          }}
                        />
                        <div
                          className={`rounded-full border-2 shrink-0 ${
                            isFirst || isLast ? 'w-3.5 h-3.5' : 'w-2.5 h-2.5'
                          }`}
                          style={{
                            borderColor: leg.lineColor,
                            backgroundColor: isFirst || isLast ? '#FFFFFF' : '#121214',
                          }}
                        />
                        <div
                          className="w-[3px] flex-1"
                          style={{
                            backgroundColor: isLast ? 'transparent' : leg.lineColor,
                          }}
                        />
                      </div>

                      {/* Stop Details */}
                      <div className="flex-1 py-2.5 flex items-center justify-between gap-2 min-w-0">
                        <div className="min-w-0">
                          <div
                            className={`text-[15px] truncate ${
                              isFirst || isLast
                                ? 'font-bold text-white'
                                : 'font-medium text-white/90'
                            }`}
                          >
                            {stop.shortName}
                          </div>
                          {stop.platformName && (
                            <div className="text-[12px] text-white/45 truncate">
                              {stop.platformName}
                            </div>
                          )}
                        </div>

                        <div className="text-right shrink-0">
                          <div className="text-[14.5px] font-semibold text-white tabular-nums">
                            {formatTimeAmPm(effectiveTime)}
                          </div>
                          <div
                            className="text-[11.5px] font-medium"
                            style={{ color: status.textColor }}
                          >
                            {status.shortLabel}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

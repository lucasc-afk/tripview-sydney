import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { ChevronLeft, Loader2, LocateFixed, Search, X } from 'lucide-react';
import type { StopItem, TransportModeKey } from '../types/transit';
import { findNearbyStops, searchStops } from '../api/tfnswClient';
import { SYDNEY_SUBURBS } from '../data/busRoutes';
import { formatDistance, haversineMeters } from '../utils/formatters';
import { SchematicRailMap } from './SchematicRailMap';

interface StopPickerViewProps {
  mode: TransportModeKey;
  method: 'station' | 'route' | 'suburb' | 'stop' | 'wharf';
  label: string; // e.g., "Station", "Wharf", "Light Rail Stop", "Bus Stop", "Suburb"
  catalog: StopItem[];
  step: 'origin' | 'destination';
  selectedOrigin?: StopItem | null;
  initialQuery?: string;
  initialView?: 'name' | 'distance' | 'map';
  headerTitleOverride?: string;
  onBack: () => void;
  onPickStop: (stop: StopItem) => void;
}

const SYDNEY_CBD_FALLBACK = { lat: -33.8688, lng: 151.2093 };

const DARK_BASE_TILE_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}';
const DARK_REF_TILE_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}';

export const StopPickerView: React.FC<StopPickerViewProps> = ({
  mode,
  method,
  label,
  catalog,
  step,
  selectedOrigin,
  initialQuery = '',
  initialView = 'name',
  headerTitleOverride,
  onBack,
  onPickStop,
}) => {
  const [viewMode, setViewMode] = useState<'name' | 'distance' | 'map'>(initialView);
  const [mapStyle, setMapStyle] = useState<'geo' | 'schematic'>(
    mode === 'train' ? 'geo' : 'geo'
  );
  const [searchOpen, setSearchOpen] = useState(Boolean(initialQuery));
  const [query, setQuery] = useState(initialQuery);
  const [remoteStops, setRemoteStops] = useState<StopItem[]>([]);
  const [remoteLoading, setRemoteLoading] = useState(false);

  // GPS & nearby state
  const [userPos, setUserPos] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'locating' | 'ready' | 'fallback'>('idle');
  const [nearbyStops, setNearbyStops] = useState<StopItem[]>([]);
  const [selectedPin, setSelectedPin] = useState<StopItem | null>(null);

  const listRef = useRef<HTMLDivElement>(null);
  const mapElRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);

  const headerTitle =
    headerTitleOverride || `${step === 'origin' ? 'From' : 'To'} ${label}`;

  // Debounced live TfNSW stop_finder search
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setRemoteStops([]);
      setRemoteLoading(false);
      return;
    }
    let cancelled = false;
    setRemoteLoading(true);
    const timer = setTimeout(async () => {
      try {
        const stops = await searchStops(trimmed, mode === 'school' ? 'bus' : mode);
        if (!cancelled) setRemoteStops(stops);
      } catch {
        if (!cancelled) setRemoteStops([]);
      } finally {
        if (!cancelled) setRemoteLoading(false);
      }
    }, 280);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, mode]);

  // If browsing by Suburb with no query, show Sydney suburbs; tapping sets query to search stops
  const isSuburbBrowse = method === 'suburb' && query.trim().length < 2;

  const requestLocation = () => {
    setGpsStatus('locating');
    if (!navigator.geolocation) {
      setUserPos(SYDNEY_CBD_FALLBACK);
      setGpsStatus('fallback');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserPos({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGpsStatus('ready');
      },
      () => {
        setUserPos(SYDNEY_CBD_FALLBACK);
        setGpsStatus('fallback');
      },
      { enableHighAccuracy: true, timeout: 6000, maximumAge: 60000 }
    );
  };

  useEffect(() => {
    if ((viewMode === 'distance' || viewMode === 'map') && !userPos) {
      requestLocation();
    }
  }, [viewMode, userPos]);

  // Fetch nearby stops via TfNSW /v1/tp/coord when userPos becomes ready
  useEffect(() => {
    if (!userPos || viewMode !== 'distance') return;
    let cancelled = false;
    findNearbyStops(userPos.lat, userPos.lng, mode === 'school' ? 'bus' : mode, 3000)
      .then((stops) => {
        if (!cancelled) setNearbyStops(stops);
      })
      .catch(() => {
        if (!cancelled) setNearbyStops([]);
      });
    return () => {
      cancelled = true;
    };
  }, [userPos, viewMode, mode]);

  // Merge catalog + live search results cleanly
  const displayedStops = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    const localFiltered = trimmed
      ? catalog.filter(
          (s) =>
            s.shortName.toLowerCase().includes(trimmed) ||
            s.name.toLowerCase().includes(trimmed) ||
            (s.suburb || '').toLowerCase().includes(trimmed)
        )
      : catalog;

    const seen = new Set<string>();
    const combined: StopItem[] = [];
    for (const s of [...localFiltered, ...remoteStops]) {
      const k = s.id;
      if (seen.has(k)) continue;
      seen.add(k);
      combined.push(s);
    }
    return combined;
  }, [catalog, remoteStops, query]);

  // Group alphabetically for By Name view
  const grouped = useMemo(() => {
    const sorted = [...displayedStops].sort((a, b) => a.shortName.localeCompare(b.shortName));
    const map = new Map<string, StopItem[]>();
    for (const s of sorted) {
      const ch = (s.shortName[0] || '#').toUpperCase();
      const key = /[A-Z]/.test(ch) ? ch : '#';
      const arr = map.get(key) || [];
      arr.push(s);
      map.set(key, arr);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [displayedStops]);

  const alphaKeys = useMemo(() => grouped.map(([k]) => k), [grouped]);

  // Distance-sorted list
  const distanceSorted = useMemo(() => {
    const ref = userPos || SYDNEY_CBD_FALLBACK;
    const seen = new Set<string>();
    const merged: StopItem[] = [];
    for (const s of [...catalog, ...nearbyStops]) {
      if (seen.has(s.id)) continue;
      seen.add(s.id);
      merged.push({
        ...s,
        distanceMeters:
          s.distanceMeters !== undefined && nearbyStops.some((n) => n.id === s.id)
            ? s.distanceMeters
            : haversineMeters(ref.lat, ref.lng, s.lat, s.lng),
      });
    }
    return merged.sort((a, b) => (a.distanceMeters ?? 0) - (b.distanceMeters ?? 0));
  }, [catalog, nearbyStops, userPos]);

  // Initialize Leaflet Dark Matter Map for "By Map"
  useEffect(() => {
    if (viewMode !== 'map' || mapStyle !== 'geo' || !mapElRef.current) return;
    if (mapInstanceRef.current) return;

    const map = L.map(mapElRef.current, {
      center: [-33.8568, 151.2153],
      zoom: 11,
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

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    setTimeout(() => map.invalidateSize(), 120);

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markersLayerRef.current = null;
      userMarkerRef.current = null;
    };
  }, [viewMode, mapStyle]);

  // Render red pushpins matching TripView screenshot 1
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    const stopsToPin = displayedStops.slice(0, 100);

    const pinIcon = L.divIcon({
      className: '',
      html: `<div class="tv-pushpin"><div class="tv-pushpin-head"></div><div class="tv-pushpin-stem"></div><div class="tv-pushpin-shadow"></div></div>`,
      iconSize: [22, 36],
      iconAnchor: [11, 35],
    });

    stopsToPin.forEach((s) => {
      if (!s.lat || !s.lng) return;
      const marker = L.marker([s.lat, s.lng], { icon: pinIcon });
      marker.on('click', () => {
        setSelectedPin(s);
        map.panTo([s.lat, s.lng], { animate: true });
      });
      marker.addTo(layer);
    });
  }, [displayedStops, viewMode, mapStyle]);

  // Render pulsing blue user dot matching screenshot 1
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !userPos) return;

    const userIcon = L.divIcon({
      className: '',
      html: `<div class="tv-user-dot-wrap"><div class="tv-user-dot-halo"></div><div class="tv-user-dot-core"></div></div>`,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
    });

    if (userMarkerRef.current) {
      userMarkerRef.current.setLatLng([userPos.lat, userPos.lng]);
    } else {
      userMarkerRef.current = L.marker([userPos.lat, userPos.lng], {
        icon: userIcon,
        zIndexOffset: 500,
      }).addTo(map);
    }
  }, [userPos, viewMode, mapStyle]);

  const handleRecenter = () => {
    requestLocation();
    if (mapInstanceRef.current && userPos) {
      mapInstanceRef.current.flyTo([userPos.lat, userPos.lng], 13, { duration: 0.6 });
    }
  };

  const scrollToLetter = (letter: string) => {
    const target = listRef.current?.querySelector(`[data-section="${letter}"]`);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="absolute inset-0 z-40 flex flex-col bg-[#121214]">
      {/* Top header */}
      <header
        className={`pt-safe flex items-center justify-between px-4 pb-2.5 shrink-0 z-[600] ${
          viewMode === 'map' && mapStyle === 'geo'
            ? 'absolute top-0 left-0 right-0 bg-gradient-to-b from-[#0E1E22]/92 via-[#0E1E22]/58 to-transparent'
            : 'ios-header-glass'
        }`}
      >
        <button type="button" onClick={onBack} className="ios-glass-btn" aria-label="Back">
          <ChevronLeft className="w-6 h-6 -ml-0.5" />
        </button>

        <div className="text-center min-w-0 px-2">
          <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-white truncate">
            {headerTitle}
          </h2>
          {step === 'destination' && selectedOrigin && (
            <p className="text-[11.5px] text-white/65 truncate">
              From {selectedOrigin.shortName}
            </p>
          )}
        </div>

        {viewMode === 'map' && mapStyle === 'geo' ? (
          <button
            type="button"
            onClick={handleRecenter}
            className="ios-glass-btn"
            aria-label="Center on my location"
            title="Center on my location"
          >
            <LocateFixed className="w-[18px] h-[18px]" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            className="ios-glass-btn"
            aria-label="Search stops"
          >
            {searchOpen ? <X className="w-5 h-5" /> : <Search className="w-[19px] h-[19px]" />}
          </button>
        )}
      </header>

      {/* Expandable Live Search Bar */}
      {searchOpen && viewMode !== 'map' && (
        <div className="px-3.5 py-2 bg-[#18181B] border-b border-white/10 shrink-0 z-20">
          <div className="flex items-center gap-2 rounded-xl bg-[#2C2C2E] px-3 py-2">
            <Search className="w-4 h-4 text-white/45 shrink-0" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search any NSW ${label.toLowerCase()}...`}
              className="flex-1 bg-transparent text-[15px] text-white placeholder:text-white/40 focus:outline-none"
            />
            {remoteLoading && <Loader2 className="w-4 h-4 text-[#0A84FF] animate-spin shrink-0" />}
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="text-white/45 hover:text-white cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <div className="mt-1.5 px-1 text-[11px] text-white/45">
            Live search powered by Transport for NSW Stop Finder
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 relative overflow-hidden isolate">
        {/* BY NAME */}
        {viewMode === 'name' && (
          <div className="h-full relative">
            <div ref={listRef} className="tv-scroll h-full pb-28">
              {isSuburbBrowse ? (
                <>
                  <div className="sticky top-0 z-10 px-4 py-1.5 bg-[#1C1C1F] text-[12px] font-semibold text-white/55 border-b border-white/[0.06]">
                    Sydney &amp; Regional Suburbs
                  </div>
                  <div className="divide-y divide-white/[0.08]">
                    {SYDNEY_SUBURBS.map((sub) => (
                      <button
                        key={sub}
                        type="button"
                        onClick={() => {
                          setQuery(sub);
                          setSearchOpen(true);
                        }}
                        className="w-full px-4 py-3 text-left text-[15.5px] text-white active:bg-[#2C2C2E] flex items-center justify-between cursor-pointer"
                      >
                        <span>{sub}</span>
                        <Search className="w-4 h-4 text-white/30" />
                      </button>
                    ))}
                  </div>
                </>
              ) : grouped.length === 0 ? (
                <div className="px-6 py-16 text-center space-y-2">
                  {remoteLoading ? (
                    <div className="flex items-center justify-center gap-2 text-white/60 text-[15px]">
                      <Loader2 className="w-5 h-5 animate-spin text-[#0A84FF]" />
                      Searching Transport for NSW...
                    </div>
                  ) : (
                    <>
                      <p className="text-[16px] font-medium text-white/80">
                        {query ? `No stops matching "${query}"` : `Search for any ${label.toLowerCase()}`}
                      </p>
                      <p className="text-[13.5px] text-white/45">
                        Tap the search icon at the top right to search all NSW stops live.
                      </p>
                    </>
                  )}
                </div>
              ) : (
                grouped.map(([letter, items]) => (
                  <div key={letter} data-section={letter}>
                    <div className="sticky top-0 z-10 px-4 py-1 bg-[#1D1D20]/95 backdrop-blur-md text-[12.5px] font-semibold text-white/60 border-b border-white/[0.06]">
                      {letter}
                    </div>
                    <div className="divide-y divide-white/[0.08]">
                      {items.map((stop) => (
                        <button
                          key={stop.id}
                          type="button"
                          onClick={() => onPickStop(stop)}
                          className="w-full px-4 py-3 pr-9 text-left active:bg-[#2C2C2E] transition-colors flex items-center justify-between gap-3 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="text-[15.5px] font-medium text-white truncate">
                              {stop.shortName}
                            </div>
                            <div className="text-[12px] text-white/45 truncate">
                              {stop.suburb || stop.name}
                            </div>
                          </div>
                          {stop.lines && stop.lines.length > 0 && (
                            <div className="flex items-center gap-1 shrink-0">
                              {stop.lines.slice(0, 3).map((ln) => (
                                <span
                                  key={ln}
                                  className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-white/10 text-white/85"
                                >
                                  {ln}
                                </span>
                              ))}
                            </div>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Right-side blue quick alpha index */}
            {!isSuburbBrowse && alphaKeys.length > 3 && (
              <div className="absolute right-1 top-1/2 -translate-y-1/2 z-20 flex flex-col items-center py-1 select-none">
                {alphaKeys.map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => scrollToLetter(k)}
                    className="px-1 py-[1px] text-[10.5px] font-semibold text-[#0A84FF] active:scale-125 cursor-pointer"
                  >
                    {k}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* BY DISTANCE */}
        {viewMode === 'distance' && (
          <div className="tv-scroll h-full pb-28">
            <div className="px-4 py-2.5 bg-[#1C1C1F] border-b border-white/[0.06] flex items-center justify-between">
              <div className="text-[12.5px] text-white/60">
                {gpsStatus === 'locating' && 'Locating your GPS position...'}
                {gpsStatus === 'ready' && 'Sorted by live GPS distance'}
                {gpsStatus === 'fallback' && 'GPS unavailable • Sorted from Sydney CBD'}
                {gpsStatus === 'idle' && 'Preparing nearby stops...'}
              </div>
              <button
                type="button"
                onClick={requestLocation}
                className="text-[12px] font-medium text-[#0A84FF] flex items-center gap-1 cursor-pointer"
              >
                <LocateFixed className="w-3.5 h-3.5" />
                Refresh GPS
              </button>
            </div>
            <div className="divide-y divide-white/[0.08]">
              {distanceSorted.map((stop) => (
                <button
                  key={stop.id}
                  type="button"
                  onClick={() => onPickStop(stop)}
                  className="w-full px-4 py-3 text-left active:bg-[#2C2C2E] flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-[15.5px] font-medium text-white truncate">
                      {stop.shortName}
                    </div>
                    <div className="text-[12px] text-white/45 truncate">
                      {stop.suburb || stop.name}
                    </div>
                  </div>
                  <span className="text-[13px] font-medium text-[#0A84FF] tabular-nums shrink-0">
                    {formatDistance(stop.distanceMeters)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* BY MAP */}
        {viewMode === 'map' && (
          <div className="w-full h-full relative">
            {/* Optional toggle for Sydney Trains & Metro: Geo Dark Map vs Schematic Network Map (Screenshot 2) */}
            {mode === 'train' && (
              <div className="absolute top-[74px] left-1/2 -translate-x-1/2 z-[400] ios-floating-capsule !py-[3px] !px-[3px]">
                <button
                  type="button"
                  onClick={() => setMapStyle('geo')}
                  data-active={mapStyle === 'geo'}
                  className="ios-capsule-tab-neutral !px-3.5 !py-1 !text-[12px] rounded-full text-white/80 cursor-pointer"
                >
                  Dark Map
                </button>
                <button
                  type="button"
                  onClick={() => setMapStyle('schematic')}
                  data-active={mapStyle === 'schematic'}
                  className="ios-capsule-tab-neutral !px-3.5 !py-1 !text-[12px] rounded-full text-white/80 cursor-pointer"
                >
                  Network Map
                </button>
              </div>
            )}

            {mapStyle === 'geo' ? (
              <div ref={mapElRef} className="w-full h-full" />
            ) : (
              <div className="w-full h-full pt-[112px]">
                <SchematicRailMap
                  stations={catalog}
                  selectedOriginId={selectedOrigin?.id}
                  onPickStation={onPickStop}
                />
              </div>
            )}

            {/* Selected Red Pin Callout Sheet */}
            {selectedPin && mapStyle === 'geo' && (
              <div className="absolute bottom-[82px] left-3.5 right-3.5 z-[450] rounded-2xl bg-[#1C1C1E]/95 backdrop-blur-xl border border-white/15 p-3.5 shadow-2xl flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[15.5px] font-semibold text-white truncate">
                    {selectedPin.shortName}
                  </div>
                  <div className="text-[12px] text-white/55 truncate">
                    {selectedPin.suburb || selectedPin.name}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setSelectedPin(null)}
                    className="p-2 rounded-full bg-[#2C2C2E] text-white/70 cursor-pointer"
                    aria-label="Dismiss"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onPickStop(selectedPin)}
                    className="rounded-full bg-[#0A84FF] px-4 py-2 text-[13.5px] font-semibold text-white active:opacity-85 cursor-pointer"
                  >
                    {step === 'origin' ? 'Select From' : 'Select To'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Bottom Floating Frosted Glass Segmented Capsule (By Name / By Distance / By Map) */}
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-[500] pb-safe pointer-events-auto">
          <div className="ios-floating-capsule">
            <button
              type="button"
              data-active={viewMode === 'name'}
              onClick={() => {
                setViewMode('name');
                setSelectedPin(null);
              }}
              className={viewMode === 'map' && mapStyle === 'schematic' ? 'ios-capsule-tab ios-capsule-tab-neutral' : 'ios-capsule-tab'}
            >
              By Name
            </button>
            <button
              type="button"
              data-active={viewMode === 'distance'}
              onClick={() => {
                setViewMode('distance');
                setSelectedPin(null);
              }}
              className={viewMode === 'map' && mapStyle === 'schematic' ? 'ios-capsule-tab ios-capsule-tab-neutral' : 'ios-capsule-tab'}
            >
              By Distance
            </button>
            <button
              type="button"
              data-active={viewMode === 'map'}
              onClick={() => setViewMode('map')}
              className={viewMode === 'map' && mapStyle === 'schematic' ? 'ios-capsule-tab ios-capsule-tab-neutral' : 'ios-capsule-tab'}
            >
              By Map
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

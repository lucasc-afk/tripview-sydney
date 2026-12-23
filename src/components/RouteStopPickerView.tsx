import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, Loader2, Search, X } from 'lucide-react';
import type { BusRouteCatalogItem, StopItem } from '../types/transit';

type RawStopTuple = [string, string, number, number]; // [stop_id, stop_name, lat, lng]

const groupStopsCache = new Map<string, Record<string, RawStopTuple[]>>();

interface RouteStopPickerViewProps {
  route: BusRouteCatalogItem;
  onBack: () => void;
  onComplete: (origin: StopItem, destination: StopItem) => void;
}

function tupleToStopItem(tuple: RawStopTuple, isSchool?: boolean): StopItem {
  const [id, name, lat, lng] = tuple;
  const shortName = name.split(',')[0].trim() || name;
  const suburb = name.includes(',') ? name.split(',').slice(1).join(',').trim() : undefined;
  return {
    id,
    name,
    shortName,
    suburb,
    lat,
    lng,
    modes: isSchool ? [11, 5] : [5],
    type: 'stop',
  };
}

export const RouteStopPickerView: React.FC<RouteStopPickerViewProps> = ({
  route,
  onBack,
  onComplete,
}) => {
  const [stops, setStops] = useState<StopItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fromIndex, setFromIndex] = useState<number | null>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setFromIndex(null);
    setQuery('');

    async function load() {
      try {
        let groupMap = groupStopsCache.get(route.groupFile);
        if (!groupMap) {
          const resp = await fetch(`/data/route-stops/${route.groupFile}.json`);
          if (!resp.ok) throw new Error(`Failed to load route stops (HTTP ${resp.status})`);
          groupMap = (await resp.json()) as Record<string, RawStopTuple[]>;
          groupStopsCache.set(route.groupFile, groupMap);
        }
        if (cancelled) return;
        const tuples = groupMap[route.key] || [];
        setStops(tuples.map((t) => tupleToStopItem(t, route.isSchool)));
        setLoading(false);
      } catch (e: any) {
        if (!cancelled) {
          setError(e?.message || 'Unable to load stops for this route.');
          setLoading(false);
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [route.groupFile, route.key, route.isSchool]);

  const step: 'origin' | 'destination' = fromIndex === null ? 'origin' : 'destination';
  const selectedOrigin = fromIndex !== null ? stops[fromIndex] : null;

  // In Step 2 (From Stop): show all stops except the very last stop (or all stops if <= 1)
  // In Step 3 (To Stop): show ONLY subsequent stops after fromIndex in exact travel order
  const candidateStops = useMemo(() => {
    const sliced =
      step === 'origin'
        ? stops.slice(0, Math.max(1, stops.length - 1)).map((s, idx) => ({ stop: s, seqIdx: idx }))
        : stops.slice((fromIndex ?? 0) + 1).map((s, offset) => ({
            stop: s,
            seqIdx: (fromIndex ?? 0) + 1 + offset,
          }));

    const q = query.trim().toLowerCase();
    if (!q) return sliced;
    return sliced.filter(
      ({ stop }) =>
        stop.shortName.toLowerCase().includes(q) ||
        stop.name.toLowerCase().includes(q)
    );
  }, [stops, step, fromIndex, query]);

  const handleBack = () => {
    if (step === 'destination') {
      setFromIndex(null);
      setQuery('');
    } else {
      onBack();
    }
  };

  const handlePick = (seqIdx: number, stop: StopItem) => {
    if (step === 'origin') {
      setFromIndex(seqIdx);
      setQuery('');
    } else if (selectedOrigin) {
      onComplete(selectedOrigin, stop);
    }
  };

  return (
    <div className="absolute inset-0 z-40 flex flex-col bg-[#121214]">
      {/* Header */}
      <header className="ios-header-glass pt-safe flex items-center justify-between px-4 pb-2.5 shrink-0 z-20 gap-2">
        <button type="button" onClick={handleBack} className="ios-glass-btn shrink-0" aria-label="Back">
          <ChevronLeft className="w-6 h-6 -ml-0.5" />
        </button>

        <div className="flex-1 min-w-0 text-center">
          <h2 className="text-[16.5px] font-semibold text-white truncate">
            {step === 'origin' ? `From Stop • ${route.number}` : `To Stop • ${route.number}`}
          </h2>
          <p className="text-[11.5px] text-white/55 truncate">
            {step === 'origin'
              ? route.description
              : `From: ${selectedOrigin?.shortName || ''}`}
          </p>
        </div>

        <div className="w-10 shrink-0 text-right text-[11px] text-white/45 tabular-nums">
          {!loading && stops.length > 0 ? `${candidateStops.length}` : ''}
        </div>
      </header>

      {/* Always-visible compact keyword filter bar */}
      <div className="px-3.5 py-2 bg-[#18181B] border-b border-white/10 shrink-0 z-20">
        <div className="flex items-center gap-2 rounded-xl bg-[#2C2C2E] px-3 py-2">
          <Search className="w-4 h-4 text-white/45 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              step === 'origin'
                ? `Filter ${stops.length} stops along route ${route.number}...`
                : 'Filter destination stops...'
            }
            className="flex-1 bg-transparent text-[14.5px] text-white placeholder:text-white/40 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-white/45 cursor-pointer"
              aria-label="Clear filter"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Ordered Stop Sequence List */}
      <div className="tv-scroll flex-1 pb-safe">
        {loading ? (
          <div className="h-64 flex flex-col items-center justify-center gap-2.5 text-white/60">
            <Loader2 className="w-6 h-6 animate-spin text-[#0A84FF]" />
            <span className="text-[14px]">Loading route {route.number} stops...</span>
          </div>
        ) : error ? (
          <div className="p-6 text-center text-[14px] text-[#FF453A]">{error}</div>
        ) : candidateStops.length === 0 ? (
          <div className="p-10 text-center text-[14px] text-white/50">
            No stops matching &ldquo;{query}&rdquo;.
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {candidateStops.map(({ stop, seqIdx }, i) => {
              const isFirst = i === 0;
              const isLast = i === candidateStops.length - 1;
              return (
                <button
                  key={`${stop.id}-${seqIdx}`}
                  type="button"
                  onClick={() => handlePick(seqIdx, stop)}
                  className="w-full flex items-stretch px-4 text-left active:bg-[#2C2C2E] transition-colors cursor-pointer"
                >
                  {/* Bus blue vertical route line */}
                  <div className="w-6 flex flex-col items-center shrink-0 mr-3">
                    <div
                      className="w-[3px] flex-1"
                      style={{ backgroundColor: isFirst ? 'transparent' : '#00B5EF' }}
                    />
                    <div
                      className={`rounded-full border-2 shrink-0 ${
                        isFirst || isLast ? 'w-3.5 h-3.5 bg-white' : 'w-2.5 h-2.5 bg-[#121214]'
                      }`}
                      style={{ borderColor: '#00B5EF' }}
                    />
                    <div
                      className="w-[3px] flex-1"
                      style={{ backgroundColor: isLast ? 'transparent' : '#00B5EF' }}
                    />
                  </div>

                  <div className="flex-1 py-3 min-w-0 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[15px] font-medium text-white leading-snug truncate">
                        {stop.shortName}
                      </div>
                      <div className="text-[12px] text-white/45 truncate">
                        {stop.suburb || stop.name}
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold text-white/35 tabular-nums shrink-0">
                      #{seqIdx + 1}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

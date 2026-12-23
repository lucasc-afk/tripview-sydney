import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, Loader2, Search, X } from 'lucide-react';
import type { BusRouteCatalogItem } from '../types/transit';

interface RoutePickerViewProps {
  category: 'bus' | 'school';
  title?: string;
  onBack: () => void;
  onSelectRoute: (route: BusRouteCatalogItem) => void;
}

const routeCatalogCache: Partial<Record<'bus' | 'school', BusRouteCatalogItem[]>> = {};

// 1:1 TripView "Select Route" backed by 100% real TfNSW GTFS Static Schedule JSON
export const RoutePickerView: React.FC<RoutePickerViewProps> = ({
  category,
  title = 'Select Route',
  onBack,
  onSelectRoute,
}) => {
  const [routes, setRoutes] = useState<BusRouteCatalogItem[]>(() => routeCatalogCache[category] || []);
  const [loading, setLoading] = useState(!routeCatalogCache[category]);
  const [error, setError] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (routeCatalogCache[category]) {
      setRoutes(routeCatalogCache[category]!);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    const url = category === 'school' ? '/data/school-routes.json' : '/data/bus-routes.json';
    fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error(`Failed to load ${url} (HTTP ${r.status})`);
        return r.json();
      })
      .then((data: BusRouteCatalogItem[]) => {
        if (cancelled) return;
        routeCatalogCache[category] = data;
        setRoutes(data);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err?.message || 'Unable to load official TfNSW bus routes.');
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [category]);

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? routes.filter(
          (r) =>
            r.number.toLowerCase().includes(q) ||
            r.description.toLowerCase().includes(q)
        )
      : routes;

    // Limit unsearched initial DOM to avoid sluggish scroll on 4,700 school routes while keeping all groups accessible
    const map = new Map<string, BusRouteCatalogItem[]>();
    for (const r of filtered) {
      const list = map.get(r.group) || [];
      list.push(r);
      map.set(r.group, list);
    }

    return Array.from(map.entries()).map(([group, items]) => ({ group, items }));
  }, [routes, query]);

  const indexGroups = useMemo(() => {
    // Keep at most 18 index labels so it fits cleanly on iPhone 13 mini
    const all = grouped.map((g) => g.group);
    if (all.length <= 18) return all;
    const step = Math.ceil(all.length / 18);
    return all.filter((_, idx) => idx % step === 0 || idx === all.length - 1);
  }, [grouped]);

  const scrollToGroup = (group: string) => {
    const el = listRef.current?.querySelector(`[data-group="${group}"]`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="absolute inset-0 z-40 flex flex-col bg-[#121214]">
      {/* Header matching TripView screenshot 3 */}
      <header className="ios-header-glass pt-safe flex items-center justify-between px-4 pb-3 shrink-0 z-20">
        <button type="button" onClick={onBack} className="ios-glass-btn" aria-label="Back">
          <ChevronLeft className="w-6 h-6 -ml-0.5" />
        </button>
        <div className="text-center min-w-0 px-2">
          <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-white truncate">{title}</h2>
          {!loading && routes.length > 0 && (
            <div className="text-[11px] text-white/45 tabular-nums">
              {routes.length.toLocaleString()} TfNSW routes
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => setSearchOpen((v) => !v)}
          className="ios-glass-btn"
          aria-label="Search routes"
        >
          {searchOpen ? <X className="w-5 h-5" /> : <Search className="w-[19px] h-[19px]" />}
        </button>
      </header>

      {/* Search bar */}
      {searchOpen && (
        <div className="px-3.5 py-2 bg-[#18181B] border-b border-white/10 shrink-0 z-20">
          <div className="flex items-center gap-2 rounded-xl bg-[#2C2C2E] px-3 py-2">
            <Search className="w-4 h-4 text-white/45 shrink-0" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                category === 'school'
                  ? 'Search school route number or school name...'
                  : 'Search route number (e.g. 115, 333, B1) or suburb...'
              }
              className="flex-1 bg-transparent text-[15px] text-white placeholder:text-white/40 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="text-white/45 cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}

      <div className="flex-1 relative overflow-hidden">
        {loading ? (
          <div className="h-full flex flex-col items-center justify-center gap-2.5 text-white/60">
            <Loader2 className="w-6 h-6 animate-spin text-[#0A84FF]" />
            <span className="text-[14px]">Loading official TfNSW routes...</span>
          </div>
        ) : error ? (
          <div className="p-6 text-center text-[14px] text-[#FF453A]">{error}</div>
        ) : grouped.length === 0 ? (
          <div className="p-10 text-center space-y-1.5">
            <div className="text-[15.5px] font-medium text-white/85">
              No routes matching &ldquo;{query}&rdquo;
            </div>
            <div className="text-[13px] text-white/45">
              Try a different route number or suburb name.
            </div>
          </div>
        ) : (
          <>
            <div ref={listRef} className="tv-scroll h-full pb-safe">
              {grouped.map(({ group, items }) => (
                <div key={group} data-group={group}>
                  <div className="sticky top-0 z-10 px-4 py-1 bg-[#1D1D20] text-[13px] font-semibold text-white/60 border-b border-white/[0.06]">
                    {group}
                  </div>
                  <div className="divide-y divide-white/[0.08]">
                    {items.map((route) => (
                      <button
                        key={route.key}
                        type="button"
                        onClick={() => onSelectRoute(route)}
                        className="w-full flex items-center gap-3.5 px-4 py-3 pr-11 text-left active:bg-[#2C2C2E] transition-colors cursor-pointer"
                      >
                        <span className="min-w-[44px] text-[15.5px] font-bold text-white shrink-0 tabular-nums">
                          {route.number}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-[14.5px] text-white/95 leading-[1.3]">
                            {route.description}
                          </div>
                          <div className="text-[11.5px] text-white/40 mt-0.5 tabular-nums">
                            {route.stopCount} stops
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Right-side vertical blue quick index bar matching screenshot 3 */}
            {indexGroups.length > 2 && (
              <div className="absolute right-0.5 top-1/2 -translate-y-1/2 z-20 flex flex-col items-center py-1 select-none">
                {indexGroups.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => scrollToGroup(g)}
                    className="px-1 py-[2px] text-[10px] font-semibold text-[#0A84FF] active:scale-125 tracking-tight cursor-pointer"
                  >
                    {g}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

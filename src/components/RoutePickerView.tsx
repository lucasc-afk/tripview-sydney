import React, { useMemo, useRef, useState } from 'react';
import { ChevronLeft, Search, X } from 'lucide-react';
import type { BusRouteCatalogItem } from '../types/transit';
import { BUS_ROUTE_GROUPS } from '../data/busRoutes';

interface RoutePickerViewProps {
  routes: BusRouteCatalogItem[];
  title?: string;
  onBack: () => void;
  onSelectRoute: (route: BusRouteCatalogItem) => void;
}

// 1:1 visual clone of TripView screenshot 3 ("Select Route" with right-side blue 000–W00 index bar)
export const RoutePickerView: React.FC<RoutePickerViewProps> = ({
  routes,
  title = 'Select Route',
  onBack,
  onSelectRoute,
}) => {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const listRef = useRef<HTMLDivElement>(null);

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? routes.filter(
          (r) =>
            r.number.toLowerCase().includes(q) ||
            r.description.toLowerCase().includes(q)
        )
      : routes;

    const map = new Map<string, BusRouteCatalogItem[]>();
    for (const r of filtered) {
      const list = map.get(r.group) || [];
      list.push(r);
      map.set(r.group, list);
    }

    return BUS_ROUTE_GROUPS.filter((g) => map.has(g)).map((g) => ({
      group: g,
      items: map.get(g)!,
    }));
  }, [routes, query]);

  const scrollToGroup = (group: string) => {
    const el = listRef.current?.querySelector(`[data-group="${group}"]`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="absolute inset-0 z-40 flex flex-col bg-[#121214]">
      {/* Header matching screenshot 3 */}
      <header className="ios-header-glass pt-safe flex items-center justify-between px-4 pb-3 shrink-0 z-20">
        <button type="button" onClick={onBack} className="ios-glass-btn" aria-label="Back">
          <ChevronLeft className="w-6 h-6 -ml-0.5" />
        </button>
        <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-white">{title}</h2>
        <button
          type="button"
          onClick={() => setSearchOpen((v) => !v)}
          className="ios-glass-btn"
          aria-label="Search routes"
        >
          {searchOpen ? <X className="w-5 h-5" /> : <Search className="w-[19px] h-[19px]" />}
        </button>
      </header>

      {searchOpen && (
        <div className="px-3.5 py-2 bg-[#18181B] border-b border-white/10 shrink-0 z-20">
          <div className="flex items-center gap-2 rounded-xl bg-[#2C2C2E] px-3 py-2">
            <Search className="w-4 h-4 text-white/45" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter route number or suburb (e.g. 333, B1)..."
              className="flex-1 bg-transparent text-[15px] text-white placeholder:text-white/40 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="text-white/45 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}

      <div className="flex-1 relative overflow-hidden">
        <div ref={listRef} className="tv-scroll h-full pb-safe">
          {grouped.map(({ group, items }) => (
            <div key={group} data-group={group}>
              <div className="sticky top-0 z-10 px-4 py-1 bg-[#1D1D20] text-[13px] font-semibold text-white/60 border-b border-white/[0.06]">
                {group}
              </div>
              <div className="divide-y divide-white/[0.08]">
                {items.map((route, idx) => (
                  <button
                    key={`${route.group}-${route.number}-${idx}`}
                    type="button"
                    onClick={() => onSelectRoute(route)}
                    className="w-full flex items-center gap-4 px-4 py-3.5 pr-11 text-left active:bg-[#2C2C2E] transition-colors cursor-pointer"
                  >
                    <span className="w-10 text-[15.5px] font-bold text-white shrink-0 tabular-nums">
                      {route.number}
                    </span>
                    <span className="text-[15px] text-white/95 leading-[1.3]">
                      {route.description}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Right-side vertical blue quick index bar (000–W00) matching screenshot 3 */}
        <div className="absolute right-0.5 top-1/2 -translate-y-1/2 z-20 flex flex-col items-center py-1 select-none">
          {BUS_ROUTE_GROUPS.map((g) => (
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
      </div>
    </div>
  );
};

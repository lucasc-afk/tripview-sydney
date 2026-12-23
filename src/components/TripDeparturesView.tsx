import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import type { SavedTrip, ServiceAlertItem, TripDeparture } from '../types/transit';
import { fetchTrips } from '../api/tfnswClient';
import {
  formatCountdown,
  formatDuration,
  formatTimeAmPm,
  formatTimeHMS,
  getPunctualityStatus,
} from '../utils/formatters';
import { needsDarkText } from '../utils/lineColors';

interface TripDeparturesViewProps {
  trip: SavedTrip;
  onBack: () => void;
  onSelectDeparture: (dep: TripDeparture) => void;
  onPersistReverse: (tripId: string) => void;
  onUpdateAccentColor?: (tripId: string, color: string, lineHint?: string) => void;
}

export const TripDeparturesView: React.FC<TripDeparturesViewProps> = ({
  trip,
  onBack,
  onSelectDeparture,
  onPersistReverse,
  onUpdateAccentColor,
}) => {
  const [reversed, setReversed] = useState(false);
  const [departures, setDepartures] = useState<TripDeparture[]>([]);
  const [alerts, setAlerts] = useState<ServiceAlertItem[]>([]);
  const [alertsExpanded, setAlertsExpanded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string>('');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const firstLoadRef = useRef(true);

  const activeOrigin = reversed ? trip.destination : trip.origin;
  const activeDestination = reversed ? trip.origin : trip.destination;

  const loadData = useCallback(
    async (isBackground = false) => {
      if (!isBackground) {
        if (firstLoadRef.current) setLoading(true);
        else setRefreshing(true);
      }
      setError(null);
      try {
        const res = await fetchTrips(
          activeOrigin.id,
          activeDestination.id,
          trip.transportMode,
          10
        );
        setDepartures(res.departures);
        setAlerts(res.alerts || []);
        setLastUpdated(res.updatedAt || new Date().toISOString());
        setNowMs(Date.now());
        firstLoadRef.current = false;

        // Sync saved card color to real live primary line color if available
        if (res.departures[0] && onUpdateAccentColor && !reversed) {
          const first = res.departures[0];
          if (first.primaryColor && first.primaryColor !== trip.accentColor) {
            onUpdateAccentColor(trip.id, first.primaryColor, first.primaryLine);
          }
        }
      } catch (e: any) {
        setError(e?.message || 'Unable to load real-time departures from TfNSW.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [activeOrigin.id, activeDestination.id, trip.transportMode, trip.id, trip.accentColor, reversed, onUpdateAccentColor]
  );

  // Initial load + 20-second auto-refresh
  useEffect(() => {
    firstLoadRef.current = true;
    loadData(false);
    const pollId = setInterval(() => loadData(true), 20000);
    return () => clearInterval(pollId);
  }, [loadData]);

  // Smooth countdown clock update every 10s between polls
  useEffect(() => {
    const tick = setInterval(() => setNowMs(Date.now()), 10000);
    return () => clearInterval(tick);
  }, []);

  const handleToggleReverse = () => {
    setReversed((prev) => !prev);
  };

  return (
    <div className="flex flex-col flex-1 h-full bg-[#111113]">
      {/* Top Header with One-Tap Reverse Direction */}
      <header className="ios-header-glass pt-safe flex items-center justify-between px-3.5 pb-3 shrink-0 z-20 gap-2">
        <button type="button" onClick={onBack} className="ios-glass-btn shrink-0" aria-label="Back to saved trips">
          <ChevronLeft className="w-6 h-6 -ml-0.5" />
        </button>

        <div className="flex-1 min-w-0 text-center">
          <div className="text-[15px] font-bold text-white leading-tight truncate">
            {activeOrigin.shortName}
          </div>
          <div className="text-[13px] font-medium text-white/65 leading-tight truncate">
            to {activeDestination.shortName}
          </div>
        </div>

        <button
          type="button"
          onClick={handleToggleReverse}
          className="ios-glass-btn shrink-0"
          aria-label="Reverse direction"
          title="Reverse direction"
        >
          <ArrowUpDown className="w-[18px] h-[18px] text-[#0A84FF]" />
        </button>
      </header>

      <div className="tv-scroll flex-1 pb-safe">
        {/* Live Sync Status Strip */}
        <div className="flex items-center justify-between px-4 py-2 bg-[#17171A] border-b border-white/[0.06] text-[12px]">
          <span className="flex items-center gap-1.5 text-white/55">
            <span className="w-2 h-2 rounded-full bg-[#30D158] animate-pulse" />
            {lastUpdated
              ? `Live • Updated ${formatTimeHMS(lastUpdated)}`
              : 'Connecting to TfNSW...'}
          </span>
          <div className="flex items-center gap-3">
            {reversed && (
              <button
                type="button"
                onClick={() => {
                  onPersistReverse(trip.id);
                  setReversed(false);
                }}
                className="text-[#0A84FF] font-medium cursor-pointer"
              >
                Save reverse
              </button>
            )}
            <button
              type="button"
              onClick={() => loadData(false)}
              className="flex items-center gap-1 text-white/65 active:text-white cursor-pointer"
              aria-label="Refresh departures"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        {/* Service Information Yellow Warning Banner */}
        {alerts.length > 0 && (
          <div className="border-b border-white/[0.08]">
            <button
              type="button"
              onClick={() => setAlertsExpanded((v) => !v)}
              className="w-full flex items-center justify-between px-4 py-3 bg-[#2B250C] active:bg-[#362E0F] transition-colors text-left cursor-pointer"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <AlertTriangle className="w-[18px] h-[18px] text-[#FFD60A] shrink-0" />
                <span className="text-[14px] font-semibold text-[#FFD60A] truncate">
                  Service Information
                </span>
                <span className="px-1.5 py-0.5 rounded-full bg-[#FFD60A]/20 text-[#FFD60A] text-[11px] font-bold">
                  {alerts.length}
                </span>
              </span>
              {alertsExpanded ? (
                <ChevronUp className="w-4 h-4 text-[#FFD60A]/80 shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#FFD60A]/80 shrink-0" />
              )}
            </button>
            {alertsExpanded && (
              <div className="bg-[#1B1910] px-4 py-3 space-y-3 divide-y divide-[#FFD60A]/15">
                {alerts.map((alert) => (
                  <div key={alert.id} className="pt-2.5 first:pt-0 space-y-1">
                    <div className="text-[13.5px] font-semibold text-[#FFE66D]">
                      {alert.title}
                    </div>
                    <p className="text-[12.5px] text-white/75 whitespace-pre-line leading-relaxed">
                      {alert.content}
                    </p>
                    {alert.url && (
                      <a
                        href={alert.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[12px] text-[#0A84FF] pt-0.5"
                      >
                        More info on transportnsw.info
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="divide-y divide-white/[0.08]">
            {[0, 1, 2, 3, 4].map((n) => (
              <div key={n} className="flex items-center gap-3.5 px-3.5 py-3.5 animate-pulse">
                <div className="w-[62px] h-[62px] rounded-xl bg-white/10 shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-2/3 rounded bg-white/10" />
                  <div className="h-3 w-1/2 rounded bg-white/10" />
                  <div className="h-3 w-1/3 rounded bg-white/10" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="px-5 py-12 text-center space-y-3">
            <AlertTriangle className="w-10 h-10 text-[#FF9F0A] mx-auto" />
            <div className="text-[15px] font-semibold text-white">Failed to load live services</div>
            <p className="text-[13px] text-white/55">{error}</p>
            <button
              type="button"
              onClick={() => loadData(false)}
              className="rounded-full bg-[#0A84FF] px-5 py-2 text-[14px] font-semibold text-white cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && departures.length === 0 && (
          <div className="px-6 py-16 text-center space-y-2">
            <div className="text-[16px] font-semibold text-white/85">No upcoming services found</div>
            <p className="text-[13.5px] text-white/50">
              Transport for NSW returned no direct or connecting services right now for this pair.
            </p>
          </div>
        )}

        {/* Live Departure Rows (1:1 TripView layout) */}
        {!loading && !error && departures.length > 0 && (
          <div className="divide-y divide-white/[0.08]">
            {departures.map((dep, depIdx) => {
              const countdown = formatCountdown(dep.departureTimeEstimated, nowMs);
              const punctuality = getPunctualityStatus(dep.delayMinutes, dep.isRealtime);
              const darkText = needsDarkText(dep.primaryColor);

              return (
                <button
                  key={`${dep.id}-${depIdx}`}
                  type="button"
                  onClick={() => onSelectDeparture(dep)}
                  className="w-full flex items-center gap-3.5 px-3.5 py-3 bg-[#151517] active:bg-[#232327] text-left transition-colors cursor-pointer"
                >
                  {/* High-saturation colored square with large countdown */}
                  <div
                    className="w-[66px] h-[66px] rounded-[12px] shrink-0 flex flex-col items-center justify-center shadow-inner"
                    style={{
                      backgroundColor: dep.primaryColor,
                      color: darkText ? '#111113' : '#FFFFFF',
                    }}
                  >
                    <span
                      className={`font-bold leading-none tabular-nums tracking-tight ${
                        countdown.primary === 'Now'
                          ? 'text-[19px]'
                          : countdown.primary.length >= 4
                            ? 'text-[16px]'
                            : 'text-[23px]'
                      }`}
                    >
                      {countdown.primary}
                    </span>
                    {countdown.unit && (
                      <span className="text-[11px] font-semibold leading-tight opacity-90 mt-0.5">
                        {countdown.unit}
                      </span>
                    )}
                    <span className="mt-1 px-1.5 py-[1px] rounded bg-black/25 text-[9.5px] font-bold tracking-wide text-white/95">
                      {dep.primaryLine}
                    </span>
                  </div>

                  {/* Right details */}
                  <div className="flex-1 min-w-0 space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[15.5px] font-bold text-white truncate">
                        {dep.originLabel}
                      </span>
                      <span className="text-[14px] font-semibold text-white/95 tabular-nums shrink-0">
                        {formatTimeAmPm(dep.departureTimeEstimated)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12.5px] text-white/60 truncate">
                        To {dep.destinationLabel}
                      </span>
                      <span className="text-[11.5px] text-white/45 tabular-nums shrink-0">
                        arr {formatTimeAmPm(dep.arrivalTimeEstimated)} ({formatDuration(dep.durationSeconds)})
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <span className="inline-flex items-center gap-1.5 text-[12px] font-medium" style={{ color: punctuality.textColor }}>
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: punctuality.dotColor }}
                        />
                        {punctuality.label}
                      </span>
                      {dep.interchanges > 0 && (
                        <span className="text-[10.5px] px-1.5 py-0.5 rounded bg-white/10 text-white/75 font-medium">
                          {dep.interchanges} change{dep.interchanges > 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                  </div>

                  <ChevronRight className="w-[16px] h-[16px] text-white/25 shrink-0" />
                </button>
              );
            })}
          </div>
        )}

        <div className="px-4 py-4 text-center text-[11px] text-white/35">
          Auto-refreshes every 20 seconds • Tap any service for live GPS tracking
        </div>
      </div>
    </div>
  );
};

import { useCallback, useEffect, useState } from 'react';
import type { SavedTrip, StopItem, TripFolder } from '../types/transit';

const STORAGE_KEY = 'tripview_web_v1';

interface StoreState {
  initialized: boolean;
  folders: TripFolder[];
  trips: SavedTrip[];
}

const DEFAULT_TRIPS: SavedTrip[] = [
  {
    id: 'default-gordon-central',
    origin: {
      id: '207210',
      name: 'Gordon Station, Gordon',
      shortName: 'Gordon',
      suburb: 'Gordon',
      lat: -33.755911,
      lng: 151.154448,
      modes: [1, 5, 11],
      lines: ['T1'],
    },
    destination: {
      id: '200060',
      name: 'Central Station, Sydney',
      shortName: 'Central',
      suburb: 'Sydney',
      lat: -33.884024,
      lng: 151.206203,
      modes: [1, 2, 4, 5, 7, 11],
      lines: ['T1', 'T2', 'T3', 'T4', 'T8', 'T9', 'M1'],
    },
    modeLabel: 'Automatic Routing',
    transportMode: 'auto',
    lineHint: 'T1',
    accentColor: '#F99D1C',
    folderId: null,
    createdAt: Date.now() - 2000,
  },
  {
    id: 'default-gordon-killara',
    origin: {
      id: '207210',
      name: 'Gordon Station, Gordon',
      shortName: 'Gordon',
      suburb: 'Gordon',
      lat: -33.755911,
      lng: 151.154448,
      modes: [1, 5, 11],
      lines: ['T1'],
    },
    destination: {
      id: '207110',
      name: 'Killara Station, Killara',
      shortName: 'Killara',
      suburb: 'Killara',
      lat: -33.765699,
      lng: 151.161847,
      modes: [1, 11],
      lines: ['T1'],
    },
    modeLabel: 'Sydney Trains T1',
    transportMode: 'train',
    lineHint: 'T1',
    accentColor: '#F99D1C',
    folderId: null,
    createdAt: Date.now() - 1000,
  },
];

function loadState(): StoreState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { initialized: true, folders: [], trips: DEFAULT_TRIPS };
    }
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.trips) && Array.isArray(parsed.folders)) {
      return {
        initialized: true,
        folders: parsed.folders,
        trips: parsed.trips,
      };
    }
  } catch {
    // ignore corrupt storage
  }
  return { initialized: true, folders: [], trips: DEFAULT_TRIPS };
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function useTripStore() {
  const [state, setState] = useState<StoreState>(() => loadState());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  const addTrip = useCallback((trip: Omit<SavedTrip, 'id' | 'createdAt' | 'folderId'> & { folderId?: string | null }) => {
    const newTrip: SavedTrip = {
      ...trip,
      folderId: trip.folderId ?? null,
      id: makeId('trip'),
      createdAt: Date.now(),
    };
    setState((prev) => ({ ...prev, trips: [...prev.trips, newTrip] }));
    return newTrip;
  }, []);

  const deleteTrip = useCallback((tripId: string) => {
    setState((prev) => ({
      ...prev,
      trips: prev.trips.filter((t) => t.id !== tripId),
    }));
  }, []);

  const reverseTrip = useCallback((tripId: string) => {
    setState((prev) => ({
      ...prev,
      trips: prev.trips.map((t) =>
        t.id === tripId
          ? {
              ...t,
              origin: t.destination,
              destination: t.origin,
            }
          : t
      ),
    }));
  }, []);

  const updateTripColor = useCallback((tripId: string, accentColor: string, lineHint?: string) => {
    setState((prev) => ({
      ...prev,
      trips: prev.trips.map((t) =>
        t.id === tripId ? { ...t, accentColor, lineHint: lineHint ?? t.lineHint } : t
      ),
    }));
  }, []);

  const moveTripOrder = useCallback((tripId: string, direction: 'up' | 'down') => {
    setState((prev) => {
      const idx = prev.trips.findIndex((t) => t.id === tripId);
      if (idx === -1) return prev;
      const targetFolder = prev.trips[idx].folderId;
      // Find nearest sibling in the same folder
      let swapIdx = -1;
      if (direction === 'up') {
        for (let i = idx - 1; i >= 0; i--) {
          if (prev.trips[i].folderId === targetFolder) {
            swapIdx = i;
            break;
          }
        }
      } else {
        for (let i = idx + 1; i < prev.trips.length; i++) {
          if (prev.trips[i].folderId === targetFolder) {
            swapIdx = i;
            break;
          }
        }
      }
      if (swapIdx === -1) return prev;
      const next = [...prev.trips];
      const temp = next[idx];
      next[idx] = next[swapIdx];
      next[swapIdx] = temp;
      return { ...prev, trips: next };
    });
  }, []);

  const reorderByIds = useCallback((draggedId: string, targetId: string) => {
    if (draggedId === targetId) return;
    setState((prev) => {
      const next = [...prev.trips];
      const fromIdx = next.findIndex((t) => t.id === draggedId);
      const toIdx = next.findIndex((t) => t.id === targetId);
      if (fromIdx === -1 || toIdx === -1) return prev;
      const [moved] = next.splice(fromIdx, 1);
      moved.folderId = next[Math.min(toIdx, next.length - 1)]?.folderId ?? moved.folderId;
      next.splice(toIdx, 0, moved);
      return { ...prev, trips: next };
    });
  }, []);

  const moveTripToFolder = useCallback((tripId: string, folderId: string | null) => {
    setState((prev) => ({
      ...prev,
      trips: prev.trips.map((t) => (t.id === tripId ? { ...t, folderId } : t)),
    }));
  }, []);

  const createFolder = useCallback((name: string) => {
    const clean = name.trim();
    if (!clean) return null;
    const folder: TripFolder = { id: makeId('folder'), name: clean, collapsed: false };
    setState((prev) => ({ ...prev, folders: [...prev.folders, folder] }));
    return folder;
  }, []);

  const renameFolder = useCallback((folderId: string, name: string) => {
    const clean = name.trim();
    if (!clean) return;
    setState((prev) => ({
      ...prev,
      folders: prev.folders.map((f) => (f.id === folderId ? { ...f, name: clean } : f)),
    }));
  }, []);

  const deleteFolder = useCallback((folderId: string) => {
    setState((prev) => ({
      ...prev,
      folders: prev.folders.filter((f) => f.id !== folderId),
      trips: prev.trips.map((t) => (t.folderId === folderId ? { ...t, folderId: null } : t)),
    }));
  }, []);

  const toggleFolder = useCallback((folderId: string) => {
    setState((prev) => ({
      ...prev,
      folders: prev.folders.map((f) => (f.id === folderId ? { ...f, collapsed: !f.collapsed } : f)),
    }));
  }, []);

  const exportBackupJson = useCallback((): string => {
    return JSON.stringify(
      {
        app: 'TripView Web',
        version: 1,
        exportedAt: new Date().toISOString(),
        folders: state.folders,
        trips: state.trips,
      },
      null,
      2
    );
  }, [state]);

  const importBackupJson = useCallback((raw: string): { ok: boolean; message: string } => {
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.trips)) {
        return { ok: false, message: 'Invalid backup JSON: missing trips array.' };
      }
      const validTrips: SavedTrip[] = parsed.trips.filter(
        (t: any) =>
          t &&
          t.origin?.id &&
          t.origin?.shortName &&
          t.destination?.id &&
          t.destination?.shortName
      );
      if (validTrips.length === 0 && parsed.trips.length > 0) {
        return { ok: false, message: 'No valid trips found in backup file.' };
      }
      const validFolders: TripFolder[] = Array.isArray(parsed.folders)
        ? parsed.folders.filter((f: any) => f && f.id && f.name)
        : [];
      setState({ initialized: true, folders: validFolders, trips: validTrips });
      return {
        ok: true,
        message: `Restored ${validTrips.length} saved trip(s) and ${validFolders.length} folder(s).`,
      };
    } catch {
      return { ok: false, message: 'Could not parse JSON backup. Please check formatting.' };
    }
  }, []);

  const resetDefaults = useCallback(() => {
    setState({ initialized: true, folders: [], trips: DEFAULT_TRIPS });
  }, []);

  const clearAll = useCallback(() => {
    setState({ initialized: true, folders: [], trips: [] });
  }, []);

  const updateTripEndpoints = useCallback((tripId: string, origin: StopItem, destination: StopItem) => {
    setState((prev) => ({
      ...prev,
      trips: prev.trips.map((t) => (t.id === tripId ? { ...t, origin, destination } : t)),
    }));
  }, []);

  return {
    trips: state.trips,
    folders: state.folders,
    addTrip,
    deleteTrip,
    reverseTrip,
    updateTripColor,
    updateTripEndpoints,
    moveTripOrder,
    reorderByIds,
    moveTripToFolder,
    createFolder,
    renameFolder,
    deleteFolder,
    toggleFolder,
    exportBackupJson,
    importBackupJson,
    resetDefaults,
    clearAll,
  };
}

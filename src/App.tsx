import React, { useMemo, useState } from 'react';
import { useTripStore } from './store/useTripStore';
import { SavedTripsView } from './components/SavedTripsView';
import { NewTripModal, type NewTripSelection } from './components/NewTripModal';
import { StopPickerView } from './components/StopPickerView';
import { RoutePickerView } from './components/RoutePickerView';
import { TripDeparturesView } from './components/TripDeparturesView';
import { LiveTripTrackerView } from './components/LiveTripTrackerView';
import { SettingsModal } from './components/SettingsModal';
import {
  SYDNEY_FERRY_WHARVES,
  SYDNEY_LIGHT_RAIL_STOPS,
  SYDNEY_RAIL_STATIONS,
} from './data/sydneyCatalog';
import { SCHOOL_BUS_ROUTES, SYDNEY_BUS_ROUTES } from './data/busRoutes';
import { getDefaultModeColor, getModeLabel } from './utils/lineColors';
import type { BusRouteCatalogItem, SavedTrip, StopItem, TripDeparture } from './types/transit';

type Screen =
  | { name: 'home' }
  | { name: 'departures'; tripId: string }
  | { name: 'tracker'; tripId: string; departure: TripDeparture };

type ModalFlow =
  | { name: 'none' }
  | { name: 'settings' }
  | { name: 'new_trip' }
  | { name: 'pick_route'; category: 'bus' | 'school' }
  | {
      name: 'pick_stop';
      selection: NewTripSelection;
      step: 'origin' | 'destination';
      origin: StopItem | null;
      selectedRoute?: BusRouteCatalogItem;
    };

export function App() {
  const store = useTripStore();
  const [screen, setScreen] = useState<Screen>({ name: 'home' });
  const [modal, setModal] = useState<ModalFlow>({ name: 'none' });

  const activeTrip: SavedTrip | undefined = useMemo(() => {
    if (screen.name === 'departures' || screen.name === 'tracker') {
      return store.trips.find((t) => t.id === screen.tripId);
    }
    return undefined;
  }, [screen, store.trips]);

  const getCatalogForCategory = (category: NewTripSelection['category']): StopItem[] => {
    switch (category) {
      case 'train':
      case 'metro':
      case 'auto':
        return SYDNEY_RAIL_STATIONS;
      case 'ferry':
        return SYDNEY_FERRY_WHARVES;
      case 'lightrail':
        return SYDNEY_LIGHT_RAIL_STOPS;
      case 'bus':
      case 'school':
        // Combine rail interchanges & major hubs as quick suggestions; live stop_finder searches all NSW bus stops
        return SYDNEY_RAIL_STATIONS;
      default:
        return SYDNEY_RAIL_STATIONS;
    }
  };

  const handleNewTripChoice = (selection: NewTripSelection) => {
    if (selection.method === 'route' && (selection.category === 'bus' || selection.category === 'school')) {
      setModal({ name: 'pick_route', category: selection.category });
      return;
    }
    setModal({
      name: 'pick_stop',
      selection,
      step: 'origin',
      origin: null,
    });
  };

  const handleSelectRoute = (route: BusRouteCatalogItem) => {
    const category = route.isSchool ? 'school' : 'bus';
    setModal({
      name: 'pick_stop',
      selection: {
        category,
        method: 'stop',
        title: `Route ${route.number}`,
      },
      step: 'origin',
      origin: null,
      selectedRoute: route,
    });
  };

  const handlePickStop = (stop: StopItem) => {
    if (modal.name !== 'pick_stop') return;
    if (modal.step === 'origin') {
      setModal({
        ...modal,
        step: 'destination',
        origin: stop,
      });
    } else if (modal.origin) {
      const cat = modal.selection.category;
      const modeLabel = modal.selectedRoute
        ? `${cat === 'school' ? 'School Bus' : 'Bus'} ${modal.selectedRoute.number}`
        : getModeLabel(cat);
      const created = store.addTrip({
        origin: modal.origin,
        destination: stop,
        modeLabel,
        transportMode: cat,
        lineHint: modal.selectedRoute?.number,
        accentColor: getDefaultModeColor(cat),
      });
      setModal({ name: 'none' });
      setScreen({ name: 'departures', tripId: created.id });
    }
  };

  return (
    <div className="tv-shell">
      {/* Main Screen Stack */}
      {screen.name === 'home' && (
        <SavedTripsView
          trips={store.trips}
          folders={store.folders}
          onOpenTrip={(trip) => setScreen({ name: 'departures', tripId: trip.id })}
          onOpenNewTrip={() => setModal({ name: 'new_trip' })}
          onOpenSettings={() => setModal({ name: 'settings' })}
          onDeleteTrip={store.deleteTrip}
          onReverseTrip={store.reverseTrip}
          onMoveTripOrder={store.moveTripOrder}
          onReorderByIds={store.reorderByIds}
          onMoveTripToFolder={store.moveTripToFolder}
          onCreateFolder={store.createFolder}
          onRenameFolder={store.renameFolder}
          onDeleteFolder={store.deleteFolder}
          onToggleFolder={store.toggleFolder}
        />
      )}

      {screen.name === 'departures' && activeTrip && (
        <TripDeparturesView
          trip={activeTrip}
          onBack={() => setScreen({ name: 'home' })}
          onSelectDeparture={(dep) =>
            setScreen({ name: 'tracker', tripId: activeTrip.id, departure: dep })
          }
          onPersistReverse={store.reverseTrip}
          onUpdateAccentColor={store.updateTripColor}
        />
      )}

      {screen.name === 'tracker' && activeTrip && (
        <LiveTripTrackerView
          departure={screen.departure}
          onBack={() => setScreen({ name: 'departures', tripId: activeTrip.id })}
        />
      )}

      {/* Modal Flows */}
      {modal.name === 'new_trip' && (
        <NewTripModal
          onClose={() => setModal({ name: 'none' })}
          onSelect={handleNewTripChoice}
          onOpenManageTimetables={() => setModal({ name: 'settings' })}
        />
      )}

      {modal.name === 'pick_route' && (
        <RoutePickerView
          routes={modal.category === 'school' ? SCHOOL_BUS_ROUTES : SYDNEY_BUS_ROUTES}
          title={modal.category === 'school' ? 'Select School Route' : 'Select Route'}
          onBack={() => setModal({ name: 'new_trip' })}
          onSelectRoute={handleSelectRoute}
        />
      )}

      {modal.name === 'pick_stop' && (
        <StopPickerView
          mode={modal.selection.category}
          method={modal.selection.method}
          label={modal.selection.title}
          catalog={getCatalogForCategory(modal.selection.category)}
          step={modal.step}
          selectedOrigin={modal.origin}
          initialQuery={
            modal.selectedRoute
              ? modal.step === 'origin'
                ? modal.selectedRoute.originQuery
                : modal.selectedRoute.destinationQuery
              : ''
          }
          headerTitleOverride={
            modal.selectedRoute
              ? `${modal.step === 'origin' ? 'From' : 'To'} (${modal.selectedRoute.number})`
              : undefined
          }
          onBack={() => {
            if (modal.step === 'destination') {
              setModal({ ...modal, step: 'origin', origin: null });
            } else if (modal.selectedRoute) {
              setModal({
                name: 'pick_route',
                category: modal.selection.category === 'school' ? 'school' : 'bus',
              });
            } else {
              setModal({ name: 'new_trip' });
            }
          }}
          onPickStop={handlePickStop}
        />
      )}

      {modal.name === 'settings' && (
        <SettingsModal
          tripCount={store.trips.length}
          folderCount={store.folders.length}
          exportBackupJson={store.exportBackupJson}
          importBackupJson={store.importBackupJson}
          resetDefaults={store.resetDefaults}
          clearAll={store.clearAll}
          onClose={() => setModal({ name: 'none' })}
        />
      )}
    </div>
  );
}

export default App;

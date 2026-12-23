import React, { useMemo, useState } from 'react';
import { useTripStore } from './store/useTripStore';
import { SavedTripsView } from './components/SavedTripsView';
import { NewTripModal, type NewTripSelection } from './components/NewTripModal';
import { StopPickerView } from './components/StopPickerView';
import { RoutePickerView } from './components/RoutePickerView';
import { RouteStopPickerView } from './components/RouteStopPickerView';
import { TripDeparturesView } from './components/TripDeparturesView';
import { LiveTripTrackerView } from './components/LiveTripTrackerView';
import { SettingsModal } from './components/SettingsModal';
import {
  SYDNEY_FERRY_WHARVES,
  SYDNEY_LIGHT_RAIL_STOPS,
  SYDNEY_RAIL_STATIONS,
} from './data/sydneyCatalog';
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
  | { name: 'pick_route_stops'; route: BusRouteCatalogItem }
  | {
      name: 'pick_stop';
      selection: NewTripSelection;
      step: 'origin' | 'destination';
      origin: StopItem | null;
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
    setModal({ name: 'pick_route_stops', route });
  };

  const handleCompleteRouteStops = (route: BusRouteCatalogItem, origin: StopItem, destination: StopItem) => {
    const cat = route.isSchool ? 'school' : 'bus';
    const created = store.addTrip({
      origin,
      destination,
      modeLabel: `${route.isSchool ? 'School Bus' : 'Bus'} ${route.number}`,
      transportMode: cat,
      lineHint: route.number,
      accentColor: getDefaultModeColor(cat),
    });
    setModal({ name: 'none' });
    setScreen({ name: 'departures', tripId: created.id });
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
      const created = store.addTrip({
        origin: modal.origin,
        destination: stop,
        modeLabel: getModeLabel(cat),
        transportMode: cat,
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
          category={modal.category}
          title={modal.category === 'school' ? 'Select School Route' : 'Select Route'}
          onBack={() => setModal({ name: 'new_trip' })}
          onSelectRoute={handleSelectRoute}
        />
      )}

      {modal.name === 'pick_route_stops' && (
        <RouteStopPickerView
          route={modal.route}
          onBack={() =>
            setModal({
              name: 'pick_route',
              category: modal.route.isSchool ? 'school' : 'bus',
            })
          }
          onComplete={(origin, destination) =>
            handleCompleteRouteStops(modal.route, origin, destination)
          }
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
          onBack={() => {
            if (modal.step === 'destination') {
              setModal({ ...modal, step: 'origin', origin: null });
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

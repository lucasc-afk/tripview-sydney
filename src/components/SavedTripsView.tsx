import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronDown,
  ChevronRight,
  Folder,
  FolderPlus,
  GripVertical,
  MinusCircle,
  Plus,
  Settings,
  Trash2,
} from 'lucide-react';
import type { SavedTrip, TripFolder } from '../types/transit';

interface SavedTripsViewProps {
  trips: SavedTrip[];
  folders: TripFolder[];
  onOpenTrip: (trip: SavedTrip) => void;
  onOpenNewTrip: () => void;
  onOpenSettings: () => void;
  onDeleteTrip: (tripId: string) => void;
  onReverseTrip: (tripId: string) => void;
  onMoveTripOrder: (tripId: string, dir: 'up' | 'down') => void;
  onReorderByIds: (draggedId: string, targetId: string) => void;
  onMoveTripToFolder: (tripId: string, folderId: string | null) => void;
  onCreateFolder: (name: string) => void;
  onRenameFolder: (id: string, name: string) => void;
  onDeleteFolder: (id: string) => void;
  onToggleFolder: (id: string) => void;
}

export const SavedTripsView: React.FC<SavedTripsViewProps> = ({
  trips,
  folders,
  onOpenTrip,
  onOpenNewTrip,
  onOpenSettings,
  onDeleteTrip,
  onReverseTrip,
  onMoveTripOrder,
  onReorderByIds,
  onMoveTripToFolder,
  onCreateFolder,
  onRenameFolder,
  onDeleteFolder,
  onToggleFolder,
}) => {
  const [editMode, setEditMode] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [showAddFolder, setShowAddFolder] = useState(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const rootTrips = trips.filter((t) => !t.folderId || !folders.some((f) => f.id === t.folderId));

  const handleCreateFolder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    onCreateFolder(newFolderName.trim());
    setNewFolderName('');
    setShowAddFolder(false);
  };

  const renderTripCard = (trip: SavedTrip, siblingIdx: number, siblingCount: number) => {
    const isDragged = draggingId === trip.id;
    const isDragTarget = dragOverId === trip.id && draggingId !== trip.id;

    return (
      <div
        key={trip.id}
        draggable={editMode}
        onDragStart={(e) => {
          setDraggingId(trip.id);
          e.dataTransfer.effectAllowed = 'move';
        }}
        onDragOver={(e) => {
          if (!editMode) return;
          e.preventDefault();
          setDragOverId(trip.id);
        }}
        onDragLeave={() => {
          if (dragOverId === trip.id) setDragOverId(null);
        }}
        onDrop={(e) => {
          e.preventDefault();
          if (draggingId && draggingId !== trip.id) {
            onReorderByIds(draggingId, trip.id);
          }
          setDraggingId(null);
          setDragOverId(null);
        }}
        onDragEnd={() => {
          setDraggingId(null);
          setDragOverId(null);
        }}
        className={`relative flex items-stretch overflow-hidden transition-all ${
          isDragged ? 'opacity-45 scale-[0.98]' : 'opacity-100'
        } ${isDragTarget ? 'border-t-2 border-[#0A84FF]' : ''}`}
      >
        {/* Official route color vertical bar on left edge */}
        <div className="w-[5.5px] shrink-0" style={{ backgroundColor: trip.accentColor || '#F99D1C' }} />

        {editMode ? (
          <div className="flex-1 flex flex-col gap-2 px-3 py-3 bg-[#1C1C1E]">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => onDeleteTrip(trip.id)}
                className="text-[#FF453A] shrink-0 active:scale-90 transition-transform cursor-pointer"
                aria-label={`Delete ${trip.origin.shortName} to ${trip.destination.shortName}`}
              >
                <MinusCircle className="w-[22px] h-[22px]" />
              </button>

              <div className="flex-1 min-w-0">
                <div className="text-[15.5px] font-bold text-white leading-tight truncate">
                  {trip.origin.shortName}
                </div>
                <div className="text-[15px] font-bold text-white/95 leading-tight truncate">
                  {trip.destination.shortName}
                </div>
                <div className="text-[12px] text-white/50 mt-0.5 truncate">
                  {trip.modeLabel}
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onReverseTrip(trip.id)}
                  className="p-2 rounded-full bg-[#2C2C2E] text-[#0A84FF] active:bg-[#3A3A3C] cursor-pointer"
                  title="Reverse direction"
                  aria-label="Reverse trip direction"
                >
                  <ArrowUpDown className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={siblingIdx === 0}
                  onClick={() => onMoveTripOrder(trip.id, 'up')}
                  className="p-1.5 rounded-full bg-[#2C2C2E] text-white/80 disabled:opacity-25 cursor-pointer"
                  aria-label="Move trip up"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={siblingIdx === siblingCount - 1}
                  onClick={() => onMoveTripOrder(trip.id, 'down')}
                  className="p-1.5 rounded-full bg-[#2C2C2E] text-white/80 disabled:opacity-25 cursor-pointer"
                  aria-label="Move trip down"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <div className="pl-0.5 text-white/35 cursor-grab active:cursor-grabbing" aria-hidden="true">
                  <GripVertical className="w-4 h-4" />
                </div>
              </div>
            </div>

            {folders.length > 0 && (
              <div className="flex items-center gap-2 pl-8">
                <span className="text-[11.5px] text-white/45">Folder:</span>
                <select
                  value={trip.folderId || ''}
                  onChange={(e) => onMoveTripToFolder(trip.id, e.target.value || null)}
                  className="rounded-lg bg-[#2C2C2E] px-2 py-1 text-[12px] text-white/90 border border-white/10 focus:outline-none"
                >
                  <option value="">None (Main List)</option>
                  {folders.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onOpenTrip(trip)}
            className="flex-1 flex items-center justify-between px-3.5 py-3.5 bg-[#1C1C1E] active:bg-[#2C2C2E] text-left transition-colors cursor-pointer"
          >
            <div className="min-w-0 pr-2">
              <div className="text-[16.5px] font-bold text-white leading-[1.28] tracking-[-0.015em] truncate">
                {trip.origin.shortName}
              </div>
              <div className="text-[16.5px] font-bold text-white leading-[1.28] tracking-[-0.015em] truncate">
                {trip.destination.shortName}
              </div>
              <div className="text-[12.5px] text-white/50 mt-1 flex items-center gap-1.5 truncate">
                <span>{trip.modeLabel}</span>
              </div>
            </div>
            <ChevronRight className="w-[18px] h-[18px] text-white/30 shrink-0" />
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col flex-1 h-full bg-[#111113]">
      {/* Top Navigation Bar */}
      <header className="ios-header-glass pt-safe flex items-center justify-between px-4 pb-3 shrink-0 z-10">
        <button
          type="button"
          onClick={() => {
            setEditMode((v) => !v);
            setShowAddFolder(false);
          }}
          className={`ios-glass-pill-btn ${editMode ? '!bg-[#0A84FF] !border-[#4CA9FF]/60 !font-semibold' : ''}`}
        >
          {editMode ? 'Done' : 'Edit'}
        </button>

        <h1 className="text-[17px] font-semibold tracking-[-0.015em] text-white">TripView Web</h1>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenSettings}
            className="ios-glass-btn !w-9 !h-9 !min-w-9"
            aria-label="Settings and backup"
            title="Settings & JSON Backup"
          >
            <Settings className="w-[17px] h-[17px] text-white/90" />
          </button>
          <button
            type="button"
            onClick={onOpenNewTrip}
            className="ios-glass-btn !w-10 !h-10"
            aria-label="New Trip"
            title="Add new trip"
          >
            <Plus className="w-[22px] h-[22px]" />
          </button>
        </div>
      </header>

      {/* Scrollable Trip Cards & Folders */}
      <main className="tv-scroll flex-1 px-3.5 pt-3 pb-safe space-y-3.5">
        {/* Edit mode folder creation bar */}
        {editMode && (
          <div className="space-y-2">
            {!showAddFolder ? (
              <button
                type="button"
                onClick={() => setShowAddFolder(true)}
                className="w-full flex items-center justify-center gap-2 rounded-[14px] bg-[#1C1C1E] border border-dashed border-white/20 py-2.5 text-[14px] font-medium text-[#0A84FF] active:bg-[#2C2C2E] cursor-pointer"
              >
                <FolderPlus className="w-4 h-4" />
                New Folder
              </button>
            ) : (
              <form
                onSubmit={handleCreateFolder}
                className="flex items-center gap-2 rounded-[14px] bg-[#1C1C1E] p-2.5 border border-[#0A84FF]/40"
              >
                <input
                  type="text"
                  autoFocus
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="Folder name (e.g. Commute)"
                  className="flex-1 bg-[#2C2C2E] rounded-xl px-3 py-2 text-[14px] text-white placeholder:text-white/40 focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-[#0A84FF] px-3.5 py-2 text-[13.5px] font-semibold text-white cursor-pointer"
                >
                  Add
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddFolder(false);
                    setNewFolderName('');
                  }}
                  className="rounded-xl bg-[#2C2C2E] px-2.5 py-2 text-[13px] text-white/70 cursor-pointer"
                >
                  Cancel
                </button>
              </form>
            )}
          </div>
        )}

        {/* Folders */}
        {folders.map((folder) => {
          const folderTrips = trips.filter((t) => t.folderId === folder.id);
          return (
            <section key={folder.id} className="rounded-[14px] overflow-hidden bg-[#1C1C1E] border border-white/[0.05]">
              <div className="flex items-center justify-between px-3.5 py-2.5 bg-[#232326] border-b border-white/[0.06]">
                <button
                  type="button"
                  onClick={() => onToggleFolder(folder.id)}
                  className="flex items-center gap-2 text-left flex-1 min-w-0 cursor-pointer"
                >
                  {folder.collapsed ? (
                    <ChevronRight className="w-4 h-4 text-white/50 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-white/50 shrink-0" />
                  )}
                  <Folder className="w-4 h-4 text-[#0A84FF] shrink-0" />
                  <span className="text-[14px] font-semibold text-white truncate">{folder.name}</span>
                  <span className="text-[12px] text-white/40 tabular-nums">{folderTrips.length}</span>
                </button>
                {editMode && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        const next = window.prompt('Rename folder:', folder.name);
                        if (next && next.trim()) onRenameFolder(folder.id, next.trim());
                      }}
                      className="text-[12px] text-[#0A84FF] font-medium px-2 py-1 rounded-lg bg-[#2C2C2E] cursor-pointer"
                    >
                      Rename
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteFolder(folder.id)}
                      className="p-1.5 rounded-lg bg-[#2C2C2E] text-[#FF453A] cursor-pointer"
                      aria-label={`Delete folder ${folder.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {!folder.collapsed && (
                <div className="divide-y divide-white/[0.08]">
                  {folderTrips.length === 0 ? (
                    <div className="px-4 py-3 text-[13px] text-white/40 italic">
                      Empty folder — tap Edit to assign trips here.
                    </div>
                  ) : (
                    folderTrips.map((t, i) => renderTripCard(t, i, folderTrips.length))
                  )}
                </div>
              )}
            </section>
          );
        })}

        {/* Main Root Trips */}
        {rootTrips.length > 0 && (
          <section className="rounded-[14px] overflow-hidden bg-[#1C1C1E] divide-y divide-white/[0.08] border border-white/[0.05]">
            {rootTrips.map((t, i) => renderTripCard(t, i, rootTrips.length))}
          </section>
        )}

        {/* Empty State */}
        {trips.length === 0 && (
          <div className="mt-16 flex flex-col items-center justify-center text-center px-6 space-y-3">
            <div className="w-16 h-16 rounded-2xl bg-[#1C1C1E] flex items-center justify-center border border-white/10">
              <Plus className="w-8 h-8 text-white/40" />
            </div>
            <h2 className="text-[17px] font-semibold text-white">No Saved Trips</h2>
            <p className="text-[14px] text-white/50 leading-snug">
              Tap the <span className="text-white">+</span> button to add any Sydney Train, Metro, Bus, Ferry, or Light Rail route.
            </p>
            <button
              type="button"
              onClick={onOpenNewTrip}
              className="mt-2 rounded-full bg-[#0A84FF] px-6 py-2.5 text-[15px] font-semibold text-white active:opacity-85 cursor-pointer"
            >
              Add Your First Trip
            </button>
          </div>
        )}

        <div className="pt-2 pb-4 text-center text-[11px] text-white/35">
          Live data • Transport for NSW Open Data • Auto-saved locally
        </div>
      </main>
    </div>
  );
};

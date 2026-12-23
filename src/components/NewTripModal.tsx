import React from 'react';
import { ChevronRight, X } from 'lucide-react';
import type { TransportModeKey } from '../types/transit';
import { BusIcon, FerryIcon, LightRailIcon, PinIcon, SuburbIcon, TrainIcon } from './TransportIcons';

export type NewTripSelection = {
  category: TransportModeKey;
  method: 'station' | 'route' | 'suburb' | 'stop' | 'wharf';
  title: string;
};

interface NewTripModalProps {
  onClose: () => void;
  onSelect: (selection: NewTripSelection) => void;
  onOpenManageTimetables: () => void;
}

const RowButton: React.FC<{
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}> = ({ icon, label, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="w-full flex items-center justify-between px-4 py-3 text-left active:bg-[#2C2C2E] transition-colors cursor-pointer"
  >
    <span className="flex items-center gap-3.5">
      <span className="w-8 h-8 flex items-center justify-center shrink-0">{icon}</span>
      <span className="text-[16px] font-normal text-white tracking-[-0.01em]">{label}</span>
    </span>
    <ChevronRight className="w-[18px] h-[18px] text-white/35 shrink-0" />
  </button>
);

export const NewTripModal: React.FC<NewTripModalProps> = ({
  onClose,
  onSelect,
  onOpenManageTimetables,
}) => {
  return (
    <div className="absolute inset-0 z-40 flex flex-col bg-[#141416]">
      {/* Header matching TripView screenshot 4 & 5 */}
      <header className="pt-safe flex items-center justify-between px-4 pb-3 bg-[#141416]/92 backdrop-blur-xl sticky top-0 z-10 shrink-0">
        <button type="button" onClick={onClose} className="ios-glass-btn" aria-label="Close New Trip">
          <X className="w-5 h-5" />
        </button>
        <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-white">New Trip</h2>
        <div className="w-10" />
      </header>

      <div className="tv-scroll flex-1 px-4 pt-2 pb-safe space-y-5">
        {/* Sydney Trains & Metro */}
        <section>
          <h3 className="px-2 pb-2 text-[13.5px] font-normal text-white/55 tracking-[-0.01em]">
            Sydney Trains &amp; Metro
          </h3>
          <div className="rounded-[22px] bg-[#232325] overflow-hidden divide-y divide-white/[0.08]">
            <RowButton
              icon={<TrainIcon />}
              label="By Station"
              onClick={() =>
                onSelect({ category: 'train', method: 'station', title: 'Station' })
              }
            />
          </div>
        </section>

        {/* Sydney & Regional Buses */}
        <section>
          <h3 className="px-2 pb-2 text-[13.5px] font-normal text-white/55 tracking-[-0.01em]">
            Sydney &amp; Regional Buses
          </h3>
          <div className="rounded-[22px] bg-[#232325] overflow-hidden divide-y divide-white/[0.08]">
            <RowButton
              icon={<BusIcon />}
              label="By Route"
              onClick={() =>
                onSelect({ category: 'bus', method: 'route', title: 'Select Route' })
              }
            />
            <RowButton
              icon={<SuburbIcon />}
              label="By Suburb"
              onClick={() =>
                onSelect({ category: 'bus', method: 'suburb', title: 'Suburb' })
              }
            />
            <RowButton
              icon={<PinIcon />}
              label="By Stop"
              onClick={() =>
                onSelect({ category: 'bus', method: 'stop', title: 'Bus Stop' })
              }
            />
          </div>
        </section>

        {/* Sydney Ferries */}
        <section>
          <h3 className="px-2 pb-2 text-[13.5px] font-normal text-white/55 tracking-[-0.01em]">
            Sydney Ferries
          </h3>
          <div className="rounded-[22px] bg-[#232325] overflow-hidden divide-y divide-white/[0.08]">
            <RowButton
              icon={<FerryIcon />}
              label="By Wharf"
              onClick={() =>
                onSelect({ category: 'ferry', method: 'wharf', title: 'Wharf' })
              }
            />
          </div>
        </section>

        {/* Sydney & Newcastle Light Rail */}
        <section>
          <h3 className="px-2 pb-2 text-[13.5px] font-normal text-white/55 tracking-[-0.01em]">
            Sydney &amp; Newcastle Light Rail
          </h3>
          <div className="rounded-[22px] bg-[#232325] overflow-hidden divide-y divide-white/[0.08]">
            <RowButton
              icon={<LightRailIcon />}
              label="By Stop"
              onClick={() =>
                onSelect({ category: 'lightrail', method: 'stop', title: 'Light Rail Stop' })
              }
            />
          </div>
        </section>

        {/* Sydney & Regional School Buses */}
        <section>
          <h3 className="px-2 pb-2 text-[13.5px] font-normal text-white/55 tracking-[-0.01em]">
            Sydney &amp; Regional School Buses
          </h3>
          <div className="rounded-[22px] bg-[#232325] overflow-hidden divide-y divide-white/[0.08]">
            <RowButton
              icon={<BusIcon />}
              label="By Route"
              onClick={() =>
                onSelect({ category: 'school', method: 'route', title: 'Select Route' })
              }
            />
            <RowButton
              icon={<SuburbIcon />}
              label="By Suburb"
              onClick={() =>
                onSelect({ category: 'school', method: 'suburb', title: 'Suburb' })
              }
            />
            <RowButton
              icon={<PinIcon />}
              label="By Stop"
              onClick={() =>
                onSelect({ category: 'school', method: 'stop', title: 'School Bus Stop' })
              }
            />
          </div>
        </section>

        {/* Manage Timetables footer card matching screenshot 4 */}
        <section className="pb-4">
          <div className="rounded-[22px] bg-[#232325] overflow-hidden">
            <button
              type="button"
              onClick={onOpenManageTimetables}
              className="w-full flex items-center justify-between px-4 py-3.5 active:bg-[#2C2C2E] transition-colors cursor-pointer"
            >
              <span className="text-[16px] text-white">Manage Timetables</span>
              <span className="flex items-center gap-1.5 text-[15px] text-white/45">
                5 of 7
                <ChevronRight className="w-[18px] h-[18px] text-white/35" />
              </span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};

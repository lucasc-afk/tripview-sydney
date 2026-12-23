import React from 'react';

// Crisp TripView iOS Dark Mode transport icons matching screenshots 4 & 5
export const TrainIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className}>
    <path d="M9 5.5C9 4.67 9.67 4 10.5 4h11C22.33 4 23 4.67 23 5.5v13c0 2.21-1.79 4-4 4h-6c-2.21 0-4-1.79-4-4v-13z" fill="#E88D2A" />
    <rect x="11" y="7" width="10" height="7" rx="1.5" fill="#1C1C1E" />
    <circle cx="12.5" cy="18" r="1.4" fill="#1C1C1E" />
    <circle cx="19.5" cy="18" r="1.4" fill="#1C1C1E" />
    <path d="M12.5 22.5L8.5 28M19.5 22.5L23.5 28M10 26h12" stroke="#E88D2A" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

export const BusIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className}>
    <rect x="7" y="4.5" width="18" height="20" rx="3.5" fill="#4FA7E8" />
    <rect x="9.5" y="7.5" width="13" height="7.5" rx="1.5" fill="#1C1C1E" />
    <circle cx="11.5" cy="19.5" r="1.6" fill="#1C1C1E" />
    <circle cx="20.5" cy="19.5" r="1.6" fill="#1C1C1E" />
    <rect x="9.5" y="24" width="3.5" height="3.2" rx="1" fill="#4FA7E8" />
    <rect x="19" y="24" width="3.5" height="3.2" rx="1" fill="#4FA7E8" />
    <rect x="5" y="9" width="2" height="5" rx="1" fill="#4FA7E8" />
    <rect x="25" y="9" width="2" height="5" rx="1" fill="#4FA7E8" />
  </svg>
);

export const SuburbIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className}>
    {/* Back house */}
    <path d="M16 4l5.5 4.8h-1.8v5.5h-7.4V8.8h-1.8L16 4z" fill="#4FA7E8" opacity="0.92" />
    {/* Left house */}
    <path d="M9.5 11.5L15 16.2h-1.8V23H5.8v-6.8H4L9.5 11.5z" fill="#4FA7E8" />
    {/* Right house */}
    <path d="M22.5 11.5L28 16.2h-1.8V23h-7.4v-6.8H17l5.5-4.7z" fill="#4FA7E8" />
    {/* Front house */}
    <path d="M16 16l5.8 5h-1.9v6.5h-7.8V21h-1.9L16 16z" fill="#63B8F5" />
    <rect x="14.5" y="23" width="3" height="4.5" rx="0.5" fill="#1C1C1E" />
  </svg>
);

export const PinIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className}>
    <path
      d="M16 4C11.03 4 7 7.92 7 12.75 7 19.3 16 28 16 28s9-8.7 9-15.25C25 7.92 20.97 4 16 4z"
      fill="#4FA7E8"
    />
    <circle cx="16" cy="12.8" r="3.8" fill="#1C1C1E" />
  </svg>
);

export const FerryIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className}>
    <rect x="13" y="5" width="6" height="4" rx="1" fill="#67B840" />
    <path d="M9 10.5c0-.83.67-1.5 1.5-1.5h11c.83 0 1.5.67 1.5 1.5v5.5H9v-5.5z" fill="#67B840" />
    <rect x="11" y="11.5" width="3.5" height="2.8" rx="0.6" fill="#1C1C1E" />
    <rect x="17.5" y="11.5" width="3.5" height="2.8" rx="0.6" fill="#1C1C1E" />
    <path d="M5.5 17.5L16 14.5l10.5 3-2.6 5.3H8.1L5.5 17.5z" fill="#67B840" />
    <path
      d="M4.5 23.5c1.6 0 1.6-1.4 3.2-1.4s1.6 1.4 3.2 1.4 1.6-1.4 3.2-1.4 1.6 1.4 3.2 1.4 1.6-1.4 3.2-1.4 1.6 1.4 3.2 1.4 1.6-1.4 3.2-1.4"
      stroke="#67B840"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <path
      d="M6.5 27c1.6 0 1.6-1.2 3.2-1.2s1.6 1.2 3.2 1.2 1.6-1.2 3.2-1.2 1.6 1.2 3.2 1.2 1.6-1.2 3.2-1.2 1.6 1.2 3.2 1.2"
      stroke="#67B840"
      strokeWidth="1.8"
      strokeLinecap="round"
      opacity="0.85"
    />
  </svg>
);

export const LightRailIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className}>
    <path d="M12.5 5l3.5-2 3.5 2M16 3v3" stroke="#E04646" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="9" y="6" width="14" height="16.5" rx="3.2" fill="#E04646" />
    <rect x="11.2" y="8.8" width="9.6" height="6.8" rx="1.4" fill="#1C1C1E" />
    <circle cx="12.6" cy="18.8" r="1.3" fill="#1C1C1E" />
    <circle cx="19.4" cy="18.8" r="1.3" fill="#1C1C1E" />
    <path d="M12.5 22.8L8.5 28M19.5 22.8L23.5 28M10 26h12" stroke="#E04646" strokeWidth="2.1" strokeLinecap="round" />
  </svg>
);

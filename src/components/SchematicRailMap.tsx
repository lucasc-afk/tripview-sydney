import React, { useMemo } from 'react';
import type { StopItem } from '../types/transit';

interface SchematicRailMapProps {
  stations: StopItem[];
  onPickStation: (station: StopItem) => void;
  selectedOriginId?: string;
}

interface NodeDef {
  match: string;
  label: string;
  x: number;
  y: number;
  anchor?: 'start' | 'end' | 'middle';
  dx?: number;
  dy?: number;
  pill?: 'horiz' | 'vert' | 'diag';
}

// Styled 1:1 after TripView screenshot 2 dark schematic Sydney Rail & Metro map
const NODES: NodeDef[] = [
  { match: 'Hornsby', label: 'Hornsby', x: 78, y: 42, anchor: 'start', dx: 12, dy: 4 },
  { match: 'Turramurra', label: 'Turramurra', x: 78, y: 80, anchor: 'start', dx: 12, dy: 4 },
  { match: 'Pymble', label: 'Pymble', x: 78, y: 112, anchor: 'start', dx: 12, dy: 4 },
  { match: 'Gordon', label: 'Gordon', x: 78, y: 146, anchor: 'start', dx: 12, dy: 4 },
  { match: 'Killara', label: 'Killara', x: 78, y: 178, anchor: 'start', dx: 12, dy: 4 },
  { match: 'Lindfield', label: 'Lindfield', x: 78, y: 210, anchor: 'start', dx: 12, dy: 4 },
  { match: 'Chatswood', label: 'Chatswood', x: 96, y: 250, anchor: 'start', dx: 16, dy: 4, pill: 'horiz' },
  { match: 'St Leonards', label: 'St Leonards', x: 114, y: 292, anchor: 'start', dx: 16, dy: 4 },
  { match: 'Wollstonecraft', label: 'Wollstonecraft', x: 132, y: 326, anchor: 'start', dx: 14, dy: 4 },
  { match: 'North Sydney', label: 'North Sydney', x: 152, y: 364, anchor: 'start', dx: 14, dy: 4 },
  { match: 'Milsons Point', label: 'Milsons Point', x: 172, y: 400, anchor: 'start', dx: 14, dy: 4 },
  { match: 'Barangaroo', label: 'Barangaroo', x: 146, y: 446, anchor: 'end', dx: -12, dy: 4 },
  { match: 'Circular Quay', label: 'Circular Quay', x: 262, y: 432, anchor: 'middle', dx: 0, dy: -22, pill: 'vert' },
  { match: 'Wynyard', label: 'Wynyard', x: 204, y: 486, anchor: 'end', dx: -32, dy: 4, pill: 'horiz' },
  { match: 'Martin Place', label: 'Martin Place', x: 258, y: 492, anchor: 'start', dx: 18, dy: 4, pill: 'horiz' },
  { match: 'Town Hall', label: 'Town Hall', x: 204, y: 540, anchor: 'end', dx: -36, dy: 4, pill: 'horiz' },
  { match: 'Gadigal', label: 'Gadigal', x: 258, y: 536, anchor: 'start', dx: 12, dy: 4 },
  { match: 'Museum', label: 'Museum', x: 262, y: 590, anchor: 'middle', dx: 0, dy: 28, pill: 'vert' },
  { match: 'Central', label: 'Central', x: 186, y: 618, anchor: 'end', dx: -24, dy: 4, pill: 'diag' },
  { match: 'Redfern', label: 'Redfern', x: 142, y: 662, anchor: 'end', dx: -20, dy: 4 },
  { match: 'Waterloo', label: 'Waterloo', x: 200, y: 686, anchor: 'start', dx: 12, dy: 4 },
  { match: 'Sydenham', label: 'Sydenham', x: 186, y: 734, anchor: 'start', dx: 14, dy: 4 },
];

export const SchematicRailMap: React.FC<SchematicRailMapProps> = ({
  stations,
  onPickStation,
  selectedOriginId,
}) => {
  const matched = useMemo(() => {
    return NODES.map((node) => {
      const stop = stations.find((s) =>
        s.shortName.toLowerCase().includes(node.match.toLowerCase()) ||
        s.name.toLowerCase().includes(node.match.toLowerCase())
      );
      return { node, stop };
    });
  }, [stations]);

  return (
    <div className="w-full h-full bg-[#161618] overflow-auto tv-scroll relative flex items-start justify-center pb-24">
      <svg
        viewBox="0 0 375 780"
        className="w-full max-w-[390px] h-auto select-none"
        role="img"
        aria-label="Sydney Trains and Metro Schematic Map"
      >
        {/* Metro M1 (Teal #009B77) */}
        <path
          d="M 88 250 L 146 446 L 146 462 L 258 462 L 258 552 L 200 622 L 200 734"
          fill="none"
          stroke="#009B77"
          strokeWidth="10"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {/* T1 North Shore (Yellow #F99D1C) */}
        <path
          d="M 78 42 L 78 210 L 172 400 L 194 456 L 194 610 L 128 676 L 52 742"
          fill="none"
          stroke="#F99D1C"
          strokeWidth="10"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {/* T9 Northern (Red #D11F2F) */}
        <path
          d="M 66 250 L 160 400 L 182 456 L 182 604 L 116 668 L 40 734"
          fill="none"
          stroke="#D11F2F"
          strokeWidth="9"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {/* T2 Inner West / City Circle (Light Blue #0098CD) */}
        <path
          d="M 206 600 L 206 432 Q 206 418 222 418 L 314 418 Q 330 418 330 434 L 330 574 Q 330 590 314 590 L 222 590 Q 206 590 206 604"
          fill="none"
          stroke="#0098CD"
          strokeWidth="8.5"
          strokeLinejoin="round"
        />
        {/* T8 Airport & South (Green #00954C) */}
        <path
          d="M 186 734 L 186 616 L 218 578 L 314 578 Q 318 578 318 570 L 318 438 Q 318 430 310 430 L 222 430 Q 218 430 218 438 L 218 552"
          fill="none"
          stroke="#00954C"
          strokeWidth="8.5"
          strokeLinejoin="round"
        />
        {/* T3 Orange inner loop */}
        <path
          d="M 228 566 L 306 566 L 306 442 L 228 442 Z"
          fill="none"
          stroke="#F37021"
          strokeWidth="7"
          strokeLinejoin="round"
        />
        {/* T4 Eastern Suburbs & Illawarra (Blue #005AA3) */}
        <path
          d="M 368 492 L 258 492 L 244 492 L 244 540 L 186 618 L 154 662 L 154 744"
          fill="none"
          stroke="#005AA3"
          strokeWidth="8.5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Interactive Station Pills & Labels */}
        {matched.map(({ node, stop }) => {
          const isOrigin = stop && selectedOriginId === stop.id;
          const canTap = Boolean(stop);
          return (
            <g
              key={node.match}
              transform={`translate(${node.x}, ${node.y})`}
              onClick={() => stop && onPickStation(stop)}
              style={{ cursor: canTap ? 'pointer' : 'default' }}
            >
              {node.pill === 'horiz' ? (
                <rect
                  x="-26"
                  y="-7"
                  width="52"
                  height="14"
                  rx="7"
                  fill={isOrigin ? '#0A84FF' : '#FFFFFF'}
                  stroke="#161618"
                  strokeWidth="2.5"
                />
              ) : node.pill === 'vert' ? (
                <rect
                  x="-7"
                  y="-18"
                  width="14"
                  height="36"
                  rx="7"
                  fill={isOrigin ? '#0A84FF' : '#FFFFFF'}
                  stroke="#161618"
                  strokeWidth="2.5"
                />
              ) : node.pill === 'diag' ? (
                <rect
                  x="-26"
                  y="-8"
                  width="52"
                  height="16"
                  rx="8"
                  transform="rotate(42)"
                  fill={isOrigin ? '#0A84FF' : '#FFFFFF'}
                  stroke="#161618"
                  strokeWidth="2.5"
                />
              ) : (
                <circle
                  r={isOrigin ? 9 : 7}
                  fill={isOrigin ? '#0A84FF' : '#FFFFFF'}
                  stroke="#161618"
                  strokeWidth="2.5"
                />
              )}
              <text
                x={node.dx ?? 12}
                y={node.dy ?? 4}
                textAnchor={node.anchor ?? 'start'}
                fill="#F5F5F7"
                fontSize="12"
                fontWeight={node.pill ? '700' : '500'}
                style={{
                  paintOrder: 'stroke',
                  stroke: '#161618',
                  strokeWidth: 4,
                  strokeLinejoin: 'round',
                }}
              >
                {node.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

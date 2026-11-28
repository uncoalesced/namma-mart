// Engineered by uncoalesced
import React from 'react';
import { PALETTE_HEX } from '../types/contracts';

interface MosaicMarkProps {
  size?: number;
  className?: string;
}

type CellShape = 'circle' | 'square';

interface MosaicCell {
  row: number;
  col: number;
  shape: CellShape;
  color: string;
}

const MOSAIC_CELLS: MosaicCell[] = [
  { row: 1, col: 2, shape: 'circle', color: PALETTE_HEX.forest },
  { row: 1, col: 3, shape: 'square', color: PALETTE_HEX.parchment },
  { row: 1, col: 4, shape: 'circle', color: PALETTE_HEX.terracotta },
  { row: 1, col: 5, shape: 'square', color: PALETTE_HEX.forest },
  { row: 1, col: 6, shape: 'circle', color: PALETTE_HEX.parchment },

  { row: 2, col: 1, shape: 'square', color: PALETTE_HEX.forest },
  { row: 2, col: 2, shape: 'circle', color: PALETTE_HEX.parchment },
  { row: 2, col: 3, shape: 'circle', color: PALETTE_HEX.terracotta },
  { row: 2, col: 4, shape: 'square', color: PALETTE_HEX.parchment },
  { row: 2, col: 5, shape: 'circle', color: PALETTE_HEX.oxblood },
  { row: 2, col: 6, shape: 'square', color: PALETTE_HEX.forest },
  { row: 2, col: 7, shape: 'circle', color: PALETTE_HEX.terracotta },

  { row: 3, col: 1, shape: 'circle', color: PALETTE_HEX.parchment },
  { row: 3, col: 2, shape: 'square', color: PALETTE_HEX.terracotta },
  { row: 3, col: 3, shape: 'circle', color: PALETTE_HEX.forest },
  { row: 3, col: 4, shape: 'square', color: PALETTE_HEX.parchment },
  { row: 3, col: 5, shape: 'circle', color: PALETTE_HEX.terracotta },
  { row: 3, col: 6, shape: 'circle', color: PALETTE_HEX.parchment },
  { row: 3, col: 7, shape: 'square', color: PALETTE_HEX.oxblood },

  { row: 4, col: 1, shape: 'square', color: PALETTE_HEX.oxblood },
  { row: 4, col: 2, shape: 'circle', color: PALETTE_HEX.parchment },
  { row: 4, col: 3, shape: 'square', color: PALETTE_HEX.terracotta },
  // Center cell (4, 4) is intentionally empty per MOSAIC_SYSTEM.md
  { row: 4, col: 5, shape: 'square', color: PALETTE_HEX.forest },
  { row: 4, col: 6, shape: 'circle', color: PALETTE_HEX.parchment },
  { row: 4, col: 7, shape: 'circle', color: PALETTE_HEX.terracotta },

  { row: 5, col: 1, shape: 'circle', color: PALETTE_HEX.forest },
  { row: 5, col: 2, shape: 'square', color: PALETTE_HEX.parchment },
  { row: 5, col: 3, shape: 'circle', color: PALETTE_HEX.oxblood },
  { row: 5, col: 4, shape: 'square', color: PALETTE_HEX.forest },
  { row: 5, col: 5, shape: 'circle', color: PALETTE_HEX.parchment },
  { row: 5, col: 6, shape: 'square', color: PALETTE_HEX.terracotta },
  { row: 5, col: 7, shape: 'circle', color: PALETTE_HEX.forest },

  { row: 6, col: 1, shape: 'square', color: PALETTE_HEX.terracotta },
  { row: 6, col: 2, shape: 'circle', color: PALETTE_HEX.forest },
  { row: 6, col: 3, shape: 'circle', color: PALETTE_HEX.parchment },
  { row: 6, col: 4, shape: 'square', color: PALETTE_HEX.terracotta },
  { row: 6, col: 5, shape: 'circle', color: PALETTE_HEX.parchment },
  { row: 6, col: 6, shape: 'square', color: PALETTE_HEX.oxblood },
  { row: 6, col: 7, shape: 'circle', color: PALETTE_HEX.parchment },

  { row: 7, col: 2, shape: 'circle', color: PALETTE_HEX.parchment },
  { row: 7, col: 3, shape: 'square', color: PALETTE_HEX.oxblood },
  { row: 7, col: 4, shape: 'circle', color: PALETTE_HEX.forest },
  { row: 7, col: 5, shape: 'square', color: PALETTE_HEX.parchment },
  { row: 7, col: 6, shape: 'circle', color: PALETTE_HEX.terracotta },
];

export const MosaicMark: React.FC<MosaicMarkProps> = ({ size = 40, className }) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 900 900"
      width={size}
      height={size}
      className={className}
      aria-label="Namma Mart Mosaic Mark"
      role="img"
    >
      <rect width="900" height="900" rx="160" fill={PALETTE_HEX.midnight} />
      {MOSAIC_CELLS.map((cell) => {
        const cx = cell.col * 100 + 50;
        const cy = cell.row * 100 + 50;
        if (cell.shape === 'circle') {
          return (
            <circle
              key={`${cell.row}-${cell.col}`}
              cx={cx}
              cy={cy}
              r={31}
              fill={cell.color}
            />
          );
        }
        return (
          <rect
            key={`${cell.row}-${cell.col}`}
            x={cell.col * 100 + 17}
            y={cell.row * 100 + 17}
            width={66}
            height={66}
            rx={8}
            fill={cell.color}
          />
        );
      })}
    </svg>
  );
};

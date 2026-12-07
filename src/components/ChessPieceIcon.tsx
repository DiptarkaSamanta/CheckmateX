import React from 'react';
import { COLOR_THEMES, ColorId, PieceType } from '../game/chessdokuLogic';

interface ChessPieceIconProps {
  type: PieceType;
  color: ColorId;
  size?: number;
  className?: string;
}

/**
 * High-detail Staunton side-view chess piece silhouettes with crisp white sticker outlines
 * and interior collar/crown/mane accent lines.
 */
export const ChessPieceIcon: React.FC<ChessPieceIconProps> = ({
  type,
  color,
  size = 44,
  className = '',
}) => {
  const theme = COLOR_THEMES[color];

  const renderPiece = () => {
    switch (type) {
      case 'pawn':
        return (
          <g>
            {/* Outer white sticker silhouette */}
            <path
              d="M24 7a7.5 7.5 0 0 1 4.6 13.4c2.1 1 3.4 2.4 3.4 4.1 0 1.4-.9 2.6-2.3 3.3 1.4 3.4 2.8 6.2 4.8 8.2H36a2 2 0 0 1 2 2v3.5a1.5 1.5 0 0 1-1.5 1.5h-25A1.5 1.5 0 0 1 10 41.5V38a2 2 0 0 1 2-2h1.5c2-2 3.4-4.8 4.8-8.2-1.4-.7-2.3-1.9-2.3-3.3 0-1.7 1.3-3.1 3.4-4.1A7.5 7.5 0 0 1 24 7z"
              fill={theme.tileHex}
              stroke="#FFFFFF"
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            {/* Staunton side-view collar & base rings */}
            <path
              d="M18.5 24.5h11M14.5 36.5h19M12.5 40h23"
              stroke="#FFFFFF"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </g>
        );

      case 'rook':
        return (
          <g>
            <path
              d="M13 9h4.5v4.5h4V9h5v4.5h4V9H35v8.5l-3 3v12.5l3.5 3.5H37a1.5 1.5 0 0 1 1.5 1.5v3.5A1.5 1.5 0 0 1 37 43H11a1.5 1.5 0 0 1-1.5-1.5V38a1.5 1.5 0 0 1 1.5-1.5h1.5L16 33V20.5l-3-3V9z"
              fill={theme.tileHex}
              stroke="#FFFFFF"
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            {/* Side-view turret neck & base moldings */}
            <path
              d="M16 20.5h16M16 33h16M12.5 37.5h23"
              stroke="#FFFFFF"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </g>
        );

      case 'knight':
        return (
          <g>
            {/* Tournament Staunton Horse Head, Twin Ears, Sculpted Muzzle & Arched Mane */}
            <path
              d="M14 36c.4-5 2.4-9.5 6-12.5-2 .6-4.4 1.2-6.5 1-1.6-.2-2.6-1.4-2-2.6l3.2-.8c-1.8-.3-3.2-1.4-3-3 .2-1.8 2.2-3.4 4.8-5.2 2-1.4 3.5-3 4.5-5.2L22.8 5l1.6 3.6 2.4-2.2 1.2 3.6c6.8 2.6 9.8 11.4 5.6 26H36a2 2 0 0 1 2 2v3.5A1.5 1.5 0 0 1 36.5 43h-25A1.5 1.5 0 0 1 10 41.5V38a2 2 0 0 1 2-2h2z"
              fill={theme.tileHex}
              stroke="#FFFFFF"
              strokeWidth="3.1"
              strokeLinejoin="round"
            />
            {/* Expressive horse eye & flared nostril */}
            <circle cx="20.2" cy="14.2" r="1.65" fill="#FFFFFF" />
            <circle cx="14.4" cy="18.6" r="1.05" fill="#FFFFFF" />
            {/* Flowing mane contour, cheek curve & Staunton base pedestal rings */}
            <path
              d="M28.2 12.2c4.2 3.6 5.2 10.8 2.2 19.8M20 23.5c2.2-1.2 3.8-3.2 4.2-5.5M14 36.5h20M12.5 40h23"
              stroke="#FFFFFF"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </g>
        );

      case 'bishop':
        return (
          <g>
            <path
              d="M24 5.5a2.8 2.8 0 0 1 2.8 2.8c0 .9-.4 1.7-1.1 2.2 4.5 2.6 7.3 7.6 6.8 13.2-.4 4.2-2.2 7.2-3.5 9.3l3.5 3.5H35a2 2 0 0 1 2 2v3A1.5 1.5 0 0 1 35.5 43h-23A1.5 1.5 0 0 1 11 41.5v-3a2 2 0 0 1 2-2h2.5L19 33c-1.3-2.1-3.1-5.1-3.5-9.3-.5-5.6 2.3-10.6 6.8-13.2-.7-.5-1.1-1.3-1.1-2.2A2.8 2.8 0 0 1 24 5.5z"
              fill={theme.tileHex}
              stroke="#FFFFFF"
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            {/* Side-view Miter Slot & Collar */}
            <path
              d="M26.5 15.5l-5 5M21.5 15.5l5 5M17.5 31.5h13M14 36.5h20"
              stroke="#FFFFFF"
              strokeWidth="2.1"
              strokeLinecap="round"
            />
          </g>
        );

      case 'queen':
        return (
          <g>
            <path
              d="M24 7.5l4.5 9.5 6.5-7-2.5 17 2.5 6 2 3.5a1.5 1.5 0 0 1 1 1.4v3.6A1.5 1.5 0 0 1 36.5 43h-25A1.5 1.5 0 0 1 10 41.5v-3.6a1.5 1.5 0 0 1 1-1.4l2-3.5 2.5-6-2.5-17 6.5 7 4.5-9.5z"
              fill={theme.tileHex}
              stroke="#FFFFFF"
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            {/* Coronet pearls & side-view waist bands */}
            <circle cx="13" cy="8.5" r="2" fill="#FFFFFF" />
            <circle cx="24" cy="6" r="2.2" fill="#FFFFFF" />
            <circle cx="35" cy="8.5" r="2" fill="#FFFFFF" />
            <path
              d="M16 28h16M15 33h18M12.5 37.5h23"
              stroke="#FFFFFF"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </g>
        );

      case 'king':
        return (
          <g>
            {/* Sovereign Cross */}
            <path
              d="M24 4.5v7M20.5 8h7"
              stroke="#FFFFFF"
              strokeWidth="3.6"
              strokeLinecap="round"
            />
            <path
              d="M14 16c2.8-3.8 7.2-4.2 10-1.2 2.8-3 7.2-2.6 10 1.2l-2.5 16.5 3.5 4H36a1.5 1.5 0 0 1 1.5 1.5v3.5A1.5 1.5 0 0 1 36 43H12a1.5 1.5 0 0 1-1.5-1.5V38A1.5 1.5 0 0 1 12 36.5h1l3.5-4L14 16z"
              fill={theme.tileHex}
              stroke="#FFFFFF"
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            {/* Royal crown band & pedestal moldings */}
            <path
              d="M16 23h16M16.5 32.5h15M13 36.5h22"
              stroke="#FFFFFF"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </g>
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      className={`drop-shadow-[0_2px_3px_rgba(15,23,42,0.35)] select-none ${className}`}
      aria-label={`${theme.name} ${type}`}
    >
      {renderPiece()}
    </svg>
  );
};

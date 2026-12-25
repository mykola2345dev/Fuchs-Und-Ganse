import React from 'react';

interface PieceEmblemProps {
  type: 'fox' | 'goose';
  size?: number;
  className?: string;
}

export const PieceEmblem: React.FC<PieceEmblemProps> = ({
  type,
  size = 24,
  className = '',
}) => {
  if (type === 'fox') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        className={className}
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="miniFoxWood" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#9E2522" />
            <stop offset="65%" stopColor="#540F0E" />
            <stop offset="100%" stopColor="#260606" />
          </radialGradient>
        </defs>
        <circle
          cx="24"
          cy="24"
          r="21"
          fill="url(#miniFoxWood)"
          stroke="#D7AE62"
          strokeWidth="2.2"
        />
        <circle
          cx="24"
          cy="24"
          r="17"
          fill="none"
          stroke="#F2CF88"
          strokeOpacity="0.32"
          strokeWidth="0.9"
        />
        {/* Carved heraldic fox head */}
        <path
          d="M14.5 13 L19.8 18.2 L24 17.5 L28.2 18.2 L33.5 13 L34.2 22.8 L28.8 30.8 L24 35 L19.2 30.8 L13.8 22.8 Z"
          fill="#EBC781"
          stroke="#2A0706"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        {/* Inner cheek & forehead carving */}
        <path
          d="M16.2 15.8 L18.5 19.6 M31.8 15.8 L29.5 19.6 M20.5 23.2 L22 24.4 M27.5 23.2 L26 24.4"
          stroke="#4A0D0C"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <circle cx="24" cy="33.2" r="1.7" fill="#2A0706" />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="miniGooseWood" cx="35%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#FBF3E2" />
          <stop offset="65%" stopColor="#E4CEAA" />
          <stop offset="100%" stopColor="#B8996D" />
        </radialGradient>
      </defs>
      <circle
        cx="24"
        cy="24"
        r="21"
        fill="url(#miniGooseWood)"
        stroke="#704B27"
        strokeWidth="2.2"
      />
      <circle
        cx="24"
        cy="24"
        r="17"
        fill="none"
        stroke="#8C6239"
        strokeOpacity="0.35"
        strokeWidth="0.9"
      />
      {/* Carved medieval goose profile */}
      <path
        d="M27.8 13.5 C25.2 13.5 23.7 15.4 23.7 17.8 C23.7 20.5 24.6 22.2 23.2 24.2 C21.5 24.2 17.5 24.8 14.5 27.6 C16.3 31.2 20.4 33.4 25.5 33.4 C30.4 33.4 33.6 30.8 34.2 27.4 C31.5 27.2 29.2 26.2 28.4 24.4 C27.4 22.2 27.4 19.6 28.2 18.2 L32.2 17.2 L29.2 15.4 C29.1 14.2 28.6 13.5 27.8 13.5 Z"
        fill="#623C1E"
      />
      {/* Wing inlay detail */}
      <path
        d="M19.5 28.6 C22.5 27.5 26.5 27.8 29.6 29.5"
        fill="none"
        stroke="#F6E9D0"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  );
};

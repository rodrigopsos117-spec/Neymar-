import React, { useState } from 'react';
import { Club } from '../engine/types';

interface ClubCrestProps {
  club?: Pick<Club, 'shortName' | 'primaryColor' | 'secondaryColor' | 'crestStyle' | 'name'>;
  size?: number;
  className?: string;
}

// Emblemas geométricos originais em SVG (100% livres de marcas comerciais registadas)
export const ClubCrest: React.FC<ClubCrestProps> = ({ club, size = 32, className = '' }) => {
  if (!club) {
    return (
      <div
        className={`inline-flex items-center justify-center rounded-md bg-slate-800 text-slate-400 font-display font-bold text-xs shrink-0 ${className}`}
        style={{ width: size, height: size }}
      >
        —
      </div>
    );
  }

  const p = club.primaryColor;
  const s = club.secondaryColor;
  const label = club.shortName.slice(0, 3);
  const textFill =
    s === '#FFFFFF' || s === '#F8FAFC' || s === '#E2E8F0' || s === '#FDE68A' ? s : '#F8FAFC';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      className={`shrink-0 ${className}`}
      role="img"
      aria-label={`Emblema de ${club.name}`}
    >
      {club.crestStyle === 'circle' ? (
        <>
          <circle cx="20" cy="20" r="17" fill={p} stroke={s} strokeWidth="2.2" />
          <path d="M5 20 H35" stroke={s} strokeOpacity="0.28" strokeWidth="4" />
        </>
      ) : club.crestStyle === 'diamond' ? (
        <>
          <polygon points="20,2 37,20 20,38 3,20" fill={p} stroke={s} strokeWidth="2.2" />
          <polygon points="20,8 31,20 20,32 9,20" fill="none" stroke={s} strokeOpacity="0.3" strokeWidth="1.2" />
        </>
      ) : club.crestStyle === 'banner' ? (
        <>
          <path d="M6 5 H34 V26 L20 37 L6 26 Z" fill={p} stroke={s} strokeWidth="2.2" />
          <rect x="6" y="13" width="28" height="4" fill={s} fillOpacity="0.25" />
        </>
      ) : (
        <>
          <path d="M7 5 H33 V20 C33 29 26 34 20 37 C14 34 7 29 7 20 Z" fill={p} stroke={s} strokeWidth="2.2" />
          <path d="M20 6 V35" stroke={s} strokeOpacity="0.22" strokeWidth="2.5" />
        </>
      )}
      <text
        x="20"
        y="24"
        textAnchor="middle"
        fill={textFill}
        fontSize="10.5"
        fontWeight="700"
        fontFamily="Barlow Condensed, sans-serif"
        letterSpacing="0.5"
      >
        {label}
      </text>
    </svg>
  );
};

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({ src, alt, className = '', fallbackTitle }) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-[#13202c] via-[#0f1922] to-[#0a1218] text-slate-400 text-xs font-medium ${className}`}
      >
        {fallbackTitle ?? alt}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

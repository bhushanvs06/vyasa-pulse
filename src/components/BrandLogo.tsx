import React from 'react';

export const BrandLogo: React.FC<{ size?: number; className?: string }> = ({
  size = 40,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`shrink-0 shadow-sm ${className}`}
    aria-label="VyasaPulse logo"
  >
    <defs>
      <linearGradient id="vyasa-brand-grad" x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#4F46E5" />
        <stop offset="55%" stopColor="#7C3AED" />
        <stop offset="100%" stopColor="#06B6D4" />
      </linearGradient>
      <linearGradient id="vyasa-brand-shine" x1="12" y1="8" x2="48" y2="44" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.28" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
    </defs>
    <rect x="2" y="2" width="60" height="60" rx="16" fill="url(#vyasa-brand-grad)" />
    <rect x="2" y="2" width="60" height="60" rx="16" fill="url(#vyasa-brand-shine)" />
    <path
      d="M15 21L26.5 44L32 33L37.5 44L49 21"
      stroke="#FFFFFF"
      strokeWidth="4.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="32" cy="17.5" r="3.5" fill="#A5F3FC" />
  </svg>
);

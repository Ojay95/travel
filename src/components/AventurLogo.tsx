"use client";

import React from 'react';

interface AventurLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  light?: boolean;
  onlyIcon?: boolean;
}

export default function AventurLogo({
  className = "",
  size = 'md',
  showTagline = true,
  light = false,
  onlyIcon = false
}: AventurLogoProps) {
  const gradId = `aventtur-grad-${size}-${light ? 'light' : 'dark'}`;

  const dimensions = {
    sm: {
      icon: 'w-9 h-9',
      aHeight: 'h-[21px]',
      wordText: 'text-[22px]',
      taglineText: 'text-[7.5px] tracking-[0.21em]',
      gap: 'gap-2.5',
      taglineMt: 'mt-0.5'
    },
    md: {
      icon: 'w-12 h-12',
      aHeight: 'h-[28px]',
      wordText: 'text-[30px]',
      taglineText: 'text-[9.5px] tracking-[0.23em]',
      gap: 'gap-3',
      taglineMt: 'mt-1'
    },
    lg: {
      icon: 'w-16 h-16',
      aHeight: 'h-[38px]',
      wordText: 'text-[40px]',
      taglineText: 'text-[12px] tracking-[0.25em]',
      gap: 'gap-4',
      taglineMt: 'mt-1.5'
    }
  }[size];

  const iconSvg = (
    <svg
      viewBox="0 0 100 100"
      className={`${dimensions.icon} flex-shrink-0 drop-shadow-xs`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="12" y1="92" x2="88" y2="8" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0044E5" />
          <stop offset="55%" stopColor="#0062FF" />
          <stop offset="100%" stopColor="#1A78FF" />
        </linearGradient>
      </defs>

      {/* Rounded square icon background */}
      <rect width="100" height="100" rx="23" fill={`url(#${gradId})`} />

      {/* Outer sweeping flight-path loop forming an A-arch and bottom crescent tail */}
      <path
        d="M 19 81.5 C 45 83.5 71 75 71 57.5 C 71 42.5 54 19 42.5 19 C 31.5 19 18 41.5 18.5 59.5 C 19 69.5 26 73 34 68 C 39 64.5 43.5 58.5 47 54"
        stroke="white"
        strokeWidth="6.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      {/* Tapered crescent accent along bottom-right to bottom-left */}
      <path
        d="M 67.5 64 C 62 76 41 82.5 18 81.5 C 39 79.5 57 73 63.5 63.5 Z"
        fill="white"
      />

      {/* Mountain peaks nestled inside the arch */}
      <path
        d="M 33.5 62 L 40 52 L 43 56.5 L 47.5 46 L 54.5 60 L 44.5 58 Z"
        fill="white"
        stroke="white"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />

      {/* Dynamic contrail arc rising toward airplane */}
      <path
        d="M 52 57 Q 63 45 73 31.5"
        stroke="white"
        strokeWidth="2.8"
        strokeLinecap="round"
        fill="none"
      />

      {/* Airplane silhouette pointing up-right */}
      <path
        d="M 79.5 22.5 L 74.5 28.5 L 77.2 35.8 L 75 37.5 L 70.8 31.5 L 67 34 L 66.8 37.5 L 65 38.8 L 63.8 34.8 L 60.2 33.5 L 61.5 31.8 L 64.8 31.8 L 67.5 28 L 61.5 23.8 L 63.2 21.8 L 70.6 24.5 L 76.5 20 C 78.2 18.8 80.8 20.8 79.5 22.5 Z"
        fill="white"
      />
    </svg>
  );

  if (onlyIcon) {
    return iconSvg;
  }

  const primaryTextColor = light ? '#FFFFFF' : '#08142E';
  const accentBlueColor = light ? '#3B82F6' : '#0062FF';
  const taglineTextColor = light ? '#CBD5E1' : '#08142E';
  const taglineAccentColor = light ? '#60A5FA' : '#0062FF';

  return (
    <div
      className={`inline-flex items-center ${dimensions.gap} select-none ${className}`}
      aria-label="Aventtur — Dream it. Aventtur plans it."
    >
      {iconSvg}

      <div className="flex flex-col leading-none">
        {/* Custom "Aventtur" wordmark with vector A + blue inner chevron */}
        <div className="flex items-baseline">
          <svg
            viewBox="0 0 36 34"
            className={`${dimensions.aHeight} w-auto mr-[1px] self-baseline translate-y-[0.5px]`}
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            {/* Outer bold A arch */}
            <path
              d="M 3.2 32.5 L 14.3 4.5 C 15.6 1.4 20.4 1.4 21.7 4.5 L 32.8 32.5 L 26.2 32.5 L 18 10.6 L 9.8 32.5 Z"
              fill={primaryTextColor}
            />
            {/* Inner bright blue chevron / mountain A caret */}
            <path
              d="M 11.4 32.5 L 16.5 20.2 C 17.2 18.5 18.8 18.5 19.5 20.2 L 24.6 32.5 L 20.4 32.5 L 18 26.2 L 15.6 32.5 Z"
              fill={accentBlueColor}
            />
          </svg>
          <span
            style={{ color: primaryTextColor }}
            className={`${dimensions.wordText} font-display font-extrabold tracking-[-0.025em] leading-none`}
          >
            venttur
          </span>
        </div>

        {/* Tagline */}
        {showTagline && (
          <div
            className={`${dimensions.taglineText} ${dimensions.taglineMt} font-sans font-semibold uppercase leading-none whitespace-nowrap`}
            style={{ color: taglineTextColor }}
          >
            DREAM IT.{' '}
            <span style={{ color: taglineAccentColor }} className="font-bold">
              AVENTTUR
            </span>{' '}
            PLANS IT.
          </div>
        )}
      </div>
    </div>
  );
}

import React from 'react';
import fs from 'node:fs';
import { ImageResponse } from 'next/og';

let cachedEmailLogoBuffer: Buffer | null = null;

function loadLocalFont(filePath: string): Buffer | null {
  try {
    if (fs.existsSync(filePath)) {
      return fs.readFileSync(filePath);
    }
  } catch {
    // fallback gracefully
  }
  return null;
}

/**
 * Renders the light-wordmark Aventtur footer logo (blue rounded-square emblem +
 * custom white/blue "Aventtur" wordmark + "DREAM IT. AVENTTUR PLANS IT." tagline)
 * as a 2x Retina PNG Buffer for inline CID embedding inside dark-navy email headers.
 */
export async function getAventturEmailLogoBuffer(): Promise<Buffer> {
  if (cachedEmailLogoBuffer) {
    return cachedEmailLogoBuffer;
  }

  const boldFont = loadLocalFont('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf');
  const regularFont = loadLocalFont('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf');

  const fonts: { name: string; data: Buffer; weight: 400 | 700; style: 'normal' }[] = [];
  if (boldFont) {
    fonts.push({ name: 'AventturSans', data: boldFont, weight: 700, style: 'normal' });
  }
  if (regularFont) {
    fonts.push({ name: 'AventturSans', data: regularFont, weight: 400, style: 'normal' });
  }

  const fontFamily = fonts.length > 0 ? 'AventturSans' : 'sans-serif';

  const response = new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          backgroundColor: '#08142e',
          padding: '4px 6px',
          gap: '14px',
          fontFamily,
        }}
      >
        {/* Rounded square blue emblem */}
        <div
          style={{
            width: '82px',
            height: '82px',
            borderRadius: '19px',
            background: 'linear-gradient(135deg, #0044E5 0%, #0062FF 55%, #1A78FF 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <svg width="82" height="82" viewBox="0 0 100 100" fill="none">
            <path
              d="M 19 81.5 C 45 83.5 71 75 71 57.5 C 71 42.5 54 19 42.5 19 C 31.5 19 18 41.5 18.5 59.5 C 19 69.5 26 73 34 68 C 39 64.5 43.5 58.5 47 54"
              stroke="white"
              strokeWidth="6.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <path
              d="M 67.5 64 C 62 76 41 82.5 18 81.5 C 39 79.5 57 73 63.5 63.5 Z"
              fill="white"
            />
            <path
              d="M 33.5 62 L 40 52 L 43 56.5 L 47.5 46 L 54.5 60 L 44.5 58 Z"
              fill="white"
              stroke="white"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            <path
              d="M 52 57 Q 63 45 73 31.5"
              stroke="white"
              strokeWidth="2.8"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M 79.5 22.5 L 74.5 28.5 L 77.2 35.8 L 75 37.5 L 70.8 31.5 L 67 34 L 66.8 37.5 L 65 38.8 L 63.8 34.8 L 60.2 33.5 L 61.5 31.8 L 64.8 31.8 L 67.5 28 L 61.5 23.8 L 63.2 21.8 L 70.6 24.5 L 76.5 20 C 78.2 18.8 80.8 20.8 79.5 22.5 Z"
              fill="white"
            />
          </svg>
        </div>

        {/* Light Wordmark + Tagline matching footer */}
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'flex-end' }}>
            <svg width="45" height="43" viewBox="0 0 36 34" fill="none" style={{ marginRight: '1px' }}>
              <path
                d="M 3.2 32.5 L 14.3 4.5 C 15.6 1.4 20.4 1.4 21.7 4.5 L 32.8 32.5 L 26.2 32.5 L 18 10.6 L 9.8 32.5 Z"
                fill="#FFFFFF"
              />
              <path
                d="M 11.4 32.5 L 16.5 20.2 C 17.2 18.5 18.8 18.5 19.5 20.2 L 24.6 32.5 L 20.4 32.5 L 18 26.2 L 15.6 32.5 Z"
                fill="#3B82F6"
              />
            </svg>
            <span
              style={{
                color: '#FFFFFF',
                fontSize: '49px',
                fontWeight: 700,
                letterSpacing: '-0.03em',
                lineHeight: 0.9,
              }}
            >
              venttur
            </span>
          </div>

          <div
            style={{
              display: 'flex',
              marginTop: '7px',
              fontSize: '11.5px',
              fontWeight: 700,
              letterSpacing: '0.18em',
              color: '#CBD5E1',
              textTransform: 'uppercase',
            }}
          >
            <span>DREAM IT.&nbsp;</span>
            <span style={{ color: '#60A5FA' }}>AVENTTUR</span>
            <span>&nbsp;PLANS IT.</span>
          </div>
        </div>
      </div>
    ),
    {
      width: 416,
      height: 94,
      fonts: fonts.length > 0 ? fonts : undefined,
    }
  );

  const arrayBuffer = await response.arrayBuffer();
  cachedEmailLogoBuffer = Buffer.from(arrayBuffer);
  return cachedEmailLogoBuffer;
}

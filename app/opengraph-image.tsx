import { ImageResponse } from 'next/og';

export const runtime = 'nodejs';
export const alt = 'Aventtur: AI Trip Planner and Itinerary Generator';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          padding: '72px',
          background: 'linear-gradient(135deg, #08142E 0%, #0F172A 58%, #1E3A8A 100%)',
          color: '#FFFFFF',
          fontFamily: 'sans-serif',
          textAlign: 'center',
          gap: '32px',
        }}
      >
        {/* Brand Emblem & Wordmark */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
          <div
            style={{
              width: '88px',
              height: '88px',
              borderRadius: '22px',
              background: 'linear-gradient(135deg, #0044E5 0%, #1A78FF 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '2px solid rgba(255,255,255,0.2)',
            }}
          >
            <svg width="56" height="56" viewBox="0 0 100 100" fill="none">
              <path
                d="M 19 81.5 C 45 83.5 71 75 71 57.5 C 71 42.5 54 19 42.5 19 C 31.5 19 18 41.5 18.5 59.5 C 19 69.5 26 73 34 68 C 39 64.5 43.5 58.5 47 54"
                stroke="white"
                strokeWidth="6.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path d="M 33.5 62 L 40 52 L 43 56.5 L 47.5 46 L 54.5 60 L 44.5 58 Z" fill="white" />
              <path
                d="M 79.5 22.5 L 74.5 28.5 L 77.2 35.8 L 75 37.5 L 70.8 31.5 L 67 34 L 66.8 37.5 L 65 38.8 L 63.8 34.8 L 60.2 33.5 L 61.5 31.8 L 64.8 31.8 L 67.5 28 L 61.5 23.8 L 63.2 21.8 L 70.6 24.5 L 76.5 20 C 78.2 18.8 80.8 20.8 79.5 22.5 Z"
                fill="white"
              />
            </svg>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
            <span style={{ fontSize: '54px', fontWeight: 800, letterSpacing: '-0.025em' }}>
              Aventtur
            </span>
            <span
              style={{
                fontSize: '16px',
                fontWeight: 700,
                letterSpacing: '0.22em',
                color: '#60A5FA',
              }}
            >
              DREAM IT. AVENTTUR PLANS IT.
            </span>
          </div>
        </div>

        {/* Plain Brand Subtitle */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '14px',
            maxWidth: '880px',
          }}
        >
          <div style={{ fontSize: '36px', fontWeight: 700, color: '#F8FAFC', lineHeight: 1.25 }}>
            AI Trip Planner and Itinerary Generator
          </div>
          <div style={{ fontSize: '22px', color: '#CBD5E1', lineHeight: 1.4 }}>
            Day-by-day itineraries with flight and hotel cost estimates in minutes.
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}

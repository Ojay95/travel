import { ImageResponse } from 'next/og';
import { getDestinationBySlug } from '@/src/lib/seo';

export const runtime = 'nodejs';
export const alt = 'Aventtur Destination Travel Guide';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const dest = getDestinationBySlug(slug);

  const title = dest ? `${dest.name}, ${dest.country}` : 'Aventtur Destination Guide';
  const subtitle = dest
    ? dest.tagline
    : 'Personalized itineraries, flight ranges, and curated hotel tiers.';
  const region = dest ? dest.region.toUpperCase() : 'GLOBAL TRAVEL';
  const season = dest ? dest.bestSeason : 'Year-Round';
  const flightRange = dest
    ? `$${dest.estimatedFlightCost.minPrice}–$${dest.estimatedFlightCost.maxPrice}`
    : 'Custom Estimates';

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 72px',
          background: 'linear-gradient(135deg, #08142E 0%, #0F172A 60%, #1E40AF 100%)',
          color: '#FFFFFF',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div
              style={{
                width: '56px',
                height: '56px',
                borderRadius: '14px',
                background: 'linear-gradient(135deg, #0044E5 0%, #1A78FF 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '28px',
                fontWeight: 800,
              }}
            >
              A
            </div>
            <span style={{ fontSize: '28px', fontWeight: 800 }}>Aventtur Travel Guide</span>
          </div>
          <div
            style={{
              display: 'flex',
              padding: '10px 20px',
              borderRadius: '999px',
              backgroundColor: 'rgba(59, 130, 246, 0.2)',
              border: '1px solid rgba(96, 165, 250, 0.4)',
              color: '#93C5FD',
              fontSize: '18px',
              fontWeight: 700,
            }}
          >
            {region}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px', maxWidth: '980px' }}>
          <div style={{ fontSize: '66px', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.08 }}>
            {title}
          </div>
          <div style={{ fontSize: '26px', color: '#CBD5E1', lineHeight: 1.38 }}>
            {subtitle}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              padding: '16px 24px',
              borderRadius: '16px',
              backgroundColor: 'rgba(255,255,255,0.08)',
              border: '1px solid rgba(255,255,255,0.16)',
            }}
          >
            <span style={{ fontSize: '14px', color: '#93C5FD', fontWeight: 700 }}>BEST SEASON</span>
            <span style={{ fontSize: '20px', fontWeight: 700, marginTop: '4px' }}>{season}</span>
          </div>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              padding: '16px 24px',
              borderRadius: '16px',
              backgroundColor: 'rgba(255,255,255,0.08)',
              border: '1px solid rgba(255,255,255,0.16)',
            }}
          >
            <span style={{ fontSize: '14px', color: '#6EE7B7', fontWeight: 700 }}>EST. FLIGHTS</span>
            <span style={{ fontSize: '20px', fontWeight: 700, marginTop: '4px' }}>{flightRange}</span>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}

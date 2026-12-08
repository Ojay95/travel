export interface EditorialCoverPreset {
  id: string;
  label: string;
  url: string;
  defaultAlt: string;
}

export const EDITORIAL_COVER_PRESETS: EditorialCoverPreset[] = [
  {
    id: 'kyoto',
    label: 'Kyoto, Japan',
    url: '/images/destinations/kyoto-japan.webp',
    defaultAlt: 'Traditional wooden temples and pathways in Kyoto, Japan',
  },
  {
    id: 'santorini',
    label: 'Santorini, Greece',
    url: '/images/destinations/santorini-greece.webp',
    defaultAlt: 'Whitewashed hillside architecture overlooking the caldera in Santorini, Greece',
  },
  {
    id: 'machu-picchu',
    label: 'Machu Picchu, Peru',
    url: '/images/destinations/machu-picchu-peru.webp',
    defaultAlt: 'Stone terraces of Machu Picchu framed by Andean mountain peaks in Peru',
  },
  {
    id: 'petra',
    label: 'Petra, Jordan',
    url: '/images/destinations/petra-jordan.webp',
    defaultAlt: 'Rose-red carved canyon facade in Petra, Jordan',
  },
  {
    id: 'queenstown',
    label: 'Queenstown, New Zealand',
    url: '/images/destinations/queenstown-new-zealand.webp',
    defaultAlt: 'Alpine lake and mountain peaks around Queenstown, New Zealand',
  },
  {
    id: 'serengeti',
    label: 'Serengeti, Tanzania',
    url: '/images/destinations/serengeti-tanzania.webp',
    defaultAlt: 'Golden acacia plains of the Serengeti savannah in Tanzania',
  },
  {
    id: 'guide-1',
    label: 'Editorial Photo 1',
    url: '/images/guides/guide-1.webp',
    defaultAlt: 'Curated editorial travel photography from Aventtur archive',
  },
  {
    id: 'guide-2',
    label: 'Editorial Photo 2',
    url: '/images/guides/guide-2.webp',
    defaultAlt: 'Coastal town vista prepared for Aventtur travel guide',
  },
  {
    id: 'place-1',
    label: 'City Landmark 1',
    url: '/images/places/place-1.webp',
    defaultAlt: 'Historic city landmark and promenade for trip planning',
  },
  {
    id: 'place-2',
    label: 'City Landmark 2',
    url: '/images/places/place-2.webp',
    defaultAlt: 'Scenic architectural quarter featured in Aventtur itineraries',
  },
];

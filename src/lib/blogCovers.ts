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
    id: 'detty-december',
    label: 'Detty December (Lagos & Accra)',
    url: '/images/seasons/detty-december-lagos.jpg',
    defaultAlt: 'Golden hour oceanfront beach club boardwalk with string lights in Lagos during Detty December',
  },
  {
    id: 'cape-town-summer',
    label: 'Cape Town Summer',
    url: '/images/seasons/cape-town-summer.jpg',
    defaultAlt: 'Table Mountain towering above turquoise Camps Bay beach cove in Cape Town',
  },
  {
    id: 'songkran-chiang-mai',
    label: 'Songkran Festival (Thailand)',
    url: '/images/seasons/thailand-songkran.jpg',
    defaultAlt: 'Golden Lanna temple beside a festive tree-lined moat in Chiang Mai during Songkran',
  },
  {
    id: 'east-asia-autumn',
    label: 'East Asia Autumn Foliage',
    url: '/images/seasons/east-asia-autumn.jpg',
    defaultAlt: 'Crimson maple foliage framing a wooden heritage temple garden bridge in Kyoto',
  },
  {
    id: 'europe-christmas-markets',
    label: 'European Christmas Markets',
    url: '/images/seasons/europe-christmas-markets.jpg',
    defaultAlt: 'Illuminated European cobblestone town square with timber Christmas market chalets',
  },
  {
    id: 'rio-carnival',
    label: 'Rio Carnival (Brazil)',
    url: '/images/seasons/rio-carnival.jpg',
    defaultAlt: 'Twilight beach promenade overlooking Sugarloaf Mountain in Rio de Janeiro',
  },
  {
    id: 'mexico-dia-muertos',
    label: 'Día de los Muertos (Oaxaca)',
    url: '/images/seasons/mexico-dia-muertos.jpg',
    defaultAlt: 'Lantern-lit Oaxacan courtyard draped in golden marigolds and colorful papel picado',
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

import { SeasonalHub, SeasonRegion } from '../types';

export const SEASON_REGIONS: SeasonRegion[] = ['Africa', 'Asia', 'Europe', 'Americas'];

const MONTH_NAMES_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function formatMonthsList(months: number[]): string {
  return months
    .filter((m) => m >= 1 && m <= 12)
    .map((m) => MONTH_NAMES_SHORT[m - 1])
    .join(', ');
}

/**
 * Returns 0 if currently inside the peak window, or 1..11 months until the next peak month starts.
 */
export function getMonthsUntilPeak(peakMonths: number[], referenceMonth = new Date().getMonth() + 1): number {
  const valid = peakMonths.filter((m) => m >= 1 && m <= 12);
  if (valid.length === 0) return 12;
  if (valid.includes(referenceMonth)) return 0;

  let minDiff = 12;
  for (const m of valid) {
    const diff = (m - referenceMonth + 12) % 12;
    if (diff < minDiff) minDiff = diff;
  }
  return minDiff;
}

export function getSeasonProximityLabel(peakMonths: number[], referenceMonth = new Date().getMonth() + 1): string {
  const diff = getMonthsUntilPeak(peakMonths, referenceMonth);
  if (diff === 0) return 'In Peak Season Now';
  if (diff === 1) return 'Starts Next Month';
  if (diff <= 3) return `Peak in ${diff} Months`;
  return 'Plan Early';
}

/**
 * Sort hubs so currently active or soon-upcoming travel seasons appear first.
 */
export function sortSeasonalHubsByUpcoming(
  hubs: SeasonalHub[],
  referenceMonth = new Date().getMonth() + 1
): SeasonalHub[] {
  return [...hubs].sort((a, b) => {
    const diffA = getMonthsUntilPeak(a.peakMonths, referenceMonth);
    const diffB = getMonthsUntilPeak(b.peakMonths, referenceMonth);
    if (diffA !== diffB) return diffA - diffB;
    return a.title.localeCompare(b.title);
  });
}

export const STARTER_SEASONAL_HUBS: SeasonalHub[] = [
  {
    id: 'detty-december-lagos-accra',
    slug: 'detty-december-lagos-accra',
    title: 'Detty December in Lagos & Accra: Diaspora Homecoming, Music & Beach Guide',
    seasonTag: 'Detty December',
    region: 'Africa',
    countries: 'Nigeria & Ghana',
    featuredDestination: 'Lagos, Nigeria',
    peakMonths: [12, 1],
    peakWindowLabel: 'December 12 – January 4',
    bestBookingWindow: 'Flights & serviced apartments 4–6 months ahead (June–August)',
    tagline:
      'Every December, diaspora travelers and culture seekers converge on Lagos and Accra for Afrobeats festivals, beach clubs, art pop-ups, and family reunions.',
    overview:
      'What began in Lagos as an end-of-year homecoming celebration has grown into West Africa’s defining annual cultural travel wave. Between mid-December and early January, Victoria Island, Ikoyi, and Lekki in Lagos—alongside Osu, Labone, and Cantonments in Accra—host headline Afrobeats concerts, fashion pop-ups, boat cruises, culinary residencies, and beach parties. Because international flights and short-let apartments surge sharply after October, planning neighborhoods, airport transfers, cashless payments, and multi-day pacing months early keeps your December stress-free and cost-predictable.',
    coverImageUrl: '/images/seasons/detty-december-lagos.jpg',
    coverImageAlt: 'Golden hour oceanfront beach club boardwalk with string lights in Lagos during Detty December',
    plannerSeedNotes:
      'Detty December seasonal trip covering Afrobeats concerts, waterfront dining, beach club afternoons, and cultural heritage stops across Victoria Island/Ikoyi or Accra Osu with pre-arranged airport transfers.',
    plannerSuggestedDays: 7,
    bookingTimeline: [
      {
        phase: 'Lowest Baseline',
        timing: 'June – August (5–6 months out)',
        advice:
          'Lock round-trip flights into LOS/ACC and high-demand serviced apartments in Ikoyi, VI, or Osu before diaspora fare classes jump.',
      },
      {
        phase: '+25% to +45% Surge',
        timing: 'September – October (2–3 months out)',
        advice:
          'Reserve curated boutique hotels, vetted drivers/SUV rentals, and priority table/VIP festival passes as lineups drop.',
      },
      {
        phase: 'Peak Rates (+60%+)',
        timing: 'November – Early December',
        advice:
          'Finalize eSIM, yellow fever card checks, currency exchange plan, and cluster evening venues near your accommodation to bypass traffic.',
      },
    ],
    neighborhoods: [
      {
        name: 'Victoria Island (VI)',
        city: 'Lagos',
        vibe: 'Central nightlife hub, waterfront lounges, fine dining, concert venues & high-end hotels',
        bestFor: 'First-time December visitors wanting minimal cross-bridge commutes to events',
        nightlyTierEstimate: '$160 – $380 / night (Dec peak)',
      },
      {
        name: 'Ikoyi',
        city: 'Lagos',
        vibe: 'Leafy, calm residential island with boutique stays, galleries & swift bridge access to VI',
        bestFor: 'Groups booking multi-bedroom luxury short-lets who want quieter mornings',
        nightlyTierEstimate: '$180 – $450 / night (Dec peak)',
      },
      {
        name: 'Lekki Phase 1',
        city: 'Lagos',
        vibe: 'Lively cafes, fashion pop-ups, beach road access toward Landmark & Oniru/Elegushi shores',
        bestFor: 'Creator groups, beach club hopping & social late-night dining',
        nightlyTierEstimate: '$110 – $260 / night (Dec peak)',
      },
      {
        name: 'Osu, Labone & Cantonments',
        city: 'Accra',
        vibe: 'Walkable dining corridors, Afrochella/festival access, art spaces & Labadi Beach reach',
        bestFor: 'Travelers pairing Ghana culture & beaches with relaxed daytime logistics',
        nightlyTierEstimate: '$130 – $320 / night (Dec peak)',
      },
    ],
    logisticsPlaybook: [
      {
        topic: 'Airport Arrivals & Evening Transfers',
        detail:
          'Pre-book airport meet-and-greet transfers through your hotel or a trusted concierge before landing at Murtala Muhammed (LOS) or Kotoka (ACC). Arrange a dedicated daily driver if your group plans multiple nightlife stops.',
      },
      {
        topic: 'Connectivity & Mobile Money',
        detail:
          'Install an international travel eSIM or pick up an MTN/Airtel SIM at the airport arrival hall immediately so ride-hailing (Uber, Bolt), WhatsApp venue pins, and digital ticketing work reliably.',
      },
      {
        topic: 'Payments, Cards & Cash Buffer',
        detail:
          'Major lounges and hotels accept cards and POS, though foreign Visa/Mastercard transactions occasionally trigger fraud holds. Alert your bank ahead of travel and keep small-denomination Naira or Cedis for valets, street food, and tips.',
      },
      {
        topic: 'Traffic-Smart Grouping',
        detail:
          'Lagos Island-to-Mainland and Third Mainland corridors bottleneck heavily after 4 PM during event weeks. Stay on the Island if your events are in VI/Ikoyi/Lekki, and schedule daytime cultural tours before noon.',
      },
    ],
    budgetTiers: [
      {
        tier: 'Smart Social (Budget-Friendly)',
        nightlyStay: '$95 – $155 / night (shared short-let or guest studio)',
        dailyFoodTransit: '$45 – $80 / day (local spots + Bolt rides)',
        eventExtras: '$120 – $250 total for 2–3 GA concert or beach passes',
      },
      {
        tier: 'Balanced Diaspora Classic (Midrange)',
        nightlyStay: '$165 – $290 / night (VI/Osu boutique hotel or 2BR apartment)',
        dailyFoodTransit: '$90 – $160 / day (brunches, dining + split SUV driver)',
        eventExtras: '$350 – $750 total for festival passes, boat cruise & lounge nights',
      },
      {
        tier: 'VIP Homecoming (Luxury)',
        nightlyStay: '$350 – $750+ / night (Ikoyi villa or luxury waterfront resort)',
        dailyFoodTransit: '$200 – $400 / day (private chef dinners + dedicated SUV)',
        eventExtras: '$1,000+ total for backstage passes, cabanas & private yacht charter',
      },
    ],
    highlights: [
      'Flytime Fest, Afrochella / AfroFuture & headline Afrobeats arena concerts',
      'Victoria Island rooftop brunches & Tarkwa Bay / Labadi Beach boat afternoons',
      'Nike Art Gallery, Lekki Conservation Centre & Cape Coast / Jamestown heritage day trips',
      'Late-night suya, jollof tastings, fashion pop-ups & homecoming family feasts',
    ],
    faqs: [
      {
        question: 'When is the peak week of Detty December?',
        answer:
          'Most headline concerts, pop-up markets, and diaspora beach events concentrate between December 16 and January 2. Arriving by December 15 helps you beat the steepest final-week airfare and short-let spikes.',
      },
      {
        question: 'Can you visit both Lagos and Accra in one trip?',
        answer:
          'Yes—many travelers split 10 to 14 days between Accra (often around Dec 18–24 or late December) and Lagos (Dec 24–Jan 2) using direct 1-hour regional flights between LOS and ACC.',
      },
      {
        question: 'How far in advance should flights and short-lets be booked?',
        answer:
          'International flights from the US, UK, and Europe rise dramatically from September onward. Booking flights and core VI, Ikoyi, or Osu lodging between June and August delivers the widest inventory and best rates.',
      },
    ],
    status: 'published',
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 'cape-town-summer-escape',
    slug: 'cape-town-summer-escape',
    title: 'Cape Town Summer & Winelands Season: Clifton, Table Mountain & Franschhoek',
    seasonTag: 'Southern Summer',
    region: 'Africa',
    countries: 'South Africa',
    featuredDestination: 'Cape Town, South Africa',
    peakMonths: [12, 1, 2, 3],
    peakWindowLabel: 'December 1 – March 20',
    bestBookingWindow: '3–5 months ahead for beachfront Sea Point & Camps Bay villas',
    tagline:
      'Long sunny evenings, Kirstenbosch sunset concerts, Atlantic beaches, and Cape Winelands harvests draw global travelers south all summer.',
    overview:
      'While the Northern Hemisphere bundles up, Cape Town enters crisp Mediterranean summer weather with warm golden afternoons lasting until 8 PM. Visitors split their days between Table Mountain cable car mornings, penguin colonies at Boulders Beach, and open-air tastings in Stellenbosch and Franschhoek.',
    coverImageUrl: '/images/seasons/cape-town-summer.jpg',
    coverImageAlt: 'Table Mountain and Twelve Apostles rising behind turquoise Camps Bay beach cove in Cape Town',
    plannerSeedNotes:
      'Cape Town summer seasonal trip balancing Table Mountain hikes, Camps Bay sunset beaches, Cape Peninsula scenic drive, and a Stellenbosch/Franschhoek vineyard day.',
    plannerSuggestedDays: 6,
    bookingTimeline: [
      {
        phase: 'Early Value',
        timing: 'July – September',
        advice: 'Reserve Camps Bay villas, V&A Waterfront suites, and long-haul flights into CPT.',
      },
      {
        phase: 'Moderate Surge',
        timing: 'October – November',
        advice: 'Lock high-demand dining tables, Robben Island ferries, and Winelands tram tickets.',
      },
    ],
    neighborhoods: [
      {
        name: 'Sea Point & Green Point',
        city: 'Cape Town',
        vibe: 'Walkable ocean promenade, morning cafes, swift Uber links to both Clifton & CBD',
        bestFor: 'Balanced travelers wanting daily walkability without steep villa pricing',
        nightlyTierEstimate: '$120 – $240 / night',
      },
      {
        name: 'Camps Bay & Clifton',
        city: 'Cape Town',
        vibe: 'Dramatic Twelve Apostles mountain backdrop directly above white-sand coves',
        bestFor: 'Beach sunset lovers and groups splitting coastal apartments',
        nightlyTierEstimate: '$220 – $480 / night',
      },
      {
        name: 'Franschhoek Village',
        city: 'Cape Winelands',
        vibe: 'Historic Huguenot valley lined with world-class vineyards and open-air bistros',
        bestFor: '1–2 night culinary and wine country reset outside the city',
        nightlyTierEstimate: '$160 – $360 / night',
      },
    ],
    logisticsPlaybook: [
      {
        topic: 'Weather Window for Table Mountain',
        detail:
          'Take the cable car on the very first clear, low-wind morning of your trip—the famous Cape Doctor southeaster wind can pause lifts on short notice.',
      },
      {
        topic: 'Power & Connectivity Backups',
        detail:
          'Most central hotels and Sea Point/Camps Bay short-lets now run solar inverters or backup generators; confirm backup Wi-Fi power when booking private rentals.',
      },
    ],
    budgetTiers: [
      {
        tier: 'Budget Traveler',
        nightlyStay: '$55 – $110 / night',
        dailyFoodTransit: '$35 – $60 / day',
        eventExtras: '$60 – $110 for mountain & peninsula tickets',
      },
      {
        tier: 'Midrange Explorer',
        nightlyStay: '$130 – $230 / night',
        dailyFoodTransit: '$65 – $110 / day',
        eventExtras: '$150 – $280 for wine tram & guided tours',
      },
      {
        tier: 'Luxury Escape',
        nightlyStay: '$300 – $650+ / night',
        dailyFoodTransit: '$150 – $260 / day',
        eventExtras: '$400+ private peninsula driver & tastings',
      },
    ],
    highlights: [
      'Early morning Table Mountain hike or rotating aerial cableway ascent',
      'Chapman’s Peak coastal drive down to Cape Point and Boulders Beach',
      'Kirstenbosch Botanical Gardens Sunday summer sunset concerts',
      'Franschhoek hop-on wine tram across boutique Cape estates',
    ],
    faqs: [
      {
        question: 'Is February or December better for Cape Town?',
        answer:
          'December brings holiday buzz and festive energy, whereas February and early March deliver warmer ocean-breeze days, slightly lower lodging prices, and peak grape harvest season.',
      },
    ],
    status: 'published',
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 'japan-sakura-cherry-blossom',
    slug: 'japan-sakura-cherry-blossom',
    title: 'Japan Sakura Season: Tokyo, Kyoto & Osaka Cherry Blossom Playbook',
    seasonTag: 'Cherry Blossom (Sakura)',
    region: 'Asia',
    countries: 'Japan',
    featuredDestination: 'Kyoto, Japan',
    peakMonths: [3, 4],
    peakWindowLabel: 'March 22 – April 12',
    bestBookingWindow: 'Hotels & rail passes 5–7 months ahead (September–November)',
    tagline:
      'For three fleeting weeks each spring, riverside promenades, temple gardens, and castle moats across Honshu bloom into pink sakura canopies.',
    overview:
      'Sakura season is Japan’s highest-demand cultural travel window, uniting locals and international visitors for hanami picnics under illuminated cherry trees. Because bloom peaks shift slightly north week by week—starting around Tokyo and Kyoto in late March and reaching Kanazawa and Tohoku in April—smart pacing pairs dawn shrine visits with strategic neighborhood bases.',
    coverImageUrl: '/images/destinations/kyoto-japan.webp',
    coverImageAlt: 'Traditional wooden temple rooftops surrounded by spring foliage in Kyoto, Japan',
    plannerSeedNotes:
      'Japan Cherry Blossom (Sakura) spring trip prioritizing dawn hanami walks along Philosopher’s Path and Meguro River, Shinkansen routing, and temple stays.',
    plannerSuggestedDays: 7,
    bookingTimeline: [
      {
        phase: 'Baseline Spring Rates',
        timing: 'September – November (5–6 months ahead)',
        advice:
          'Book refundable Kyoto Gion/Kawaramachi and Tokyo Shinjuku/Ginza rooms before spring inventory sells out.',
      },
      {
        phase: '+30% to +50% Hotel Surge',
        timing: 'January – February',
        advice:
          'Reserve express airport trains, museum timed slots, and follow Japan Meteorological Corporation bloom updates.',
      },
    ],
    neighborhoods: [
      {
        name: 'Nakagyo & Karasuma',
        city: 'Kyoto',
        vibe: 'Quiet subway crossroads linking Philosopher’s Path, Nijo Castle & Nishiki Market',
        bestFor: 'Easy early-morning starts to avoid midday sakura bottlenecks',
        nightlyTierEstimate: '$170 – $340 / night (bloom peak)',
      },
      {
        name: 'Nakameguro & Shibuya Edge',
        city: 'Tokyo',
        vibe: 'Canal-side cherry canopies, specialty coffee roasters, and evening paper lanterns',
        bestFor: 'Evening yozakura night-blossom strolls right outside your door',
        nightlyTierEstimate: '$180 – $360 / night',
      },
    ],
    logisticsPlaybook: [
      {
        topic: 'Beat Crowds Before 7:30 AM',
        detail:
          'Arrive at Arashiyama, Kiyomizu-dera, or Philosopher’s Path between 6:15 AM and 7:30 AM for serene photos before tour coaches arrive at 9:30 AM.',
      },
      {
        topic: 'Shinkansen Baggage & IC Cards',
        detail:
          'Add digital Suica or PASMO directly to Apple Wallet before landing, and forward bulky suitcases hotel-to-hotel with Yamato Takkyubin for seamless train transfers.',
      },
    ],
    budgetTiers: [
      {
        tier: 'Budget Saver',
        nightlyStay: '$85 – $140 / night',
        dailyFoodTransit: '$35 – $55 / day',
        eventExtras: '$30 – $60 temple & garden entries',
      },
      {
        tier: 'Midrange Balanced',
        nightlyStay: '$175 – $290 / night',
        dailyFoodTransit: '$65 – $105 / day',
        eventExtras: '$120 – $200 intercity Shinkansen & slots',
      },
      {
        tier: 'Luxury Ryokan & Fine Dining',
        nightlyStay: '$380 – $850+ / night',
        dailyFoodTransit: '$160 – $300 / day',
        eventExtras: '$350+ private tea ceremonies & kaiseki',
      },
    ],
    highlights: [
      'Dawn walks along Kyoto’s Philosopher’s Path & Keage Incline tracks',
      'Evening illuminated cherry trees along Tokyo’s Meguro River',
      'Hanami bento picnic beneath 1,500 cherry trees at Shinjuku Gyoen',
      'Himeji Castle white heron ramparts framed in full spring bloom',
    ],
    faqs: [
      {
        question: 'Which dates give the best odds of seeing full cherry blossoms in Kyoto and Tokyo?',
        answer:
          'Historical averages put peak full bloom (mankai) between March 28 and April 6 across Tokyo, Kyoto, and Osaka, though warm winters can shift blooms 4–5 days earlier.',
      },
    ],
    status: 'published',
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 'thailand-songkran-water-festival',
    slug: 'thailand-songkran-water-festival',
    title: 'Thailand Songkran New Year: Chiang Mai Moat & Bangkok Festival Guide',
    seasonTag: 'Songkran Festival',
    region: 'Asia',
    countries: 'Thailand',
    featuredDestination: 'Chiang Mai, Thailand',
    peakMonths: [4],
    peakWindowLabel: 'April 12 – April 16',
    bestBookingWindow: 'Chiang Mai Old City rooms & domestic flights 2–3 months ahead',
    tagline:
      'Thailand rings in the traditional New Year with temple merit-making, street food parades, and the world’s largest friendly water celebration.',
    overview:
      'Every April, Thailand transforms the hottest week of spring into Songkran—three days combining respectful morning temple traditions with joyful citywide water celebrations. Chiang Mai’s square Old City moat turns into an energetic walking carnival, while Bangkok contrasts quiet historic Wat ceremonies with lively street zones in Silom and Siam.',
    coverImageUrl: '/images/seasons/thailand-songkran.jpg',
    coverImageAlt: 'Golden northern Thai Lanna temple beside a festive water-lined moat in Chiang Mai during Songkran',
    plannerSeedNotes:
      'Thailand Songkran New Year seasonal trip balancing morning temple visits, night market street food, waterproof festival day in Chiang Mai Old City, and island recovery afterward.',
    plannerSuggestedDays: 6,
    bookingTimeline: [
      {
        phase: 'Best Selection',
        timing: 'January – February',
        advice: 'Book Chiang Mai Nimman or Old City boutique hotels and Bangkok–Chiang Mai flights.',
      },
      {
        phase: 'Rising Domestic Fares',
        timing: 'March',
        advice: 'Lock beach recovery nights in Krabi or Phuket immediately after April 15.',
      },
    ],
    neighborhoods: [
      {
        name: 'Nimmanhaemin',
        city: 'Chiang Mai',
        vibe: 'Trendy cafes and calm side-streets a 10-minute ride from the Old City water zones',
        bestFor: 'Joining afternoon Songkran fun while sleeping in dry, quiet comfort',
        nightlyTierEstimate: '$55 – $135 / night',
      },
      {
        name: 'Ari & Chao Phraya Riverside',
        city: 'Bangkok',
        vibe: 'Artisanal dining and ferry access without getting drenched outside your hotel door',
        bestFor: 'Travelers mixing cultural temples with selective evening festivities',
        nightlyTierEstimate: '$80 – $190 / night',
      },
    ],
    logisticsPlaybook: [
      {
        topic: 'Waterproof Your Phone & Cash',
        detail:
          'Carry a lanyard waterproof pouch before stepping outside between April 13 and 15—anyone walking main streets is fair game for a friendly splash.',
      },
      {
        topic: 'Book Trains Early for Holidays',
        detail:
          'Millions of locals travel home during Songkran week, so sleeper trains and flights out of Bangkok sell out weeks ahead.',
      },
    ],
    budgetTiers: [
      {
        tier: 'Backpacker Value',
        nightlyStay: '$28 – $55 / night',
        dailyFoodTransit: '$18 – $32 / day',
        eventExtras: '$15 – $35 dry bags & local market tastings',
      },
      {
        tier: 'Midrange Comfort',
        nightlyStay: '$65 – $140 / night',
        dailyFoodTransit: '$35 – $65 / day',
        eventExtras: '$80 – $150 cooking classes & temple tours',
      },
      {
        tier: 'Luxury Retreat',
        nightlyStay: '$180 – $420+ / night',
        dailyFoodTransit: '$90 – $160 / day',
        eventExtras: '$200+ private river cruises & spa resets',
      },
    ],
    highlights: [
      'Chiang Mai Tha Phae Gate procession & Old City moat festivities',
      'Morning sand-stupa building and water blessings at Wat Phra Singh',
      'Khao Soi northern curry tastings & riverside night markets',
      'Post-festival coastal recharge on Andaman Sea beaches',
    ],
    faqs: [
      {
        question: 'Can you stay dry during Songkran if you want quiet evenings?',
        answer:
          'Yes—water splashing peaks from late morning to sunset in main festival corridors. Indoor malls, BTS Skytrain routes, and quiet neighborhoods stay relaxed after dark.',
      },
    ],
    status: 'published',
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 'kyoto-seoul-autumn-foliage',
    slug: 'kyoto-seoul-autumn-foliage',
    title: 'East Asia Autumn Foliage: Kyoto Momiji & Seoul Palace Maple Season',
    seasonTag: 'Autumn Foliage',
    region: 'Asia',
    countries: 'Japan & South Korea',
    featuredDestination: 'Seoul, South Korea',
    peakMonths: [10, 11],
    peakWindowLabel: 'October 25 – November 28',
    bestBookingWindow: '3–4 months ahead for Bukchon, Myeongdong & Kyoto eastern hills',
    tagline:
      'Crisp blue skies turn centuries-old palace courtyards, mountain cable cars, and wooden temples crimson and gold across Korea and Japan.',
    overview:
      'Autumn (momiji in Japan, danpung in Korea) offers noticeably cooler walking weather than summer and steadier foliage windows than spring cherry blossoms. Visitors split itineraries between Seoul’s royal palaces and Namsan trails in late October/early November before heading to Kyoto’s illuminated temple gardens through late November.',
    coverImageUrl: '/images/seasons/east-asia-autumn.jpg',
    coverImageAlt: 'Crimson maple foliage framing a wooden heritage temple garden bridge in Kyoto and Seoul',
    plannerSeedNotes:
      'East Asia Autumn Foliage cultural trip pairing Seoul historic palaces, Bukchon Hanok Village, Nami Island or Seoraksan foliage, and street markets in cool crisp weather.',
    plannerSuggestedDays: 7,
    bookingTimeline: [
      {
        phase: 'Steady Baseline',
        timing: 'July – August',
        advice: 'Reserve international flights and boutique hanok stays or Higashiyama hotels.',
      },
      {
        phase: '+25% Peak Leaf Surge',
        timing: 'September – Early October',
        advice: 'Book high-speed KTX rail tickets and autumn evening temple illumination passes.',
      },
    ],
    neighborhoods: [
      {
        name: 'Insadong & Jongno',
        city: 'Seoul',
        vibe: 'Walking distance to Gyeongbokgung Palace, Ikseon-dong tea houses & Cheonggyecheon',
        bestFor: 'Culture-focused first-timers exploring autumn palace courtyards on foot',
        nightlyTierEstimate: '$125 – $250 / night',
      },
      {
        name: 'Higashiyama North',
        city: 'Kyoto',
        vibe: 'Hillside zen gardens, Eikando night illuminations & serene morning stone paths',
        bestFor: 'Photographers and slow-paced walkers chasing scarlet maples',
        nightlyTierEstimate: '$160 – $320 / night',
      },
    ],
    logisticsPlaybook: [
      {
        topic: 'Navigation Apps in South Korea',
        detail:
          'Google Maps walking directions are limited in South Korea—install Naver Map or KakaoMap alongside Google Translate before departing the airport.',
      },
      {
        topic: 'Sunset Drop in Daylight',
        detail:
          'Late October and November sunsets arrive around 5:00–5:20 PM; schedule outdoor gardens by mid-afternoon and transition to night markets or illuminated temples after dusk.',
      },
    ],
    budgetTiers: [
      {
        tier: 'Budget Traveler',
        nightlyStay: '$70 – $120 / night',
        dailyFoodTransit: '$32 – $55 / day',
        eventExtras: '$25 – $50 palace & night entries',
      },
      {
        tier: 'Midrange Classic',
        nightlyStay: '$140 – $240 / night',
        dailyFoodTransit: '$60 – $95 / day',
        eventExtras: '$90 – $160 express rail & tastings',
      },
      {
        tier: 'Luxury Cultural Stay',
        nightlyStay: '$320 – $680+ / night',
        dailyFoodTransit: '$140 – $240 / day',
        eventExtras: '$300+ private guided day trips',
      },
    ],
    highlights: [
      'Gyeongbokgung Secret Garden & Bukchon alleys framed in ginkgo yellow',
      'Namsan Seoul Tower skyline ridge hike in cool crisp air',
      'Gwangjang Market bindaetteok pancakes and autumn persimmon treats',
      'Evening maple reflections at Kyoto’s Eikando and Tofuku-ji',
    ],
    faqs: [
      {
        question: 'When is peak autumn color in Seoul compared to Kyoto?',
        answer:
          'Seoul’s peak ginkgo and maple foliage typically hits between October 28 and November 10, while Kyoto’s valley temples peak slightly later from November 15 through November 30.',
      },
    ],
    status: 'published',
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 'european-christmas-markets',
    slug: 'european-christmas-markets',
    title: 'European Christmas Markets: Vienna, Strasbourg & Nuremberg Rail Route',
    seasonTag: 'Christmas Markets',
    region: 'Europe',
    countries: 'Austria, France & Germany',
    featuredDestination: 'Vienna, Austria',
    peakMonths: [11, 12],
    peakWindowLabel: 'November 20 – December 23',
    bestBookingWindow: 'Old-town boutique stays & weekend rail seats 3–5 months ahead',
    tagline:
      'Timber stalls, mulled wine mugs, cathedral choirs, and snow-dusted squares link effortless Central European rail routes all Advent.',
    overview:
      'Across Austria, Alsace, and Bavaria, historic town squares light up from late November through December 23 with centuries-old craft markets. Linking two or three cities—such as Vienna, Salzburg, and Nuremberg, or Strasbourg and Colmar—by high-speed train keeps transit effortless while avoiding winter driving.',
    coverImageUrl: '/images/seasons/europe-christmas-markets.jpg',
    coverImageAlt: 'Illuminated European cobblestone town square with timber Christmas market chalets and Gothic spire',
    plannerSeedNotes:
      'European Christmas Markets rail trip focusing on walkable old towns in Vienna and Salzburg/Strasbourg, classical concerts, heated indoor museums, and Advent stalls.',
    plannerSuggestedDays: 6,
    bookingTimeline: [
      {
        phase: 'Best Room Choice',
        timing: 'August – October',
        advice: 'Reserve Innere Stadt (Vienna) or Grande Île (Strasbourg) hotels near main squares.',
      },
      {
        phase: '+30% Weekend Hotel Premium',
        timing: 'Late October – November',
        advice: 'Book ÖBB/DB/TGV morning trains cleanly ahead of December weekend crowds.',
      },
    ],
    neighborhoods: [
      {
        name: 'Neubau & MuseumsQuartier',
        city: 'Vienna',
        vibe: 'Design cafes, cozy wine taverns & 10-minute walk to Spittelberg’s artisan lanes',
        bestFor: 'Balancing festive markets with Vienna’s warm cafes and museums',
        nightlyTierEstimate: '$145 – $280 / night',
      },
      {
        name: 'Petite France & Grande Île',
        city: 'Strasbourg',
        vibe: 'Half-timbered canals lit with oversized ornaments & traditional Alsatian bakeries',
        bestFor: 'Storybook evening walks and easy day trips down to Colmar',
        nightlyTierEstimate: '$155 – $310 / night',
      },
    ],
    logisticsPlaybook: [
      {
        topic: 'Check Closing Dates Carefully',
        detail:
          'Many major German and French markets wrap up at midday on December 23 or 24, while select Viennese squares stay open as New Year villages until early January.',
      },
      {
        topic: 'Cash & Mug Deposit (Pfand)',
        detail:
          'Keep €20–€40 in cash coins and small notes—craft huts and glühwein stands charge a €3–€5 refundable deposit when handing out collector ceramic mugs.',
      },
    ],
    budgetTiers: [
      {
        tier: 'Budget Rail Hopper',
        nightlyStay: '$95 – $145 / night',
        dailyFoodTransit: '$45 – $70 / day',
        eventExtras: '$40 – $70 markets, museums & mugs',
      },
      {
        tier: 'Midrange Festive Classic',
        nightlyStay: '$165 – $275 / night',
        dailyFoodTransit: '$75 – $120 / day',
        eventExtras: '$120 – $220 rail transfers & concerts',
      },
      {
        tier: 'Luxury Winter Escape',
        nightlyStay: '$340 – $650+ / night',
        dailyFoodTransit: '$150 – $260 / day',
        eventExtras: '$350+ opera boxes & private guides',
      },
    ],
    highlights: [
      'Vienna Rathausplatz & intimate Spittelberg cobblestone market',
      'Strasbourg Cathedral square & Colmar storybook canals',
      'Classical candlelit concert or grand coffeehouse pastry afternoons',
      'Scenic Alpine rail connection toward Salzburg old town',
    ],
    faqs: [
      {
        question: 'When is the quietest time to visit European Christmas Markets?',
        answer:
          'Monday through Thursday afternoons between November 25 and December 15 offer the shortest stall lines and noticeably friendlier hotel rates than Friday–Sunday weekends.',
      },
    ],
    status: 'published',
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 'greek-islands-summer-wave',
    slug: 'greek-islands-summer-wave',
    title: 'Greek Islands Summer & Shoulder Wave: Santorini, Paros & Athens Guide',
    seasonTag: 'Mediterranean Summer',
    region: 'Europe',
    countries: 'Greece',
    featuredDestination: 'Santorini, Greece',
    peakMonths: [6, 7, 8, 9],
    peakWindowLabel: 'June 1 – September 25',
    bestBookingWindow: 'Caldera sunset suites & high-speed ferries 4–6 months ahead',
    tagline:
      'Whitewashed cliff towns, Aegean catamaran sails, Cycladic tavernas, and golden shoulder-season beaches in September.',
    overview:
      'From June through September, the Cyclades deliver textbook turquoise coves, dry sunshine, and open-air seaside dining. Smart planners balance busy caldera viewpoints in Santorini with laid-back sandy villages in nearby Paros or Naxos—or target early June and September when ocean water stays warm while ferry seats and cliffside suites dip 25–35%.',
    coverImageUrl: '/images/destinations/santorini-greece.webp',
    coverImageAlt: 'Whitewashed cliffside villas overlooking the blue Aegean caldera in Santorini, Greece',
    plannerSeedNotes:
      'Greek Islands Cyclades summer seasonal trip pairing Athens Acropolis arrival with Santorini and Paros ferry hopping, caldera sunset views, and coastal tavernas.',
    plannerSuggestedDays: 7,
    bookingTimeline: [
      {
        phase: 'Widest Inventory',
        timing: 'January – March',
        advice: 'Lock caldera-view suites in Imerovigli/Oia and direct Athens flights for July/August.',
      },
      {
        phase: '+35% Summer Peak',
        timing: 'April – May',
        advice: 'Book SeaJets/Blue Star ferry legs and Paros beach-town stays before summer surge.',
      },
    ],
    neighborhoods: [
      {
        name: 'Imerovigli',
        city: 'Santorini',
        vibe: 'Panoramic cliff ridge walking path with peaceful sunset views away from Oia tour crowds',
        bestFor: 'Couples wanting uninterrupted caldera views and easy sunset dinners',
        nightlyTierEstimate: '$240 – $550 / night',
      },
      {
        name: 'Naoussa',
        city: 'Paros',
        vibe: 'Chic fishing harbor lined with marble alleys, boutique bars & sandy coves',
        bestFor: 'Lively evenings and affordable Cycladic island charm',
        nightlyTierEstimate: '$150 – $320 / night',
      },
    ],
    logisticsPlaybook: [
      {
        topic: 'Fly First or Ferry Last',
        detail:
          'Never schedule an island ferry back to Athens on the same day as your international flight home—Aegean Meltemi winds can delay crossings.',
      },
      {
        topic: 'Beat Heat with Two-Shift Pacing',
        detail:
          'Explore ruins and cliff trails before 10:30 AM, spend midday near water or shaded tavernas, and venture back out for blue-hour towns at 6:30 PM.',
      },
    ],
    budgetTiers: [
      {
        tier: 'Budget Island Hopper',
        nightlyStay: '$95 – $160 / night',
        dailyFoodTransit: '$45 – $75 / day',
        eventExtras: '$120 – $190 ferries & site tickets',
      },
      {
        tier: 'Midrange Cyclades',
        nightlyStay: '$200 – $340 / night',
        dailyFoodTransit: '$85 – $135 / day',
        eventExtras: '$240 – $380 catamaran sail & transfers',
      },
      {
        tier: 'Luxury Caldera Escape',
        nightlyStay: '$480 – $1,100+ / night',
        dailyFoodTransit: '$180 – $320 / day',
        eventExtras: '$550+ private yacht & sunset tables',
      },
    ],
    highlights: [
      'Fira-to-Imerovigli-to-Oia caldera cliff walk at sunrise',
      'Half-day catamaran cruise with Red Beach swim and onboard dinner',
      'Paros & Antiparos stone alleys and golden sand coves',
      'Early-morning Acropolis Parthenon tour on Athens return leg',
    ],
    faqs: [
      {
        question: 'When is the sweet spot between warm swimming water and manageable crowds?',
        answer:
          'September 5 to September 28 delivers the warmest sea temperatures of the year after summer heating while cruise-ship density and nightly room rates begin easing down.',
      },
    ],
    status: 'published',
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 'rio-carnival-season',
    slug: 'rio-carnival-season',
    title: 'Rio Carnival Season: Sambadrome, Street Blocos & Ipanema Guide',
    seasonTag: 'Rio Carnival',
    region: 'Americas',
    countries: 'Brazil',
    featuredDestination: 'Rio de Janeiro, Brazil',
    peakMonths: [2, 3],
    peakWindowLabel: 'Mid-February – Early March (5 Carnival Days)',
    bestBookingWindow: 'Copacabana, Ipanema & Sambadrome Sector 9 seats 5–7 months ahead',
    tagline:
      'Samba school parades, sunrise neighborhood blocos, and tropical beach energy make Rio Carnival one of the planet’s grandest cultural spectacles.',
    overview:
      'Each pre-Lenten February or early March, Rio de Janeiro comes alive with hundreds of free neighborhood street parades (blocos) by day and dazzling Special Group samba school competitions inside the Sambadrome by night. Pairing safe Zona Sul beach stays near the Metro with early ticket planning lets travelers enjoy both world-class choreography and relaxed morning beach dips.',
    coverImageUrl: '/images/seasons/rio-carnival.jpg',
    coverImageAlt: 'Twilight oceanfront promenade overlooking Sugarloaf Mountain and Copacabana in Rio de Janeiro',
    plannerSeedNotes:
      'Rio de Janeiro Carnival seasonal trip mixing Zona Sul beach mornings in Ipanema, curated neighborhood blocos, Christ the Redeemer early entry, and a Sambadrome parade night.',
    plannerSuggestedDays: 6,
    bookingTimeline: [
      {
        phase: 'Lowest Carnival Fares',
        timing: 'July – October',
        advice: 'Book Ipanema/Leblon Metro-adjacent stays and international flights into GIG.',
      },
      {
        phase: '+45% Hotel Package Surge',
        timing: 'November – January',
        advice: 'Purchase official Sambadrome Sector 9 or Camarote grandstand passes.',
      },
    ],
    neighborhoods: [
      {
        name: 'Ipanema & Leblon',
        city: 'Rio de Janeiro',
        vibe: 'Polished beachside avenues, Metro stations straight to Sambadrome & shaded juice bars',
        bestFor: 'Clean walkability, calmer morning recovery & direct Metro transit',
        nightlyTierEstimate: '$190 – $420 / night (Carnival)',
      },
      {
        name: 'Botafogo & Flamengo',
        city: 'Rio de Janeiro',
        vibe: 'Sugarloaf views, lively local craft beer bars & quick ride access to street blocos',
        bestFor: 'Value-conscious travelers wanting Zona Sul safety below beachfront rates',
        nightlyTierEstimate: '$120 – $240 / night (Carnival)',
      },
    ],
    logisticsPlaybook: [
      {
        topic: 'Take the Metro on Parade Nights',
        detail:
          'Ride Rio’s Metro directly to Praça Onze or Central stations for Sambadrome nights—roads around the venue close to regular cars and surge Uber pricing.',
      },
      {
        topic: 'Street Bloco Essentials',
        detail:
          'Leave luxury watches and extra cards in your hotel safe; carry a modest money belt with small cash, a backup phone lanyard, and plenty of water.',
      },
    ],
    budgetTiers: [
      {
        tier: 'Budget Samba Fan',
        nightlyStay: '$90 – $155 / night',
        dailyFoodTransit: '$35 – $60 / day',
        eventExtras: '$80 – $150 bleachers & Metro passes',
      },
      {
        tier: 'Midrange Classic',
        nightlyStay: '$180 – $320 / night',
        dailyFoodTransit: '$65 – $110 / day',
        eventExtras: '$240 – $420 Sector 9 tourist grandstand',
      },
      {
        tier: 'Luxury Camarote Experience',
        nightlyStay: '$420 – $850+ / night',
        dailyFoodTransit: '$150 – $280 / day',
        eventExtras: '$700+ all-inclusive Sambadrome lounge',
      },
    ],
    highlights: [
      'Sambadrome Special Group samba parade spectacle under floodlights',
      'Sunrise & afternoon neighborhood blocos along Ipanema & Gloria',
      'Sugarloaf Mountain cable car sunset & early Christ the Redeemer tram',
      'Champion’s Parade Saturday encore for less crowd stress',
    ],
    faqs: [
      {
        question: 'When is Rio Carnival next happening, and how long is it?',
        answer:
          'Because Carnival shifts each year around Easter, the five official festival days fall between early February and early March, though major street blocos run all weekend before and the Saturday Champions Parade after.',
      },
    ],
    status: 'published',
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 'mexico-dia-de-los-muertos',
    slug: 'mexico-dia-de-los-muertos',
    title: 'Día de los Muertos in Oaxaca & Mexico City: Marigolds, Altars & Markets',
    seasonTag: 'Día de los Muertos',
    region: 'Americas',
    countries: 'Mexico',
    featuredDestination: 'Oaxaca, Mexico',
    peakMonths: [10, 11],
    peakWindowLabel: 'October 28 – November 3',
    bestBookingWindow: 'Oaxaca Centro & Roma Norte boutique hotels 5–7 months ahead',
    tagline:
      'Marigold-draped courtyards, candlelit artisan vigils, pan de muerto bakeries, and lively street processions honor heritage across Mexico.',
    overview:
      'Few cultural holidays match the beauty and warmth of Día de los Muertos in Oaxaca City and Mexico City. Families and artisans spend days arranging intricate marigold ofrendas, sand tapestries, and copal incense while visitors experience respectful evening cemetery vigils, brass-band comparsas, and harvest-season mole and hot chocolate.',
    coverImageUrl: '/images/seasons/mexico-dia-muertos.jpg',
    coverImageAlt: 'Lantern-lit Oaxacan courtyard draped in bright orange marigolds and colorful papel picado',
    plannerSeedNotes:
      'Día de los Muertos cultural trip combining Oaxaca Centro ofrenda walks, Jalatlaco street murals, Monte Albán sunrise, and Mexico City Roma/Coyoacán altars.',
    plannerSuggestedDays: 6,
    bookingTimeline: [
      {
        phase: 'Early Availability',
        timing: 'March – June (5–7 months ahead)',
        advice: 'Secure Oaxaca Centro or Jalatlaco boutique hotels before rooms sell out completely.',
      },
      {
        phase: '+40% Peak Holiday Rates',
        timing: 'July – September',
        advice: 'Book Mexico City–Oaxaca flights, cooking workshops, and reputable local night-vigil guides.',
      },
    ],
    neighborhoods: [
      {
        name: 'Barrio de Jalatlaco & Centro',
        city: 'Oaxaca City',
        vibe: 'Cobblestone streets lined with papel picado banners, artisan bakeries & courtyard ofrendas',
        bestFor: 'Stepping straight into street parades and evening brass bands on foot',
        nightlyTierEstimate: '$155 – $340 / night (Oct 31–Nov 2)',
      },
      {
        name: 'Roma Norte & Coyoacán',
        city: 'Mexico City',
        vibe: 'Tree-shaded plazas, monumental public altars & Frida Kahlo Museum neighborhood charm',
        bestFor: 'Combining CDMX museum mornings with festive evening plaza walks',
        nightlyTierEstimate: '$140 – $290 / night',
      },
    ],
    logisticsPlaybook: [
      {
        topic: 'Respectful Cemetery Photography',
        detail:
          'Candlelit vigils in Xoxocotlán or Panteón San Miguel are living family memorials—keep camera flashes off, never step over graves, and follow local etiquette.',
      },
      {
        topic: 'Altitude & Layering',
        detail:
          'Oaxaca and Mexico City enjoy sunny 72–78°F afternoons but drop to crisp 48–54°F once night falls—pack a warm jacket for late evening parades.',
      },
    ],
    budgetTiers: [
      {
        tier: 'Budget Cultural Traveler',
        nightlyStay: '$65 – $125 / night',
        dailyFoodTransit: '$30 – $55 / day',
        eventExtras: '$35 – $65 markets & museum entries',
      },
      {
        tier: 'Midrange Heritage Stay',
        nightlyStay: '$150 – $275 / night',
        dailyFoodTransit: '$60 – $100 / day',
        eventExtras: '$120 – $220 artisan & mezcal workshops',
      },
      {
        tier: 'Luxury Courtyard Boutique',
        nightlyStay: '$320 – $650+ / night',
        dailyFoodTransit: '$130 – $220 / day',
        eventExtras: '$300+ private culinary & cultural guides',
      },
    ],
    highlights: [
      'Candlelit marigold vigils and hand-carved sand tapestries (tapetes)',
      'Colorful Jalatlaco cobblestone alleys & Zócalo street comparsas',
      'Fresh pan de muerto, Oaxacan hot chocolate & 7-mole tastings',
      'Mexico City Reforma parade and Coyoacán main plaza altars',
    ],
    faqs: [
      {
        question: 'Should I visit Mexico City or Oaxaca for Día de los Muertos?',
        answer:
          'Mexico City offers grand public parades and monumental museum altars on Oct 26–Nov 2, while Oaxaca delivers the deepest multi-night traditional neighborhood vigils and market craft energy.',
      },
    ],
    status: 'published',
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
];

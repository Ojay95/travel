import { CuratedVisaRule, VisaStatusCategory } from '../types';

export const PASSPORT_PREFS_STORAGE_KEY = 'aventur_passport_prefs';

export interface SavedPassportPrefs {
  passportCountry: string;
  residenceCountry: string;
  heldVisas: string[];
  visaPreference: 'any' | 'visa_friendly';
}

export const PASSPORT_OPTIONS: string[] = [
  'Nigeria',
  'United Kingdom',
  'United States',
  'Canada',
  'Ghana',
  'India',
  'South Africa',
  'Kenya',
  'Germany / EU',
  'Australia',
  'Brazil',
  'Jamaica',
];

export const RESIDENCE_OPTIONS: string[] = [
  'Same as passport',
  'United Kingdom',
  'United States',
  'Canada',
  'European Union / Schengen',
  'Nigeria',
  'Ghana',
  'UAE',
  'India',
  'South Africa',
  'Kenya',
  'Australia',
];

export const HELD_VISA_OPTIONS: string[] = [
  'UK eVisa / BRP',
  'Valid US Visa / Green Card',
  'Valid Schengen Visa',
  'Valid Canadian Visa',
  'UAE Residence Visa',
];

export const VISA_STATUS_META: Record<
  VisaStatusCategory,
  { label: string; shortLabel: string; toneClass: string }
> = {
  visa_free: {
    label: 'Visa-Free Entry',
    shortLabel: 'Visa-Free',
    toneClass: 'text-emerald-700',
  },
  zone_exception: {
    label: 'City / Resort Zone Exception',
    shortLabel: 'Zone Exception',
    toneClass: 'text-amber-700',
  },
  e_visa: {
    label: 'Online e-Visa / ETA Required',
    shortLabel: 'e-Visa / ETA',
    toneClass: 'text-blue-700',
  },
  visa_on_arrival: {
    label: 'Visa on Arrival',
    shortLabel: 'Visa on Arrival',
    toneClass: 'text-indigo-700',
  },
  embassy_visa: {
    label: 'Embassy / Consulate Visa Required',
    shortLabel: 'Embassy Visa',
    toneClass: 'text-slate-700',
  },
};

export const QUICK_COMPARE_EXAMPLES = [
  {
    label: 'Nigeria + UK eVisa -> Sharm El Sheikh',
    passportCountry: 'Nigeria',
    residenceCountry: 'United Kingdom',
    heldVisas: ['UK eVisa / BRP'],
    destination: 'Sharm El Sheikh, Egypt',
  },
  {
    label: 'Nigeria + UK eVisa -> Cairo',
    passportCountry: 'Nigeria',
    residenceCountry: 'United Kingdom',
    heldVisas: ['UK eVisa / BRP'],
    destination: 'Cairo, Egypt',
  },
  {
    label: 'Nigeria + US Visa -> Mexico City',
    passportCountry: 'Nigeria',
    residenceCountry: 'United States',
    heldVisas: ['Valid US Visa / Green Card'],
    destination: 'Mexico City, Mexico',
  },
  {
    label: 'British Passport -> Tokyo, Japan',
    passportCountry: 'United Kingdom',
    residenceCountry: 'United Kingdom',
    heldVisas: [],
    destination: 'Tokyo, Japan',
  },
];

export const CURATED_VISA_RULES: CuratedVisaRule[] = [
  // --- EGYPT: SHARM EL SHEIKH VS CAIRO (Key Zone Exception Example) ---
  {
    id: 'egypt-sharm-ng-uk',
    destination: 'Sharm El Sheikh (South Sinai)',
    country: 'Egypt',
    region: 'Africa',
    passportMatches: ['Nigeria', 'Ghana', 'India', 'Kenya', 'South Africa'],
    requiresResidenceOrVisaAnyOf: ['UK eVisa / BRP', 'Valid US Visa / Green Card', 'Valid Schengen Visa'],
    status: 'zone_exception',
    statusLabel: 'Sinai-Only Exemption (Up to 15 Days)',
    maxStay: '14-15 days (South Sinai resort zone only)',
    leadTime: 'Check airline Timatic rules 2 weeks prior',
    estimatedFee: 'Free (Sinai Only stamp) or $25 VoA where eligible',
    headline: 'Direct flights to Sharm El Sheikh can qualify for the Sinai-Only entry stamp, while Cairo requires an advance visa.',
    summary:
      'For eligible travelers holding UK, US, or Schengen residency/visas arriving directly at Sharm El Sheikh International Airport (SSH) on qualifying routes, South Sinai immigration issues a restricted Sinai Resort stamp valid within Sharm El Sheikh, Dahab, Nuweiba, and Taba. Leaving Sinai for Cairo or Luxor is NOT permitted on this stamp.',
    cityException: {
      zone: 'Sharm El Sheikh / Dahab / South Sinai Resort Corridor',
      ruleSummary:
        'Must fly directly into SSH (not via Cairo domestic connection) and stay strictly within the Sharm El Sheikh–St. Catherine–Taba perimeter.',
      comparisonNote:
        'Cairo, Giza Pyramids, Alexandria, and Luxor require a pre-approved Egyptian tourist visa stamped in your passport or an eligible e-Visa before departure.',
    },
    residencyUnlockNote:
      'UK BRP/eVisa, valid US Visa, or Schengen Visa held alongside direct UK/EU holiday charters dramatically reduces boarding friction, though airline Timatic checks remain strict.',
    transitWarning:
      'Do NOT book a flight connecting via Cairo International Airport (CAI) to Sharm El Sheikh without a full Egypt visa—domestic transfers require clearing mainland immigration.',
    documentsChecklist: [
      'Passport valid 6+ months beyond return date',
      'Confirmed return flight directly out of SSH',
      'Confirmed resort hotel booking in South Sinai',
      'Proof of UK eVisa share code / valid US or Schengen visa',
    ],
    officialPortalUrl: 'https://visa2egypt.gov.eg/',
    officialPortalLabel: 'Egypt e-Visa Portal',
  },
  {
    id: 'egypt-sharm-ng-only',
    destination: 'Sharm El Sheikh (South Sinai)',
    country: 'Egypt',
    region: 'Africa',
    passportMatches: ['Nigeria'],
    status: 'zone_exception',
    statusLabel: 'Strict Pre-Check / Sinai Charter Exception',
    maxStay: 'Up to 14 days (restricted zone if permitted)',
    leadTime: '3-6 weeks ahead',
    estimatedFee: 'Free Sinai stamp / ~$40-$65 consular visa',
    headline: 'Flying from Nigeria directly vs. from the UK/Europe changes airport boarding eligibility for Sharm El Sheikh.',
    summary:
      'While South Sinai operates a Sinai-Only permit at Sharm El Sheikh Airport, Nigerian passport holders departing directly from Nigeria without a valid UK/US/Schengen residence visa frequently face airline security pre-clearance checks unless holding an advance Egyptian visa or diplomatic/state security clearance.',
    cityException: {
      zone: 'Sharm El Sheikh (SSH) vs. Mainland Egypt (CAI)',
      ruleSummary:
        'Sinai-Only permission never covers Cairo, Giza, or Luxor. Only South Sinai resort stays qualify.',
      comparisonNote:
        'Always verify with your operating carrier if traveling on a Nigerian passport without a valid UK, US, or Schengen multi-entry visa.',
    },
    residencyUnlockNote:
      'Holding a UK eVisa/BRP, valid US Visa, or Schengen Visa is the single biggest factor that smooths boarding on UK holiday flights to Sharm El Sheikh.',
    transitWarning:
      'Transiting through Cairo without a full Egypt visa is generally refused for Nigerian passports.',
    documentsChecklist: [
      'Passport valid at least 6 months',
      'Confirmed return flight & Sharm El Sheikh resort booking',
      'Embassy visa if traveling from outside UK/EU charter corridors',
    ],
    officialPortalUrl: 'https://visa2egypt.gov.eg/',
    officialPortalLabel: 'Egypt e-Visa Portal',
  },
  {
    id: 'egypt-cairo-restricted',
    destination: 'Cairo & Giza',
    country: 'Egypt',
    region: 'Africa',
    passportMatches: ['Nigeria', 'Ghana', 'Kenya'],
    status: 'embassy_visa',
    statusLabel: 'Embassy Visa Required',
    maxStay: '30 days',
    leadTime: '3-6 weeks before departure',
    estimatedFee: '~$35 - $75 (consular fee varies by mission)',
    headline: 'Mainland Egypt (Cairo, Giza, Luxor) requires an embassy tourist visa before departure.',
    summary:
      'Unlike direct Sharm El Sheikh resort arrivals under Sinai-Only rules, visiting Cairo, the Pyramids of Giza, Alexandria, or Luxor on a Nigerian, Ghanaian, or Kenyan passport requires securing an Egyptian tourist visa through an Egyptian Embassy or Consulate in advance.',
    cityException: {
      zone: 'Cairo / Mainland Egypt vs. Sharm El Sheikh (SSH)',
      ruleSummary:
        'Mainland entry requires a pre-issued consular sticker visa even if you hold a valid UK BRP/eVisa or US Visa.',
      comparisonNote:
        'If your primary goal is Red Sea resorts without embassy paperwork, flying direct UK -> Sharm El Sheikh under Sinai rules is the key distinction.',
    },
    residencyUnlockNote:
      'If you reside in the UK or US, you can apply through the Egyptian Consulate in London or Washington/NYC rather than returning to your home country.',
    transitWarning:
      'Check layover transit rules carefully; Egyptian security approval is often verified 72+ hours before boarding.',
    documentsChecklist: [
      'Passport valid 6+ months with 2 blank pages',
      'Completed Egyptian Consulate visa application form',
      'Confirmed roundtrip flight & Cairo hotel reservation',
      'Recent bank statements & proof of residence (UK eVisa/share code if applying in London)',
    ],
    officialPortalUrl: 'https://visa2egypt.gov.eg/',
    officialPortalLabel: 'Egypt Official Portal',
  },
  {
    id: 'egypt-uk-us-eu',
    destination: 'Cairo & Sharm El Sheikh',
    country: 'Egypt',
    region: 'Africa',
    passportMatches: ['United Kingdom', 'United States', 'Canada', 'Germany / EU', 'Australia'],
    status: 'visa_on_arrival',
    statusLabel: 'e-Visa or Visa on Arrival ($25)',
    maxStay: '30 days (15 days free Sinai stamp in Sharm)',
    leadTime: 'Apply 7 days ahead for e-Visa (or pay at airport)',
    estimatedFee: '$25 USD single entry ($60 multiple entry)',
    headline: 'Apply online in advance via Visa2Egypt or buy a $25 Visa on Arrival sticker at Cairo or Sharm El Sheikh.',
    summary:
      'British, US, Canadian, Australian, and EU citizens can enter both Cairo and Red Sea resorts smoothly via the official e-Visa or $25 USD Visa on Arrival counter. Travelers staying exclusively in Sharm El Sheikh for 15 days or less can still request the free Sinai Only stamp.',
    cityException: {
      zone: 'Sharm El Sheikh (Free Sinai Stamp) vs. Cairo ($25 VoA)',
      ruleSummary:
        'Free 15-day Sinai stamp covers Sharm/Dahab only; buying the $25 VoA or e-Visa covers all of Egypt including Cairo & Luxor.',
      comparisonNote: 'Paying $25 upfront unlocks Giza, Cairo, Luxor, and Aswan without restrictions.',
    },
    documentsChecklist: [
      'Passport valid 6+ months from arrival date',
      '$25 USD cash (crisp notes) if purchasing Visa on Arrival',
      'Printed e-Visa copy if applied online before travel',
    ],
    officialPortalUrl: 'https://visa2egypt.gov.eg/',
    officialPortalLabel: 'Egypt e-Visa Portal',
  },

  // --- RESIDENCY / HELD VISA UNLOCK BENCHMARKS (NIGERIA / GHANA / INDIA / KENYA / SOUTH AFRICA) ---
  {
    id: 'mexico-held-visa-unlock',
    destination: 'Mexico City & Cancun',
    country: 'Mexico',
    region: 'Americas',
    passportMatches: ['Nigeria', 'Ghana', 'India', 'Kenya', 'South Africa'],
    requiresResidenceOrVisaAnyOf: [
      'UK eVisa / BRP',
      'Valid US Visa / Green Card',
      'Valid Schengen Visa',
      'Valid Canadian Visa',
    ],
    status: 'visa_free',
    statusLabel: 'Visa-Free via Held Visa / Residence',
    maxStay: 'Up to 180 days (at immigration discretion)',
    leadTime: 'Immediate (bring original physical/valid visa & proof)',
    estimatedFee: 'Free (tourist FMM included in most airfares)',
    headline: 'A valid US, UK, Canadian, or Schengen multi-entry visa exempts you from needing a Mexican tourist visa.',
    summary:
      'Although a Nigerian, Ghanaian, or Indian passport normally requires a Mexican consular visa, Mexico waives its tourist visa requirement if you hold a valid, multiple-entry physical visa or permanent residence card from the US, UK, Canada, Japan, or the Schengen Area.',
    residencyUnlockNote:
      'Important: UK BRP cards transitioned to digital UK eVisas—airlines may scrutinize digital-only status vs. valid US/Schengen/Canadian passport stickers. Always carry printed eVisa share code + valid physical visa sticker where possible.',
    transitWarning:
      'If routing via the US or Canada, you must hold a valid US visa/ESTA or Canadian transit/visitor visa.',
    documentsChecklist: [
      'Passport valid 6+ months',
      'Valid physical US, Schengen, Canadian, or UK visa / residence proof',
      'Confirmed return ticket & hotel booking in Mexico',
      'Printout of UK eVisa status & share code if relying on UK residence',
    ],
    officialPortalUrl: 'https://www.gob.mx/inm',
    officialPortalLabel: 'Mexico INM Guidance',
  },
  {
    id: 'turkey-evisa-unlock',
    destination: 'Istanbul & Cappadocia',
    country: 'Turkey',
    region: 'Europe',
    passportMatches: ['Nigeria', 'Ghana', 'India'],
    requiresResidenceOrVisaAnyOf: [
      'UK eVisa / BRP',
      'Valid US Visa / Green Card',
      'Valid Schengen Visa',
    ],
    status: 'e_visa',
    statusLabel: 'Conditional Online e-Visa Unlocked',
    maxStay: '30 days (single entry)',
    leadTime: '3-7 days before travel',
    estimatedFee: '~$43 - $60 USD',
    headline: 'Holding a valid UK, US, or Schengen visa unlocks Turkey’s fast online e-Visa instead of a full embassy application.',
    summary:
      'Without an active UK, US, Schengen, or Irish visa/residence permit, Nigerian and Indian travelers must apply via VFS/Embassy in person. With one of those visas, you qualify for Turkey’s official online e-Visa in minutes.',
    residencyUnlockNote:
      'Your supporting UK/US/Schengen visa must remain valid on the date you enter Turkey.',
    documentsChecklist: [
      'Passport valid 6+ months from arrival',
      'Valid supporting UK, US, or Schengen visa/residence status',
      'Confirmed roundtrip flight on eligible carriers & hotel reservation',
    ],
    officialPortalUrl: 'https://www.evisa.gov.tr/en/',
    officialPortalLabel: 'Official Turkey e-Visa',
  },
  {
    id: 'turkey-embassy-no-unlock',
    destination: 'Istanbul & Cappadocia',
    country: 'Turkey',
    region: 'Europe',
    passportMatches: ['Nigeria', 'Ghana', 'India'],
    status: 'embassy_visa',
    statusLabel: 'Embassy / VFS Sticker Visa',
    maxStay: '30 days',
    leadTime: '4-6 weeks before departure',
    estimatedFee: '~$60 - $120 (visa + VFS service fee)',
    headline: 'Without a supporting UK, US, or Schengen visa, Turkey requires an in-person sticker visa application.',
    summary:
      'Apply through the authorized visa application center (Gateway / VFS) in your country of residence with bank statements, employment/business verification, and confirmed hotel/flight itineraries.',
    residencyUnlockNote:
      'Obtaining a valid UK, US, or Schengen visa unlocks the instant online Turkey e-Visa path instead.',
    documentsChecklist: [
      'Passport valid 6+ months',
      '6 months stamped bank statements & employment letter',
      'Travel medical insurance covering stay dates',
    ],
    officialPortalUrl: 'https://www.evisa.gov.tr/en/',
    officialPortalLabel: 'Republic of Türkiye MFA',
  },
  {
    id: 'morocco-evisa-unlock',
    destination: 'Marrakech & Casablanca',
    country: 'Morocco',
    region: 'Africa',
    passportMatches: ['Nigeria', 'Ghana', 'India', 'Kenya'],
    requiresResidenceOrVisaAnyOf: [
      'UK eVisa / BRP',
      'Valid US Visa / Green Card',
      'Valid Schengen Visa',
      'Valid Canadian Visa',
    ],
    status: 'e_visa',
    statusLabel: 'Morocco e-Visa Unlocked (Acces Maroc)',
    maxStay: '30 days',
    leadTime: '4-10 business days (1-3 days express)',
    estimatedFee: '~770 MAD standard (~$78 USD)',
    headline: 'UK, US, Schengen, or Canadian visa/residence holders qualify for Morocco’s online Acces Maroc e-Visa.',
    summary:
      'Instead of mailing passports to a Moroccan Embassy, travelers holding valid residency or multi-entry visas from the UK, US, Schengen Zone, Canada, or Australia can obtain an electronic e-Visa through Acces Maroc.',
    residencyUnlockNote:
      'Supporting residence permit or multi-entry visa typically must have at least 90–180 days of validity left.',
    documentsChecklist: [
      'Passport valid 90+ days beyond arrival',
      'Scan of valid UK/US/Schengen/Canadian residence or visa',
      'Passport photo, hotel booking & return ticket',
    ],
    officialPortalUrl: 'https://www.acces-maroc.ma/',
    officialPortalLabel: 'Acces Maroc Official e-Visa',
  },
  {
    id: 'qatar-hayya-evisa',
    destination: 'Doha',
    country: 'Qatar',
    region: 'Middle East',
    passportMatches: ['Nigeria', 'Ghana', 'India', 'Kenya'],
    status: 'e_visa',
    statusLabel: 'Hayya A1 / A3 e-Visa (Residence-Fast)',
    maxStay: '30 days',
    leadTime: '1-2 weeks before departure',
    estimatedFee: 'QAR 100 (~$28 USD)',
    headline: 'Hayya platform streamlines Doha tourism, with A3 ETA fast-track for UK/US/Schengen/Canada visa holders.',
    summary:
      'Travelers holding valid residence or visas for the UK, US, Schengen, Canada, Australia, or New Zealand can apply under Hayya A3 (Electronic Travel Authorization) with Discover Qatar hotel confirmation.',
    residencyUnlockNote:
      'UK, US, Schengen, and Canada residency/visa holders bypass standard embassy document requirements via Hayya A3.',
    documentsChecklist: [
      'Passport valid 6+ months',
      'Discover Qatar / verified accommodation booking',
      'Supporting UK/US/Schengen visa if using Hayya A3 track',
    ],
    officialPortalUrl: 'https://hayya.qa/',
    officialPortalLabel: 'Visit Qatar Hayya Portal',
  },

  // --- VISA-FREE & LOW-FRICTION GEMS FOR AFRICAN & GLOBAL PASSPORTS ---
  {
    id: 'ghana-ecowas-visafree',
    destination: 'Accra (Detty December)',
    country: 'Ghana',
    region: 'Africa',
    passportMatches: ['Nigeria', 'Kenya', 'South Africa'],
    status: 'visa_free',
    statusLabel: 'Visa-Free Entry (ECOWAS / Bilateral)',
    maxStay: 'Up to 90 days',
    leadTime: 'Yellow Fever certificate required prior to boarding',
    estimatedFee: 'Free',
    headline: 'Nigerian and Kenyan passport holders enter Ghana visa-free; Yellow Fever vaccination card is strictly checked.',
    summary:
      'ECOWAS citizens (including Nigeria) and bilateral visa-exempt African nationals (including Kenya & South Africa) enter Ghana visa-free. Make sure your international Yellow Fever card is carried in hand luggage.',
    transitWarning: 'Yellow Fever certificate is mandatory at Accra Kotoka Airport (ACC).',
    documentsChecklist: [
      'Valid passport (6+ months)',
      'International Certificate of Vaccination (Yellow Fever)',
      'Accra hotel or host address for arrival card',
    ],
    officialPortalUrl: 'https://gis.gov.gh/',
    officialPortalLabel: 'Ghana Immigration Service',
  },
  {
    id: 'rwanda-kigali-visafree',
    destination: 'Kigali',
    country: 'Rwanda',
    region: 'Africa',
    passportMatches: ['Nigeria', 'Ghana', 'India', 'Kenya', 'South Africa', 'United Kingdom', 'United States', 'Canada', 'Australia', 'Germany / EU', 'Brazil', 'Jamaica'],
    status: 'visa_on_arrival',
    statusLabel: 'Visa-Free / Free Visa on Arrival (AU/Commonwealth)',
    maxStay: '30 days (up to 90 days EAC)',
    leadTime: 'Immediate / No pre-application needed',
    estimatedFee: 'Free for AU, Commonwealth & Francophonie passports',
    headline: 'All African Union and Commonwealth citizens receive visa-free or free 30-day Visa on Arrival in Kigali.',
    summary:
      'Rwanda has one of Africa’s most welcoming arrival policies: African Union, Commonwealth, and La Francophonie nationals enjoy waived entry fees and smooth immigration at Kigali International Airport (KGL).',
    documentsChecklist: [
      'Passport valid 6+ months',
      'Yellow Fever certificate if arriving from endemic country',
      'Return ticket & hotel confirmation',
    ],
    officialPortalUrl: 'https://www.migration.gov.rw/',
    officialPortalLabel: 'Rwanda Directorate General of Immigration',
  },
  {
    id: 'kenya-eta',
    destination: 'Nairobi & Mombasa',
    country: 'Kenya',
    region: 'Africa',
    passportMatches: ['Nigeria', 'Ghana', 'India', 'South Africa', 'United Kingdom', 'United States', 'Canada', 'Australia', 'Germany / EU', 'Brazil', 'Jamaica'],
    status: 'e_visa',
    statusLabel: 'Kenya Online eTA Required',
    maxStay: '90 days',
    leadTime: 'Apply at least 5-7 days ahead',
    estimatedFee: '~$30 USD (+ processing)',
    headline: 'Kenya uses a universal online Electronic Travel Authorization (eTA) before boarding.',
    summary:
      'Most international travelers require an approved Kenya eTA online prior to departure (note EAC citizens are exempt, and Kenya continues updating African reciprocity rules—always verify current fee waivers on etakenya.go.ke).',
    documentsChecklist: [
      'Passport valid 6+ months',
      'Approved printed/digital Kenya eTA PDF',
      'Hotel confirmation & Yellow Fever proof if coming from endemic zone',
    ],
    officialPortalUrl: 'https://www.etakenya.go.ke/',
    officialPortalLabel: 'Kenya Official eTA Portal',
  },
  {
    id: 'barbados-visafree',
    destination: 'Bridgetown, Barbados',
    country: 'Barbados',
    region: 'Americas',
    passportMatches: ['Nigeria', 'Ghana', 'Kenya', 'South Africa', 'United Kingdom', 'United States', 'Canada', 'Australia', 'Germany / EU', 'Jamaica', 'Brazil'],
    status: 'visa_free',
    statusLabel: 'Visa-Free Entry',
    maxStay: 'Up to 6 months (typically 90 days granted)',
    leadTime: 'Check flight transit visas (e.g., via UK/US/Canada)',
    estimatedFee: 'Free',
    headline: 'Barbados welcomes Nigerian, Ghanaian, British, US, Canadian, and Caribbean passports visa-free.',
    summary:
      'Barbados is a standout visa-free beach getaway for Nigerian and Ghanaian travelers, though flight routing matters: avoid transiting the US or UK airside if you do not hold the required transit visa.',
    transitWarning:
      'Many flights from West Africa or Europe route via London (LHR/LGW) or Miami (MIA)—check whether a UK Direct Airside Transit Visa or US Transit Visa (C-1) applies to your passport.',
    documentsChecklist: [
      'Passport valid for duration of stay',
      'Confirmed return ticket & Barbados resort booking',
      'Proof of transit eligibility through hub airports',
    ],
    officialPortalUrl: 'https://immigration.gov.bb/',
    officialPortalLabel: 'Barbados Immigration Department',
  },
  {
    id: 'seychelles-visafree',
    destination: 'Mahé & Praslin, Seychelles',
    country: 'Seychelles',
    region: 'Africa',
    passportMatches: ['Nigeria', 'Ghana', 'India', 'Kenya', 'South Africa', 'United Kingdom', 'United States', 'Canada', 'Australia', 'Germany / EU', 'Brazil', 'Jamaica'],
    status: 'e_visa',
    statusLabel: 'Visa-Free + Mandatory Travel Authorization',
    maxStay: 'Up to 30-90 days',
    leadTime: 'Complete Travel Authorization 3-5 days ahead',
    estimatedFee: '€10 standard Travel Authorization',
    headline: 'Seychelles is visa-free for all nationalities, requiring only a quick online Travel Authorization.',
    summary:
      'No traditional embassy visa is needed regardless of passport, making Seychelles effortless for mixed-passport groups. Complete the Seychelles Electronic Border System form up to 10 days before departure.',
    documentsChecklist: [
      'Passport valid for intended stay',
      'Seychelles Travel Authorization (govtas.com)',
      'Confirmed hotel booking & return ticket',
    ],
    officialPortalUrl: 'https://seychelles.govtas.com/',
    officialPortalLabel: 'Seychelles Travel Authorization',
  },
  {
    id: 'mauritius-visafree-ng',
    destination: 'Port Louis & Grand Baie, Mauritius',
    country: 'Mauritius',
    region: 'Africa',
    passportMatches: ['Nigeria', 'Ghana', 'India', 'Kenya', 'South Africa', 'United Kingdom', 'United States', 'Canada', 'Australia', 'Germany / EU', 'Brazil', 'Jamaica'],
    status: 'visa_free',
    statusLabel: 'Visa-Free / Visa on Arrival (2 Weeks - 90 Days)',
    maxStay: '14-90 days depending on nationality',
    leadTime: 'Complete Digital All-In-One Travel Form 72h prior',
    estimatedFee: 'Free',
    headline: 'Mauritius offers smooth visa-free or gratis Visa on Arrival access across African, Asian, and European passports.',
    summary:
      'Nigerian citizens receive a free 2-week Visa on Arrival with confirmed hotel and return flight (extendable locally), while UK, US, Indian, South African, and Kenyan citizens enjoy 60–90 days visa-free.',
    documentsChecklist: [
      'Passport valid beyond return date',
      'Confirmed hotel voucher & return flight',
      'Minimum ~$100/day proof of funds',
    ],
    officialPortalUrl: 'https://passport.govmu.org/',
    officialPortalLabel: 'Mauritius Passport & Immigration Office',
  },
  {
    id: 'thailand-visafree-uk-in-ng',
    destination: 'Bangkok & Phuket',
    country: 'Thailand',
    region: 'Asia',
    passportMatches: ['United Kingdom', 'United States', 'Canada', 'Australia', 'Germany / EU', 'India', 'South Africa', 'Brazil'],
    status: 'e_visa',
    statusLabel: 'Visa-Free (60 Days) + Thailand Digital Arrival Card',
    maxStay: '60 days',
    leadTime: 'Submit TDAC 3 days prior',
    estimatedFee: 'Free (TDAC)',
    headline: '60-day visa-free tourism in Thailand with the mandatory online Thailand Digital Arrival Card (TDAC).',
    summary:
      'Citizens of the UK, US, Canada, Australia, EU, India, South Africa, and Brazil enjoy up to 60 days visa-free in Thailand, provided the digital arrival card is submitted within 72 hours of flight arrival.',
    documentsChecklist: [
      'Passport valid 6+ months',
      'Thailand Digital Arrival Card (TDAC)',
      'Onward ticket & first hotel address',
    ],
    officialPortalUrl: 'https://tdac.immigration.go.th/',
    officialPortalLabel: 'Thailand Immigration TDAC',
  },
  {
    id: 'thailand-ng-evisa',
    destination: 'Bangkok & Phuket',
    country: 'Thailand',
    region: 'Asia',
    passportMatches: ['Nigeria', 'Ghana', 'Kenya'],
    status: 'e_visa',
    statusLabel: 'Thailand Official e-Visa Required',
    maxStay: '60 days',
    leadTime: '3-5 weeks ahead',
    estimatedFee: '~$40 USD single entry',
    headline: 'Apply online via Thailand’s official Thai e-Visa system based on your country of residence.',
    summary:
      'Nigerian, Ghanaian, and Kenyan citizens require an advance tourist visa before traveling to Thailand. If you reside in the UK, US, or Schengen area, you apply through the Thai Embassy serving your country of residence via thaievisa.go.th.',
    residencyUnlockNote:
      'Applying from the UK or US via Thai e-Visa uses your residence proof (UK eVisa/share code) rather than NDLEA clearance required for some Abuja submissions.',
    documentsChecklist: [
      'Passport valid 6+ months',
      'Bank statements (last 3 months) & travel itinerary',
      'Proof of legal residence in origin country (e.g. UK eVisa)',
    ],
    officialPortalUrl: 'https://www.thaievisa.go.th/',
    officialPortalLabel: 'Official Thai e-Visa',
  },
  {
    id: 'japan-uk-us-visafree',
    destination: 'Tokyo & Kyoto (Sakura / Autumn)',
    country: 'Japan',
    region: 'Asia',
    passportMatches: ['United Kingdom', 'United States', 'Canada', 'Australia', 'Germany / EU', 'Brazil'],
    status: 'visa_free',
    statusLabel: 'Visa-Free (90 Days)',
    maxStay: '90 days',
    leadTime: 'Complete Visit Japan Web QR before arrival',
    estimatedFee: 'Free',
    headline: '90-day visa-free entry into Japan for UK, US, Canadian, Australian, EU, and Brazilian passports.',
    summary:
      'No advance tourist visa required for stays up to 90 days. Complete Visit Japan Web (immigration & customs QR) online 1–7 days before departure for faster airport clearance at Haneda, Narita, or Kansai.',
    documentsChecklist: [
      'Passport valid for the duration of stay',
      'Visit Japan Web QR code',
      'Return flight & lodging details',
    ],
    officialPortalUrl: 'https://www.vjw.digital.go.jp/',
    officialPortalLabel: 'Visit Japan Web',
  },
  {
    id: 'japan-evisa-residence',
    destination: 'Tokyo & Kyoto (Sakura / Autumn)',
    country: 'Japan',
    region: 'Asia',
    passportMatches: ['Nigeria', 'Ghana', 'India', 'South Africa', 'Kenya'],
    requiresResidenceOrVisaAnyOf: ['UK eVisa / BRP', 'Valid US Visa / Green Card', 'Valid Canadian Visa'],
    status: 'e_visa',
    statusLabel: 'Japan eVISA (Available for UK/US/CA Residents)',
    maxStay: 'Up to 90 days (single entry)',
    leadTime: '2-4 weeks before departure',
    estimatedFee: '~$20 - $30 (or exempt depending on nationality)',
    headline: 'Legal residents of the UK, US, or Canada can apply online via the official JAPAN eVISA system.',
    summary:
      'Instead of mailing physical passports, citizens of Nigeria, India, Ghana, Kenya, and South Africa who legally reside in the UK, US, Canada, or UAE qualify to apply electronically for a single-entry Japan tourist eVISA.',
    residencyUnlockNote:
      'Residing in the UK, US, or Canada unlocks Japan’s digital eVISA portal—note you must display the active digital visa notice live in browser at airport check-in (screenshots are rejected).',
    documentsChecklist: [
      'Passport valid 6+ months',
      'Proof of UK eVisa / US / Canadian legal residence',
      'Flight booking, daily schedule & recent bank statements',
    ],
    officialPortalUrl: 'https://www.evisa.mofa.go.jp/',
    officialPortalLabel: 'Official JAPAN eVISA',
  },
  {
    id: 'uk-eta-us-ca-au',
    destination: 'London, UK',
    country: 'United Kingdom',
    region: 'Europe',
    passportMatches: ['United States', 'Canada', 'Australia', 'Brazil', 'Germany / EU'],
    status: 'e_visa',
    statusLabel: 'UK ETA (Electronic Travel Authorisation)',
    maxStay: 'Up to 6 months',
    leadTime: 'Apply 3-7 days before travel',
    estimatedFee: '£16',
    headline: 'Visa-free visitors to the UK now require an online UK Electronic Travel Authorisation (ETA) before boarding.',
    summary:
      'Travelers from the US, Canada, Australia, Brazil, and Europe can visit the UK for up to 6 months without a full visa, but must obtain a digital UK ETA linked to their passport beforehand.',
    documentsChecklist: [
      'Biometric passport used for ETA application',
      'Approved UK ETA confirmation email',
    ],
    officialPortalUrl: 'https://www.gov.uk/guidance/apply-for-an-electronic-travel-authorisation-eta',
    officialPortalLabel: 'GOV.UK ETA Portal',
  },
  {
    id: 'uk-visitor-visa',
    destination: 'London, UK',
    country: 'United Kingdom',
    region: 'Europe',
    passportMatches: ['Nigeria', 'Ghana', 'India', 'South Africa', 'Kenya', 'Jamaica'],
    status: 'embassy_visa',
    statusLabel: 'UK Standard Visitor Visa Required',
    maxStay: 'Up to 6 months per visit',
    leadTime: '4-8 weeks before departure',
    estimatedFee: '£115 (6-month Standard Visitor)',
    headline: 'Requires an online UKVI application and biometric appointment before traveling.',
    summary:
      'Unless you already hold UK settlement or an active UK eVisa/BRP, citizens of Nigeria, Ghana, India, South Africa, Kenya, and Jamaica need a Standard Visitor Visa before traveling to or transiting landside in the UK.',
    transitWarning:
      'Even airside transits through London Heathrow (LHR) or Gatwick (LGW) require a Direct Airside Transit Visa unless exempted by holding a valid US, Canadian, or Australian visa or EEA residence card.',
    documentsChecklist: [
      'Passport valid through return date',
      'UKVI online application + TLScontact/VFS biometrics',
      'Bank statements, ties to home country & trip itinerary',
    ],
    officialPortalUrl: 'https://www.gov.uk/standard-visitor',
    officialPortalLabel: 'GOV.UK Visitor Visa',
  },
  {
    id: 'bali-indonesia-voa',
    destination: 'Bali (Denpasar), Indonesia',
    country: 'Indonesia',
    region: 'Asia',
    passportMatches: ['United Kingdom', 'United States', 'Canada', 'Australia', 'Germany / EU', 'India', 'South Africa', 'Kenya', 'Brazil'],
    status: 'visa_on_arrival',
    statusLabel: 'e-VOA / Visa on Arrival (500,000 IDR)',
    maxStay: '30 days (extendable once)',
    leadTime: 'Apply e-VOA 48h prior or pay at DPS airport',
    estimatedFee: '500,000 IDR (~$32 USD) + 150,000 IDR Bali tourist levy',
    headline: 'Fast e-VOA online or Visa on Arrival at Bali Airport plus the mandatory Love Bali tourist levy.',
    summary:
      'Eligible passports can pre-purchase the Indonesia e-VOA through molina.imigrasi.go.id to use e-gates at Ngurah Rai Airport (DPS), or pay on arrival. Remember the separate 150,000 IDR provincial Bali levy.',
    documentsChecklist: [
      'Passport valid 6+ months with 2 blank pages',
      'All Indonesia customs QR + Love Bali levy QR',
      'Onward/return flight confirmation',
    ],
    officialPortalUrl: 'https://evisa.imigrasi.go.id/',
    officialPortalLabel: 'Indonesia Official e-VOA',
  },
  {
    id: 'bali-indonesia-ng',
    destination: 'Bali (Denpasar), Indonesia',
    country: 'Indonesia',
    region: 'Asia',
    passportMatches: ['Nigeria', 'Ghana'],
    status: 'e_visa',
    statusLabel: 'Advance e-Visa (211A / C1) Required',
    maxStay: '60 days',
    leadTime: '3-5 weeks prior',
    estimatedFee: '~$100 - $150 USD (often requires sponsor/agency)',
    headline: 'Indonesian C1 / 211A e-Visa must be approved online before boarding for Bali.',
    summary:
      'Nigerian and Ghanaian passport holders are not eligible for Bali Visa on Arrival and must obtain an advance electronic visit visa (C1 tourist e-Visa) via Indonesia’s official evisa portal or an accredited Indonesian travel sponsor.',
    documentsChecklist: [
      'Passport valid 6+ months',
      'Recent bank statement ($2,000+ equivalent)',
      'Sponsorship / travel agency support letter if required on evisa.imigrasi.go.id',
    ],
    officialPortalUrl: 'https://evisa.imigrasi.go.id/',
    officialPortalLabel: 'Indonesia Immigration e-Visa',
  },
  {
    id: 'dubai-uae-uk-us-in',
    destination: 'Dubai, UAE',
    country: 'United Arab Emirates',
    region: 'Middle East',
    passportMatches: ['United Kingdom', 'United States', 'Canada', 'Australia', 'Germany / EU', 'Brazil'],
    status: 'visa_on_arrival',
    statusLabel: 'Free Visa on Arrival (30-90 Days)',
    maxStay: '30-90 days',
    leadTime: 'Immediate',
    estimatedFee: 'Free',
    headline: 'Immediate free Visa on Arrival at Dubai (DXB) and Abu Dhabi (AUH).',
    summary:
      'Passports from the UK, US, Canada, Australia, Brazil, and EU countries receive a free entry stamp upon landing in Dubai.',
    documentsChecklist: ['Passport valid 6+ months', 'Return flight details'],
    officialPortalUrl: 'https://u.ae/en/information-and-services/visa-and-emirates-id',
    officialPortalLabel: 'UAE Government Portal',
  },
  {
    id: 'dubai-india-us-uk-unlock',
    destination: 'Dubai, UAE',
    country: 'United Arab Emirates',
    region: 'Middle East',
    passportMatches: ['India'],
    requiresResidenceOrVisaAnyOf: ['UK eVisa / BRP', 'Valid US Visa / Green Card', 'Valid Schengen Visa'],
    status: 'visa_on_arrival',
    statusLabel: '14-Day Visa on Arrival Unlocked',
    maxStay: '14 days (extendable)',
    leadTime: 'Immediate (ensure 6+ months validity on supporting visa)',
    estimatedFee: '~120 AED (~$33 USD)',
    headline: 'Indian citizens holding a valid US, UK, or EU residence visa qualify for a 14-day Dubai Visa on Arrival.',
    summary:
      'With an active UK residence status, US Visa/Green Card, or EU residence permit valid for 6+ months, Indian travelers bypass pre-arranged Dubai tourist visas and pay ~120 AED on landing at DXB.',
    documentsChecklist: [
      'Indian passport valid 6+ months',
      'Valid US Visa / UK residence / EU residence permit',
    ],
    officialPortalUrl: 'https://www.gdrfad.gov.ae/',
    officialPortalLabel: 'GDRFA Dubai',
  },
  {
    id: 'dubai-ng-gh',
    destination: 'Dubai, UAE',
    country: 'United Arab Emirates',
    region: 'Middle East',
    passportMatches: ['Nigeria', 'Ghana', 'Kenya'],
    status: 'e_visa',
    statusLabel: 'Pre-Arranged Airline / Document Verification Visa',
    maxStay: '30 days',
    leadTime: '3-5 weeks before travel',
    estimatedFee: '~$90 - $130 USD (+ verification fees)',
    headline: 'Requires pre-arranged UAE tourist visa through Emirates, Etihad, or licensed UAE visa agencies.',
    summary:
      'Entry requirements for Nigerian travelers to Dubai operate under enhanced document verification (including roundtrip hotel bookings and verified funds); apply directly via Emirates/authorized UAE travel sponsors.',
    documentsChecklist: [
      'Passport valid 6+ months',
      'Confirmed hotel & return flight on sponsoring airline',
      'Document verification documents required at submission',
    ],
    officialPortalUrl: 'https://u.ae/en/information-and-services/visa-and-emirates-id',
    officialPortalLabel: 'UAE Visa Portal',
  },
  {
    id: 'schengen-eu-ng-in',
    destination: 'Paris & Rome (Schengen Area)',
    country: 'France / Schengen',
    region: 'Europe',
    passportMatches: ['Nigeria', 'Ghana', 'India', 'South Africa', 'Kenya'],
    status: 'embassy_visa',
    statusLabel: 'Schengen Tourist Visa (Type C) Required',
    maxStay: 'Up to 90 days in 180 days',
    leadTime: '6-10 weeks ahead (appointment slots fill early)',
    estimatedFee: '€90 + VFS/TLS service fee',
    headline: 'Requires an advance Schengen Type C visa at the embassy of your main stay country.',
    summary:
      'Apply at VFS/TLS in your country of legal residence (e.g. London if you hold a UK eVisa/BRP, or Lagos/Abuja if residing in Nigeria). Holding a UK eVisa allows applying at London TLS/VFS rather than returning home.',
    residencyUnlockNote:
      'Legal residents of the UK, US, or Canada can apply locally via VFS/TLS/BLS in their city of residence and often get faster multi-year validity.',
    documentsChecklist: [
      'Passport issued within last 10 years, valid 3+ months past departure',
      'Travel medical insurance (minimum €30,000 coverage)',
      'Proof of residence (UK eVisa share code if applying in UK), flight, hotel & bank statements',
    ],
    officialPortalUrl: 'https://home-affairs.ec.europa.eu/policies/schengen-borders-and-visa/visa-policy_en',
    officialPortalLabel: 'EU Schengen Visa Policy',
  },
  {
    id: 'schengen-etias-us-uk-ca',
    destination: 'Paris & Rome (Schengen Area)',
    country: 'France / Schengen',
    region: 'Europe',
    passportMatches: ['United Kingdom', 'United States', 'Canada', 'Australia', 'Brazil', 'Japan'],
    status: 'visa_free',
    statusLabel: 'Visa-Free (90/180 Rule; Check ETIAS Rollout)',
    maxStay: '90 days within any 180-day period',
    leadTime: 'Check ETIAS requirement ahead of travel date',
    estimatedFee: 'Free (ETIAS €7 once active)',
    headline: '90 days visa-free in the Schengen Zone within any 180-day rolling window.',
    summary:
      'UK, US, Canadian, Australian, and Brazilian citizens visit all 29 Schengen countries visa-free for tourism under the 90/180-day rule. Ensure your passport was issued within the last 10 years and has 3+ months validity after departure.',
    documentsChecklist: [
      'Passport valid 3+ months beyond departure & issued under 10 years ago',
      'Return ticket & proof of accommodation if requested at border',
    ],
    officialPortalUrl: 'https://travel-europe.europa.eu/etias_en',
    officialPortalLabel: 'EU ETIAS Official Site',
  },
];

export function filterCuratedVisaRules(params: {
  passportCountry: string;
  heldVisas: string[];
}): CuratedVisaRule[] {
  const passport = params.passportCountry.trim();
  const heldSet = new Set(params.heldVisas.map((v) => v.trim()));

  // Pick best rule per destination for this passport + heldVisas profile
  const matching = CURATED_VISA_RULES.filter((rule) => {
    const matchesPassport = rule.passportMatches.some(
      (p) => p.toLowerCase() === passport.toLowerCase()
    );
    if (!matchesPassport) return false;
    if (rule.requiresResidenceOrVisaAnyOf && rule.requiresResidenceOrVisaAnyOf.length > 0) {
      return rule.requiresResidenceOrVisaAnyOf.some((req) => heldSet.has(req));
    }
    return true;
  });

  // Deduplicate by destination+country preferring held-visa unlocked rules over base restricted rules
  const byDestKey = new Map<string, CuratedVisaRule>();
  for (const rule of matching) {
    const key = `${rule.destination}::${rule.country}`.toLowerCase();
    const existing = byDestKey.get(key);
    if (!existing) {
      byDestKey.set(key, rule);
    } else if (
      (rule.requiresResidenceOrVisaAnyOf?.length || 0) >
      (existing.requiresResidenceOrVisaAnyOf?.length || 0)
    ) {
      byDestKey.set(key, rule);
    }
  }

  return Array.from(byDestKey.values());
}

export function findMatchingCuratedRule(params: {
  passportCountry: string;
  heldVisas: string[];
  destination: string;
}): CuratedVisaRule | null {
  const destLower = params.destination.toLowerCase().trim();
  if (!destLower) return null;

  const available = filterCuratedVisaRules({
    passportCountry: params.passportCountry,
    heldVisas: params.heldVisas,
  });

  // 1. Exact/specific city match first (distinguishes "Sharm El Sheikh" from "Cairo")
  if (destLower.includes('sharm') || destLower.includes('sinai') || destLower.includes('dahab')) {
    const sharmMatch = available.find((r) => r.destination.toLowerCase().includes('sharm'));
    if (sharmMatch) return sharmMatch;
  }
  if (destLower.includes('cairo') || destLower.includes('giza') || destLower.includes('luxor')) {
    const cairoMatch = available.find((r) => r.destination.toLowerCase().includes('cairo'));
    if (cairoMatch) return cairoMatch;
  }

  // 2. Substring match on destination or country
  return (
    available.find(
      (r) =>
        destLower.includes(r.destination.toLowerCase().split('(')[0].trim()) ||
        destLower.includes(r.country.toLowerCase()) ||
        r.destination.toLowerCase().includes(destLower)
    ) || null
  );
}

export function inferHeldVisasFromResidence(residenceCountry?: string): string[] {
  if (!residenceCountry || residenceCountry === 'Same as passport') return [];
  const lower = residenceCountry.toLowerCase();
  if (lower.includes('united kingdom') || lower === 'uk') return ['UK eVisa / BRP'];
  if (lower.includes('united states') || lower === 'usa' || lower === 'us') {
    return ['Valid US Visa / Green Card'];
  }
  if (lower.includes('schengen') || lower.includes('europe')) {
    return ['Valid Schengen Visa'];
  }
  if (lower.includes('canada')) return ['Valid Canadian Visa'];
  if (lower.includes('uae') || lower.includes('emirates')) return ['UAE Residence Visa'];
  return [];
}

export function buildVisaPromptContext(inputs: {
  passportCountry?: string;
  residenceCountry?: string;
  heldVisas?: string[];
  visaPreference?: 'any' | 'visa_friendly';
}): string {
  if (!inputs.passportCountry) return '';
  const parts = [`Passport Nationality: ${inputs.passportCountry}`];
  if (inputs.residenceCountry && inputs.residenceCountry !== 'Same as passport') {
    parts.push(`Country of Legal Residence: ${inputs.residenceCountry}`);
  }
  if (inputs.heldVisas && inputs.heldVisas.length > 0) {
    parts.push(`Active Visas / Permits Held: ${inputs.heldVisas.join(', ')}`);
  }
  if (inputs.visaPreference === 'visa_friendly') {
    parts.push(
      'Entry Priority: STRONGLY PREFER visa-free, Visa on Arrival, quick e-Visa, or special resort-zone entry destinations (like Sharm El Sheikh Sinai stamp when applicable) and highlight entry status in entryNote.'
    );
  }
  return parts.join(' | ');
}

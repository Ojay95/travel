import { Destination, ItineraryDay, RecommendedHotel, UserInputs } from '@/src/types';
import { getSiteUrl } from '@/src/lib/seo';
import {
  buildBookingHotelUrl,
  buildFlightSearchUrl,
  buildViatorSearchUrl,
  constructSubId,
  generateTravelpayoutsLink,
} from '@/src/lib/travelpayouts';

export interface BrandedItineraryEmailParams {
  title: string;
  destination: Destination;
  selectedHotel: RecommendedHotel;
  itinerary: ItineraryDay[];
  userInputs: UserInputs;
  recipientName?: string;
  planId?: string | null;
  siteUrl?: string;
}

export function escapeHtml(value: unknown): string {
  const str = typeof value === 'string' ? value : value == null ? '' : String(value);
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function safeHttpUrl(raw: string | undefined | null, fallback = 'https://www.aventtur.com'): string {
  if (!raw || typeof raw !== 'string') return fallback;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return fallback;
  } catch {
    return fallback;
  }
}

function getTimeBadgeColors(time: string): { bg: string; color: string } {
  if (time === 'Morning') return { bg: '#fef3c7', color: '#92400e' };
  if (time === 'Afternoon') return { bg: '#e0f2fe', color: '#075985' };
  return { bg: '#e0e7ff', color: '#3730a3' };
}

export function buildBrandedItineraryEmail(params: BrandedItineraryEmailParams): {
  subject: string;
  html: string;
  text: string;
} {
  const resolvedSiteUrl = safeHttpUrl(params.siteUrl || getSiteUrl());
  const { destination, selectedHotel, itinerary, userInputs, recipientName, planId } = params;
  const cleanTitle =
    params.title?.trim() || `${userInputs.duration || itinerary.length}-Day Escape in ${destination.name}`;

  const numDays = userInputs.duration || itinerary.length || 5;
  const fallbackPartySize =
    userInputs.companions === 'Solo'
      ? 1
      : userInputs.companions === 'Couple'
      ? 2
      : userInputs.companions === 'Family'
      ? 4
      : 3;
  const adultsCount =
    typeof userInputs.adults === 'number' && userInputs.adults > 0 ? userInputs.adults : fallbackPartySize;
  const childrenCount =
    typeof userInputs.children === 'number' && userInputs.children >= 0 ? userInputs.children : 0;
  const numPeople = adultsCount + childrenCount;

  const flightCostPerPerson =
    ((destination.estimatedFlightCost?.minPrice || 0) + (destination.estimatedFlightCost?.maxPrice || 0)) / 2;
  const totalFlightCost = Math.round(flightCostPerPerson * numPeople);
  const totalHotelCost = Math.round((selectedHotel.costPerNight || 0) * numDays);
  const totalActivitiesCost = Math.round(
    itinerary.reduce(
      (acc, day) =>
        acc + (day.activities || []).reduce((sum, act) => sum + (Number(act.estimatedCost) || 0), 0),
      0
    ) * numPeople
  );
  const totalFoodCost = Math.round(
    itinerary.reduce(
      (acc, day) =>
        acc + (day.recommendedFood || []).reduce((sum, food) => sum + (Number(food.avgCost) || 0), 0),
      0
    ) * numPeople
  );
  const totalBufferCost = 150 * numPeople;
  const grandTotalEstimate =
    totalFlightCost + totalHotelCost + totalActivitiesCost + totalFoodCost + totalBufferCost;

  const openPlanUrl = safeHttpUrl(
    planId
      ? `${resolvedSiteUrl}/?share=${encodeURIComponent(planId)}`
      : `${resolvedSiteUrl}/?destination=${encodeURIComponent(destination.name)}&days=${encodeURIComponent(
          String(numDays)
        )}`
  );

  const prefilledFlightBase = buildFlightSearchUrl({
    origin: userInputs.origin || 'New York',
    destination: destination.name,
    originIata: destination.originIata,
    destinationIata: destination.destinationIata,
    departDate: userInputs.startDate,
    returnDate: userInputs.endDate,
    adults: adultsCount,
    children: childrenCount,
  });
  const prefilledHotelBase = buildBookingHotelUrl({
    query: `${selectedHotel.name} ${destination.name}`,
    checkin: userInputs.startDate,
    checkout: userInputs.endDate,
    adults: adultsCount,
    children: childrenCount,
  });
  const viatorBase = buildViatorSearchUrl(`${destination.name} ${destination.country}`);

  const flightActionUrl = safeHttpUrl(
    `${resolvedSiteUrl}${generateTravelpayoutsLink(
      prefilledFlightBase,
      constructSubId(destination.name, 'emailflight', 'digest')
    )}`
  );
  const hotelActionUrl = safeHttpUrl(
    `${resolvedSiteUrl}${generateTravelpayoutsLink(
      prefilledHotelBase,
      constructSubId(destination.name, 'emailhotel', 'digest')
    )}`
  );
  const viatorActionUrl = safeHttpUrl(
    `${resolvedSiteUrl}${generateTravelpayoutsLink(
      viatorBase,
      constructSubId(destination.name, 'emailviator', 'digest')
    )}`
  );
  const visaExplorerUrl = safeHttpUrl(
    `${resolvedSiteUrl}/visa?destination=${encodeURIComponent(
      [destination.name, destination.country].filter(Boolean).join(', ')
    )}${userInputs.passportCountry ? `&passport=${encodeURIComponent(userInputs.passportCountry)}` : ''}`
  );
  const disclosureUrl = safeHttpUrl(`${resolvedSiteUrl}/affiliate-disclosure`);

  const routeLabel =
    destination.originIata && destination.destinationIata
      ? `${userInputs.origin} (${destination.originIata}) → ${destination.name} (${destination.destinationIata})`
      : `${userInputs.origin || 'Departure'} → ${destination.name}, ${destination.country}`;

  const datesLabel =
    userInputs.startDate && userInputs.endDate
      ? `${userInputs.startDate} to ${userInputs.endDate} (${numDays} days)`
      : `${numDays} ${numDays === 1 ? 'Day' : 'Days'}`;

  const partyLabel = `${adultsCount} Adult${adultsCount === 1 ? '' : 's'}${
    childrenCount > 0 ? `, ${childrenCount} Child${childrenCount === 1 ? '' : 'ren'}` : ''
  } · ${userInputs.companions}`;

  const greetingLine = recipientName?.trim()
    ? `Hi ${escapeHtml(recipientName.trim())}, your custom itinerary is ready.`
    : 'Your custom Aventtur travel itinerary is ready.';

  const hasEntrySection = Boolean(userInputs.passportCountry || destination.entryNote);

  const dayCardsHtml = itinerary
    .map((day) => {
      const activitiesHtml = (day.activities || [])
        .map((act) => {
          const badge = getTimeBadgeColors(act.time);
          const costLabel = !act.estimatedCost || act.estimatedCost === 0 ? 'Free' : `$${act.estimatedCost}`;
          return `
            <tr>
              <td class="email-act-td" style="padding:12px 12px;border:1px solid #e2e8f0;border-radius:10px;background-color:#ffffff;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td align="left" style="padding-bottom:6px;">
                      <span style="display:inline-block;padding:3px 8px;border-radius:4px;background-color:${badge.bg};color:${badge.color};font-size:10px;font-weight:700;letter-spacing:0.6px;text-transform:uppercase;">
                        ${escapeHtml(act.time)}
                      </span>
                      ${
                        act.neighborhood
                          ? `<span style="display:inline-block;margin-left:6px;padding:3px 8px;border-radius:4px;background-color:#f1f5f9;color:#475569;font-size:10px;font-weight:600;">${escapeHtml(
                              act.neighborhood
                            )}</span>`
                          : ''
                      }
                    </td>
                    <td align="right" style="padding-bottom:6px;font-size:12px;font-weight:700;color:#0f172a;white-space:nowrap;">
                      Est: ${escapeHtml(costLabel)}
                    </td>
                  </tr>
                </table>
                <div style="font-size:15px;font-weight:700;color:#0f172a;margin-top:2px;">
                  ${escapeHtml(act.title)}
                </div>
                <div style="font-size:13px;line-height:1.55;color:#475569;margin-top:4px;">
                  ${escapeHtml(act.description)}
                </div>
                <div style="font-size:11px;font-weight:600;color:#1d4ed8;margin-top:8px;">
                  Location: ${escapeHtml(act.locationName)}
                </div>
              </td>
            </tr>
            <tr><td style="height:8px;font-size:0;line-height:0;">&nbsp;</td></tr>
          `;
        })
        .join('');

      const mealsHtml = (day.recommendedFood || [])
        .map(
          (food) => `
            <tr>
              <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;font-size:12px;color:#334155;">
                <strong style="color:#0f172a;">${escapeHtml(food.mealType)}:</strong>
                ${escapeHtml(food.dishName)} at
                <span style="color:#1d4ed8;font-weight:600;">${escapeHtml(food.venueRecommendation)}</span>
                <span style="color:#64748b;">(~$${escapeHtml(food.avgCost)})</span>
              </td>
            </tr>
          `
        )
        .join('');

      return `
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:18px;border:1px solid #e2e8f0;border-radius:14px;background-color:#f8fafc;">
          <tr>
            <td class="email-day-head-td" style="padding:16px 16px 12px 16px;border-bottom:1px solid #e2e8f0;background-color:#ffffff;border-top-left-radius:14px;border-top-right-radius:14px;">
              <div style="font-size:11px;font-weight:800;letter-spacing:1px;text-transform:uppercase;color:#2563eb;">
                Day ${escapeHtml(day.dayNumber)}
              </div>
              <div style="font-size:17px;font-weight:800;color:#0f172a;margin-top:2px;">
                ${escapeHtml(day.theme)}
              </div>
            </td>
          </tr>
          <tr>
            <td class="email-day-body-td" style="padding:12px 12px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                ${activitiesHtml}
              </table>
              ${
                mealsHtml
                  ? `
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:6px;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:10px;">
                      <tr>
                        <td style="padding:10px 12px;background-color:#f1f5f9;font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:0.6px;color:#334155;border-top-left-radius:10px;border-top-right-radius:10px;">
                          What to Eat &amp; Drink
                        </td>
                      </tr>
                      ${mealsHtml}
                    </table>
                  `
                  : ''
              }
              ${
                day.localTip
                  ? `
                    <div style="margin-top:10px;padding:10px 12px;background-color:#fffbeb;border:1px solid #fde68a;border-radius:10px;font-size:12px;line-height:1.5;color:#78350f;">
                      <strong>Insider Pro-Tip:</strong> ${escapeHtml(day.localTip)}
                    </div>
                  `
                  : ''
              }
            </td>
          </tr>
        </table>
      `;
    })
    .join('');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(cleanTitle)} — Aventtur</title>
  <style type="text/css">
    @media only screen and (max-width: 620px) {
      .email-outer-td { padding: 8px 4px !important; }
      .email-shell { border-radius: 14px !important; }
      .email-hero-td { padding: 20px 14px 20px 14px !important; }
      .email-body-td { padding: 16px 12px 8px 12px !important; }
      .email-box-td { padding: 12px 12px !important; }
      .email-days-td { padding: 8px 10px 18px 10px !important; }
      .email-day-head-td { padding: 14px 12px 10px 12px !important; }
      .email-day-body-td { padding: 10px 8px !important; }
      .email-act-td { padding: 11px 11px !important; }
      .email-footer-td { padding: 16px 14px !important; }
      .email-cta-btn { display: block !important; margin: 6px 0 !important; text-align: center !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f1f5f9;">
    <tr>
      <td align="center" class="email-outer-td" style="padding:18px 8px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="email-shell" style="max-width:680px;width:100%;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:18px;overflow:hidden;">
          
          <!-- Branded Header with Actual Footer Logo -->
          <tr>
            <td class="email-hero-td" style="background-color:#08142e;padding:24px 24px 24px 24px;color:#ffffff;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td align="left" valign="middle">
                    <img src="cid:aventtur-logo" width="216" height="49" alt="Aventtur — Dream it. Aventtur plans it." style="display:block;border:0;outline:none;text-decoration:none;max-width:100%;height:auto;" />
                  </td>
                  <td align="right" valign="middle" style="padding-left:8px;white-space:nowrap;">
                    <span style="display:inline-block;padding:5px 10px;border-radius:8px;background-color:#1e3a8a;color:#dbeafe;font-size:11px;font-weight:700;white-space:nowrap;">
                      ${escapeHtml(numDays)}-Day Itinerary
                    </span>
                  </td>
                </tr>
              </table>

              <div style="margin-top:18px;font-size:13px;color:#cbd5e1;">
                ${greetingLine}
              </div>
              <h1 style="margin:6px 0 0 0;font-size:23px;line-height:1.25;font-weight:800;color:#ffffff;">
                ${escapeHtml(cleanTitle)}
              </h1>
              <div style="margin-top:8px;font-size:13px;color:#93c5fd;">
                ${escapeHtml(destination.name)}, ${escapeHtml(destination.country)} &bull; Stay: <strong style="color:#ffffff;">${escapeHtml(selectedHotel.name)}</strong>
              </div>
            </td>
          </tr>

          <!-- Overview & Budget -->
          <tr>
            <td class="email-body-td" style="padding:20px 24px 8px 24px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;">
                <tr>
                  <td class="email-box-td" style="padding:14px 16px;border-bottom:1px solid #e2e8f0;">
                    <div style="font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:0.8px;color:#64748b;">Route</div>
                    <div style="font-size:13px;font-weight:700;color:#0f172a;margin-top:2px;">${escapeHtml(routeLabel)}</div>
                  </td>
                </tr>
                <tr>
                  <td style="padding:14px 16px;border-bottom:1px solid #e2e8f0;">
                    <div style="font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:0.8px;color:#64748b;">Travel Window &amp; Party</div>
                    <div style="font-size:13px;font-weight:700;color:#0f172a;margin-top:2px;">
                      ${escapeHtml(datesLabel)} &bull; ${escapeHtml(partyLabel)}
                    </div>
                  </td>
                </tr>
                <tr>
                  <td style="padding:14px 16px;">
                    <div style="font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:0.8px;color:#64748b;">Estimated Total Budget (${escapeHtml(userInputs.budgetCategory)} Tier)</div>
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:6px;font-size:12px;color:#475569;">
                      <tr>
                        <td style="padding:3px 0;">Flights (${escapeHtml(numPeople)}x)</td>
                        <td align="right" style="font-weight:700;color:#0f172a;">$${totalFlightCost.toLocaleString()}</td>
                      </tr>
                      <tr>
                        <td style="padding:3px 0;">Hotel (${escapeHtml(selectedHotel.name)}, ${escapeHtml(numDays)} nights)</td>
                        <td align="right" style="font-weight:700;color:#0f172a;">$${totalHotelCost.toLocaleString()}</td>
                      </tr>
                      <tr>
                        <td style="padding:3px 0;">Activities &amp; Sightseeing</td>
                        <td align="right" style="font-weight:700;color:#0f172a;">$${totalActivitiesCost.toLocaleString()}</td>
                      </tr>
                      <tr>
                        <td style="padding:3px 0;">Dining &amp; Local Transit Buffer</td>
                        <td align="right" style="font-weight:700;color:#0f172a;">$${(totalFoodCost + totalBufferCost).toLocaleString()}</td>
                      </tr>
                      <tr>
                        <td style="padding-top:8px;border-top:1px solid #cbd5e1;font-size:14px;font-weight:800;color:#0f172a;">Total Estimated Budget</td>
                        <td align="right" style="padding-top:8px;border-top:1px solid #cbd5e1;font-size:16px;font-weight:900;color:#2563eb;">$${grandTotalEstimate.toLocaleString()}</td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Primary Action Buttons -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:16px;">
                <tr>
                  <td align="center" style="padding-bottom:10px;">
                    <a href="${escapeHtml(openPlanUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:13px 24px;background-color:#2563eb;color:#ffffff;font-size:13px;font-weight:800;text-decoration:none;border-radius:10px;">
                      Open Interactive Workspace in Aventtur
                    </a>
                  </td>
                </tr>
                <tr>
                  <td align="center" style="font-size:12px;">
                    <a href="${escapeHtml(flightActionUrl)}" target="_blank" rel="noopener noreferrer" class="email-cta-btn" style="display:inline-block;margin:4px;padding:9px 14px;background-color:#ffffff;border:1px solid #cbd5e1;color:#0f172a;font-weight:700;text-decoration:none;border-radius:8px;">
                      Search Pre-Filled Flights
                    </a>
                    <a href="${escapeHtml(hotelActionUrl)}" target="_blank" rel="noopener noreferrer" class="email-cta-btn" style="display:inline-block;margin:4px;padding:9px 14px;background-color:#ffffff;border:1px solid #cbd5e1;color:#0f172a;font-weight:700;text-decoration:none;border-radius:8px;">
                      Check ${escapeHtml(selectedHotel.name)}
                    </a>
                    <a href="${escapeHtml(viatorActionUrl)}" target="_blank" rel="noopener noreferrer" class="email-cta-btn" style="display:inline-block;margin:4px;padding:9px 14px;background-color:#ffffff;border:1px solid #cbd5e1;color:#0f172a;font-weight:700;text-decoration:none;border-radius:8px;">
                      Browse Guided Tours
                    </a>
                  </td>
                </tr>
              </table>

              ${
                hasEntrySection
                  ? `
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:18px;background-color:#eff6ff;border:1px solid #bfdbfe;border-radius:12px;">
                      <tr>
                        <td style="padding:14px 16px;">
                          <div style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:0.8px;color:#1d4ed8;">
                            Entry &amp; Visa Readiness${
                              userInputs.passportCountry
                                ? ` · ${escapeHtml(userInputs.passportCountry)} Passport`
                                : ''
                            }
                          </div>
                          ${
                            destination.entryNote
                              ? `<div style="font-size:12px;line-height:1.5;color:#1e3a8a;margin-top:6px;">${escapeHtml(
                                  destination.entryNote
                                )}</div>`
                              : ''
                          }
                          <div style="margin-top:8px;">
                            <a href="${escapeHtml(visaExplorerUrl)}" target="_blank" rel="noopener noreferrer" style="font-size:12px;font-weight:700;color:#2563eb;text-decoration:underline;">
                              View full visa process &amp; city-zone rules in Aventtur Visa Explorer &rarr;
                            </a>
                          </div>
                        </td>
                      </tr>
                    </table>
                  `
                  : ''
              }
            </td>
          </tr>

          <!-- Day-by-Day Itinerary -->
          <tr>
            <td class="email-days-td" style="padding:12px 24px 24px 24px;">
              <div style="font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:1px;color:#64748b;margin-top:4px;">
                Day-by-Day Schedule
              </div>
              ${dayCardsHtml}
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td class="email-footer-td" style="padding:20px 24px;background-color:#f8fafc;border-top:1px solid #e2e8f0;font-size:11px;line-height:1.6;color:#64748b;">
              <div>
                <strong>Planning Notice:</strong> Flight and accommodation amounts are planning estimates, not live quotes. Entry rules, visa fees, and city exceptions can change—verify requirements with your destination's official embassy portal and IATA Timatic before booking.
              </div>
              <div style="margin-top:8px;">
                Sent by <strong>Aventtur</strong> (<a href="mailto:info@aventtur.com" style="color:#2563eb;text-decoration:none;">info@aventtur.com</a>) &bull;
                <a href="${escapeHtml(disclosureUrl)}" target="_blank" rel="noopener noreferrer" style="color:#2563eb;text-decoration:underline;">Affiliate Disclosure</a>
              </div>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const dayTextBlocks = itinerary
    .map((day) => {
      const acts = (day.activities || [])
        .map(
          (a) =>
            `  - [${a.time}] ${a.title} (${a.locationName}) — ${
              a.estimatedCost ? `$${a.estimatedCost}` : 'Free'
            }\n    ${a.description}`
        )
        .join('\n');
      const meals = (day.recommendedFood || [])
        .map((f) => `  - ${f.mealType}: ${f.dishName} at ${f.venueRecommendation} (~$${f.avgCost})`)
        .join('\n');
      return `DAY ${day.dayNumber}: ${day.theme}\n${acts}${meals ? `\nMeals:\n${meals}` : ''}${
        day.localTip ? `\nInsider Tip: ${day.localTip}` : ''
      }`;
    })
    .join('\n\n');

  const text = [
    `AVENTTUR — ${cleanTitle}`,
    `${destination.name}, ${destination.country} | Stay: ${selectedHotel.name}`,
    `Route: ${routeLabel}`,
    `Window: ${datesLabel} | Party: ${partyLabel}`,
    `Estimated Total Budget: $${grandTotalEstimate.toLocaleString()} (${userInputs.budgetCategory} tier)`,
    userInputs.passportCountry || destination.entryNote
      ? `\nEntry & Visa Readiness${userInputs.passportCountry ? ` (${userInputs.passportCountry})` : ''}: ${
          destination.entryNote || ''
        }\nVerify rules: ${visaExplorerUrl}`
      : '',
    `\nOpen Interactive Plan: ${openPlanUrl}`,
    `Flights: ${flightActionUrl}`,
    `Hotel: ${hotelActionUrl}`,
    `\n${dayTextBlocks}`,
    `\n---\nPlanning Notice: Costs are estimates, not live quotes. Always check official visa rules and live provider rates before booking.\nQuestions? info@aventtur.com`,
  ]
    .filter(Boolean)
    .join('\n');

  return {
    subject: `Your Aventtur Itinerary: ${cleanTitle}`,
    html,
    text,
  };
}

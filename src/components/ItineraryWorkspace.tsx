"use client";

import React, { useState } from 'react';
import { Destination, ItineraryDay, RecommendedHotel, UserInputs, VisaLookupResult } from '../types';
import { 
  Calendar, Check, Edit, ArrowLeft, 
  MapPin, Coffee, Utensils, Lightbulb, ClipboardList, 
  Sparkles, DollarSign, Bookmark, Share2, 
  Compass, AlertTriangle, X, ExternalLink, Plane, Hotel,
  FolderUp, Copy, Ticket, RefreshCw, Car, Smartphone, ShieldCheck, Mail, Send
} from 'lucide-react';
import { PASSPORT_OPTIONS, VISA_STATUS_META } from '../lib/visaData';
import { motion, AnimatePresence } from 'motion/react';
import { auth } from '../lib/firebase';
import {
  generateTravelpayoutsLink,
  constructSubId,
  buildBookingHotelUrl,
  buildFlightSearchUrl,
  buildViatorSearchUrl,
  buildTripadvisorSearchUrl,
  buildAirportTransferUrl,
  buildCarRentalUrl,
  buildEsimUrl,
} from '../lib/travelpayouts';
import { trackEvent } from '../lib/analytics';
import TripadvisorEnrichment from './TripadvisorEnrichment';

export interface AutoEmailNotice {
  status: 'sending' | 'sent' | 'error' | 'unconfigured';
  email?: string;
  message?: string;
  usedSandboxSender?: boolean;
}

interface ItineraryWorkspaceProps {
  destination: Destination;
  itinerary: ItineraryDay[];
  userInputs: UserInputs;
  selectedHotel: RecommendedHotel;
  onBack: () => void;
  backLabel?: string;
  onSavePlan: (title: string, updatedDays: ItineraryDay[]) => Promise<string | void> | void;
  onRemixDay: (dayNumber: number, prompt: string) => Promise<void>;
  onSwapActivity?: (dayNumber: number, slotTime: 'Morning' | 'Afternoon' | 'Evening', currentTitle: string) => Promise<void>;
  onChangeHotel?: (hotel: RecommendedHotel) => void;
  swappingSlotKey?: string | null;
  isRemixing: boolean;
  remixError?: string;
  isSharedView?: boolean;
  onClonePlan?: () => void;
  userLoggedIn?: boolean;
  userEmail?: string;
  activePlanId?: string | null;
  autoEmailNotice?: AutoEmailNotice | null;
  onDismissAutoEmailNotice?: () => void;
}



const VIATOR_TOUR_CATEGORIES = [
  {
    id: 'private-local-guide',
    label: 'Private Local Guide',
    querySuffix: 'private tour local guide',
    description: 'Custom walking tours and neighborhood insights led by independent local guides.',
  },
  {
    id: 'food-culinary',
    label: 'Food & Culinary Tours',
    querySuffix: 'food tour tasting',
    description: 'Street food walks, market tastings, and regional cooking experiences.',
  },
  {
    id: 'cultural-landmarks',
    label: 'Museums & Skip-the-Line',
    querySuffix: 'skip the line cultural tour',
    description: 'Priority entry passes and guided visits to top historical landmarks.',
  },
  {
    id: 'day-trips',
    label: 'Day Trips & Excursions',
    querySuffix: 'day trip excursion',
    description: 'Full-day guided trips to nearby scenic parks, ruins, and coastal towns.',
  },
] as const;

export default function ItineraryWorkspace({
  destination,
  itinerary,
  userInputs,
  selectedHotel,
  onBack,
  backLabel = "Back to matches",
  onSavePlan,
  onRemixDay,
  onSwapActivity,
  onChangeHotel,
  swappingSlotKey,
  isRemixing,
  remixError,
  isSharedView = false,
  onClonePlan,
  userLoggedIn = false,
  userEmail,
  activePlanId,
  autoEmailNotice,
  onDismissAutoEmailNotice,
}: ItineraryWorkspaceProps) {
  const defaultRecipientEmail =
    userEmail && userEmail !== 'guest'
      ? userEmail
      : userInputs.recipientEmail && userInputs.recipientEmail !== 'guest'
      ? userInputs.recipientEmail
      : '';

  const [activeDay, setActiveDay] = useState<number>(1);
  const [localDays, setLocalDays] = useState<ItineraryDay[]>(itinerary);
  const [tripTitle, setTripTitle] = useState(`${userInputs.duration}-Day Escape in ${destination.name}`);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  
  // Link sharing state variables
  const [isShareCopied, setIsShareCopied] = useState(false);
  const [shareFallbackUrl, setShareFallbackUrl] = useState<string | null>(null);

  // Email itinerary modal states
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [emailRecipient, setEmailRecipient] = useState(defaultRecipientEmail);
  const [emailRecipientName, setEmailRecipientName] = useState('');
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [emailModalFeedback, setEmailModalFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
    detail?: string;
  } | null>(null);

  // Dynamic user notes per day
  const [dayNotes, setDayNotes] = useState<Record<number, string>>(
    itinerary.reduce((acc, curr) => {
      acc[curr.dayNumber] = curr.notes || '';
      return acc;
    }, {} as Record<number, string>)
  );

  // Remix input text for active day
  const [remixPrompt, setRemixPrompt] = useState('');
  const [isSaved, setIsSaved] = useState(false);

  // Concierge booking states
  const [bookingModalType, setBookingModalType] = useState<'flights' | 'hotels' | 'guide' | null>(null);
  const [selectedTourCategory, setSelectedTourCategory] = useState<string>(VIATOR_TOUR_CATEGORIES[0].id);
  
  // Custom airline class state for flights search
  const [cabinClass, setCabinClass] = useState<'economy' | 'business'>('economy');
  const [stops, setStops] = useState<'all' | 'direct'>('all');

  // Entry & Visa Readiness widget state
  const [workspacePassport, setWorkspacePassport] = useState<string>(userInputs.passportCountry || 'Nigeria');
  const [visaCheckLoading, setVisaCheckLoading] = useState(false);
  const [visaCheckError, setVisaCheckError] = useState<string | null>(null);
  const [visaCheckResult, setVisaCheckResult] = useState<VisaLookupResult | null>(null);

  const runWorkspaceVisaCheck = async () => {
    setVisaCheckLoading(true);
    setVisaCheckError(null);
    try {
      const destString = [destination.name, destination.country].filter(Boolean).join(', ');
      const res = await fetch('/api/visa-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          passportCountry: workspacePassport,
          residenceCountry: userInputs.residenceCountry || 'Same as passport',
          heldVisas: userInputs.heldVisas || [],
          origin: userInputs.origin || '',
          destination: destString,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Could not load visa guidance.');
      }
      setVisaCheckResult(data as VisaLookupResult);
    } catch (err: any) {
      setVisaCheckError(err?.message || 'Unable to verify visa steps.');
    } finally {
      setVisaCheckLoading(false);
    }
  };

  const getUserIdOrSessionId = () => {
    const currentUser = auth.currentUser;
    if (currentUser) {
      return currentUser.uid.substring(0, 10);
    }
    if (typeof window !== 'undefined') {
      let sessId = sessionStorage.getItem('aventur_session_id');
      if (!sessId) {
        sessId = 'sess' + Math.random().toString(36).substring(2, 8);
        sessionStorage.setItem('aventur_session_id', sessId);
      }
      return sessId;
    }
    return 'sessguest';
  };

  const getDynamicBookingLink = (baseUrl: string, travelType: string) => {
    const session = getUserIdOrSessionId();
    const subId = constructSubId(destination.name, travelType, session);
    return generateTravelpayoutsLink(baseUrl, subId);
  };

  const triggerSimulatedAffiliateClick = (type: 'flight' | 'hotel' | 'activity' | 'food' | 'guide' | 'supporter', title: string, basePayout: number) => {
    trackEvent('outbound_booking_click', {
      partner_type: type,
      item_label: title,
      destination: destination.name,
    });
    // Affiliate clicks are also logged server-side in /api/redirect without exposing commission data to travelers.
  };

  // Sync state if itinerary prop updates from a remix
  React.useEffect(() => {
    setLocalDays(itinerary);
    // update notes if a newly remixed day comes in
    setDayNotes(prev => {
      const updated = { ...prev };
      itinerary.forEach(d => {
        if (updated[d.dayNumber] === undefined || d.notes) {
          updated[d.dayNumber] = d.notes || '';
        }
      });
      return updated;
    });
  }, [itinerary]);

  const activeDayIndex = activeDay - 1;
  const currentDay = localDays[activeDayIndex] || localDays[0];

  const handleToggleActivity = (time: string) => {
    setLocalDays(prevDays =>
      prevDays.map(d =>
        d.dayNumber === activeDay
          ? {
              ...d,
              activities: d.activities.map(act =>
                act.time === time ? { ...act, completed: !act.completed } : act
              )
            }
          : d
      )
    );
    setIsSaved(false);
  };

  const handleToggleFood = (mealType: string) => {
    setLocalDays(prevDays =>
      prevDays.map(d =>
        d.dayNumber === activeDay
          ? {
              ...d,
              recommendedFood: d.recommendedFood.map(food =>
                food.mealType === mealType ? { ...food, completed: !food.completed } : food
              )
            }
          : d
      )
    );
    setIsSaved(false);
  };

  const handleNoteChange = (text: string) => {
    setDayNotes(prev => ({ ...prev, [activeDay]: text }));
    // update in localDays to keep sync
    setLocalDays(prevDays => 
      prevDays.map(d => d.dayNumber === activeDay ? { ...d, notes: text } : d)
    );
    setIsSaved(false);
  };

  const triggerRemix = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!remixPrompt.trim() || isRemixing) return;
    await onRemixDay(activeDay, remixPrompt);
    setRemixPrompt('');
  };

  // Pricing calculations
  const numDays = userInputs.duration || 5;
  const fallbackPartySize =
    userInputs.companions === 'Solo'
      ? 1
      : userInputs.companions === 'Couple'
      ? 2
      : userInputs.companions === 'Family'
      ? 4
      : 3;
  const adultsCount = typeof userInputs.adults === 'number' && userInputs.adults > 0 ? userInputs.adults : fallbackPartySize;
  const childrenCount = typeof userInputs.children === 'number' && userInputs.children >= 0 ? userInputs.children : 0;
  const numPeople = adultsCount + childrenCount;

  const prefilledFlightUrl = buildFlightSearchUrl({
    origin: userInputs.origin,
    destination: destination.name,
    originIata: destination.originIata,
    destinationIata: destination.destinationIata,
    departDate: userInputs.startDate,
    returnDate: userInputs.endDate,
    adults: adultsCount,
    children: childrenCount,
  });

  const prefilledHotelUrl = buildBookingHotelUrl({
    query: `${selectedHotel.name} ${destination.name}`,
    checkin: userInputs.startDate,
    checkout: userInputs.endDate,
    adults: adultsCount,
    children: childrenCount,
  });

  const flightCostPerPerson = (destination.estimatedFlightCost.minPrice + destination.estimatedFlightCost.maxPrice) / 2;
  const totalFlightCost = Math.round(flightCostPerPerson * numPeople);
  
  const totalHotelCost = Math.round(selectedHotel.costPerNight * numDays);

  // Activities cost calculations
  const totalActivitiesCost = Math.round(
    localDays.reduce((acc, day) => {
      const dayActs = day.activities.reduce((sum, act) => sum + act.estimatedCost, 0);
      return acc + dayActs;
    }, 0) * numPeople
  );

  // Food cost calculations
  const totalFoodCost = Math.round(
    localDays.reduce((acc, day) => {
      const dayFood = day.recommendedFood.reduce((sum, f) => sum + f.avgCost, 0);
      return acc + dayFood;
    }, 0) * numPeople
  );

  const totalBufferCost = 150 * numPeople;
  const grandTotalEstimate = totalFlightCost + totalHotelCost + totalActivitiesCost + totalFoodCost + totalBufferCost;
  const budgetDelta =
    typeof userInputs.targetBudget === 'number' && userInputs.targetBudget > 0
      ? userInputs.targetBudget - grandTotalEstimate
      : null;

  // Calculation of completeness percentage
  const totalActivitiesCount = localDays.reduce((acc, d) => acc + d.activities.length, 0) || 1;
  const completedActivitiesCount = localDays.reduce(
    (acc, d) => acc + d.activities.filter(a => a.completed).length,
    0
  );
  const completionPercent = Math.min(100, Math.round((completedActivitiesCount / totalActivitiesCount) * 100));

  const handleSave = async () => {
    await onSavePlan(tripTitle, localDays);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
  };

  const copyShareLink = async () => {
    setShareFallbackUrl(null);
    const savedId = await onSavePlan(tripTitle, localDays);
    const resolvedId = (typeof savedId === 'string' && savedId) || activePlanId || `plan-${Date.now()}`;
    const targetUrl = `${window.location.origin}?share=${resolvedId}`;

    try {
      await navigator.clipboard.writeText(targetUrl);
      setIsShareCopied(true);
      setTimeout(() => setIsShareCopied(false), 3000);
    } catch (err) {
      console.error("Clipboard copy error:", err);
      setShareFallbackUrl(targetUrl);
    }
  };

  const exportPlanAsJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify({
      tripTitle,
      destination,
      selectedHotel,
      userInputs,
      localDays,
      createdAt: new Date().toISOString()
    }, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `${tripTitle.toLowerCase().replace(/[^a-z0-9]/g, '-')}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleOpenEmailModal = () => {
    setEmailModalFeedback(null);
    if (!emailRecipient && defaultRecipientEmail) {
      setEmailRecipient(defaultRecipientEmail);
    }
    setIsEmailModalOpen(true);
  };

  const handleSendItineraryEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedEmail = emailRecipient.trim();
    if (!cleanedEmail || isSendingEmail) return;

    setIsSendingEmail(true);
    setEmailModalFeedback(null);

    try {
      const res = await fetch('/api/send-itinerary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toEmail: cleanedEmail,
          recipientName: emailRecipientName.trim() || undefined,
          title: tripTitle,
          destination,
          selectedHotel,
          itinerary: localDays,
          userInputs,
          planId: activePlanId,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Could not send itinerary email right now.');
      }

      trackEvent('itinerary_emailed', {
        destination: destination.name,
        duration: userInputs.duration,
        manual: true,
      });

      setEmailModalFeedback({
        type: 'success',
        text: `Itinerary sent to ${cleanedEmail}.`,
        detail: data?.usedSandboxSender
          ? 'Delivered via Resend test sender (onboarding@resend.dev) while aventtur.com DNS verification is pending.'
          : `Delivered from ${data?.fromUsed || 'trips@aventtur.com'}.`,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unable to send itinerary email.';
      setEmailModalFeedback({
        type: 'error',
        text: message,
      });
    } finally {
      setIsSendingEmail(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="space-y-6 relative"
    >

      {/* Header and Controls */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <button
            onClick={onBack}
            className="flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-blue-700 transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> {backLabel}
          </button>
          
          <div className="flex items-center gap-2 mt-2 group">
            {isEditingTitle ? (
              <input
                type="text"
                value={tripTitle}
                onChange={(e) => {
                  setTripTitle(e.target.value);
                  setIsSaved(false);
                }}
                onBlur={() => setIsEditingTitle(false)}
                onKeyDown={(e) => e.key === 'Enter' && setIsEditingTitle(false)}
                className="text-2xl font-display font-extrabold text-slate-900 border-b-2 border-blue-600 focus:outline-none bg-transparent"
                autoFocus
              />
            ) : (
              <h1 className="text-2xl font-display font-extrabold text-slate-900 flex items-center gap-2">
                {tripTitle}
                <button
                  type="button"
                  onClick={() => setIsEditingTitle(true)}
                  aria-label="Edit trip title"
                  title="Edit trip title"
                  className="p-1.5 opacity-100 md:opacity-0 md:group-hover:opacity-100 focus:opacity-100 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition text-slate-400 cursor-pointer"
                >
                  <Edit className="w-4 h-4" />
                </button>
              </h1>
            )}
          </div>
          <p className="text-sm text-slate-500 mt-0.5 font-sans">
            Destination: <span className="font-semibold text-slate-800">{destination.name}, {destination.country}</span> &bull; Stay: <span className="font-semibold text-blue-800">{selectedHotel.name}</span>
          </p>
        </div>

        {/* Global Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Completion Badge */}
          <div className="hidden sm:flex items-center gap-2 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200">
            <ClipboardList className="w-4 h-4 text-blue-600" />
            <div className="text-xs">
              <span className="font-bold text-slate-950 font-display">{completionPercent}%</span> Checked
            </div>
            <div className="w-16 h-2 bg-slate-200 rounded-full overflow-hidden">
              <div 
                className="h-full bg-blue-600 rounded-full transition-all duration-300" 
                style={{ width: `${completionPercent}%` }} 
              />
            </div>
          </div>

          <button
            onClick={exportPlanAsJSON}
            title="Download itinerary backup file (JSON)"
            className="p-2.5 rounded-xl bg-white border border-slate-200 shadow-xs hover:bg-slate-50 text-slate-700 cursor-pointer transition flex items-center gap-1.5 text-sm font-sans"
          >
            <FolderUp className="w-4 h-4 text-blue-600" />
            <span className="hidden sm:inline font-bold">Export Backup</span>
          </button>

          {/* Secure Cloud Link Sharing */}
          <button
            onClick={copyShareLink}
            title="Create and copy a link to share with co-travelers"
            className={`p-2.5 rounded-xl border shadow-xs cursor-pointer transition flex items-center gap-1.5 text-sm font-sans ${
              isShareCopied 
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
                : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
            }`}
          >
            <Share2 className={`w-4 h-4 ${isShareCopied ? 'text-emerald-600' : 'text-blue-600'}`} />
            <span className="font-bold">{isShareCopied ? 'Link Copied!' : 'Share Link'}</span>
          </button>

          {/* Email Delivery */}
          <button
            type="button"
            id="btn-email-itinerary"
            onClick={handleOpenEmailModal}
            title="Send a copy of this itinerary by email"
            className="p-2.5 rounded-xl bg-white border border-slate-200 shadow-xs hover:bg-slate-50 text-slate-700 cursor-pointer transition flex items-center gap-1.5 text-sm font-sans"
          >
            <Mail className="w-4 h-4 text-blue-600" />
            <span className="font-bold">Email Itinerary</span>
          </button>

          {isSharedView && onClonePlan && (
            <button
              onClick={onClonePlan}
              className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-display font-extrabold text-sm flex items-center gap-1.5 shadow-md shadow-amber-500/10 cursor-pointer transition"
            >
              <Copy className="w-4 h-4" />
              <span>Clone & Customize</span>
            </button>
          )}

          {!isSharedView && (
            <button
              onClick={handleSave}
              id="btn-save-trip"
              className={`px-4 py-2.5 rounded-xl font-display font-extrabold text-sm flex items-center gap-1.5 shadow-md shadow-blue-500/10 cursor-pointer transition ${
                isSaved 
                  ? 'bg-emerald-600 text-white' 
                  : 'bg-blue-600 text-white hover:bg-blue-700'
              }`}
            >
              {isSaved ? <Check className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
              <span>{isSaved ? 'Saved!' : 'Save Itinerary'}</span>
            </button>
          )}
        </div>
      </div>

      {shareFallbackUrl && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-blue-900">
          <div className="min-w-0">
            <span className="font-bold">Share URL ready: </span>
            <span className="font-mono break-all select-all">{shareFallbackUrl}</span>
          </div>
          <button
            type="button"
            onClick={() => setShareFallbackUrl(null)}
            className="text-blue-700 font-bold hover:underline shrink-0 self-end sm:self-auto cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {autoEmailNotice && (
        <div
          className={`rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs border ${
            autoEmailNotice.status === 'sent'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : autoEmailNotice.status === 'sending'
              ? 'bg-blue-50 border-blue-200 text-blue-900'
              : 'bg-amber-50 border-amber-200 text-amber-950'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Mail className="w-4 h-4 shrink-0" />
            <span className="font-medium">
              {autoEmailNotice.status === 'sending' &&
                `Sending your itinerary to ${autoEmailNotice.email}...`}
              {autoEmailNotice.status === 'sent' &&
                `Itinerary emailed to ${autoEmailNotice.email}${
                  autoEmailNotice.usedSandboxSender ? ' (via Resend test sender).' : '.'
                }`}
              {(autoEmailNotice.status === 'error' || autoEmailNotice.status === 'unconfigured') &&
                (autoEmailNotice.message || `Could not auto-send email to ${autoEmailNotice.email}.`)}
            </span>
          </div>
          {onDismissAutoEmailNotice && autoEmailNotice.status !== 'sending' && (
            <button
              type="button"
              onClick={onDismissAutoEmailNotice}
              className="font-bold hover:underline shrink-0 self-end sm:self-auto cursor-pointer"
            >
              Dismiss
            </button>
          )}
        </div>
      )}

      {/* Main Grid Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Day timeline selector (Left bar, vertical steps) */}
        <div className="col-span-1 lg:col-span-3 flex flex-row lg:flex-col overflow-x-auto lg:overflow-x-visible gap-2 pb-2 lg:pb-0 h-fit lg:sticky lg:top-20 bg-slate-100/70 p-2 rounded-2xl border border-slate-200">
          <div className="hidden lg:block px-3 py-2 text-xs font-black text-slate-400 uppercase tracking-widest border-b border-slate-200 mb-2">
            Timeline Days
          </div>
          {localDays.map((day) => {
            const isActive = day.dayNumber === activeDay;
            return (
              <button
                key={day.dayNumber}
                id={`day-nav-${day.dayNumber}`}
                onClick={() => setActiveDay(day.dayNumber)}
                className={`flex-shrink-0 text-left p-3 rounded-xl transition flex lg:items-center gap-3 w-40 lg:w-full cursor-pointer ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-500/10'
                    : 'bg-white lg:bg-transparent hover:bg-slate-200/60 text-slate-700 border border-slate-200 lg:border-none'
                }`}
              >
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                  isActive ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-800'
                }`}>
                  D{day.dayNumber}
                </div>
                <div className="min-w-0">
                  <span className="text-xs font-bold block font-display">Day {day.dayNumber}</span>
                  <span className={`text-[10px] truncate block mt-0.5 ${isActive ? 'text-blue-100' : 'text-slate-500'}`}>
                    {day.theme}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Timelines Workspace & Daily Actions (Center) */}
        <div className="col-span-1 lg:col-span-6 space-y-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeDay}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              {/* Day Headline */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-md space-y-2">
                <span className="text-xs font-bold text-blue-700 uppercase tracking-widest font-display">
                  Active Day Plan
                </span>
                <h2 className="text-2xl font-display font-extrabold text-slate-900 mt-1 flex items-baseline gap-2">
                  Day {activeDay}: <span className="text-blue-800 font-bold block sm:inline text-lg">{currentDay.theme}</span>
                </h2>
                <p className="text-[11px] text-slate-500 leading-relaxed pt-1">
                  Itineraries are generated by AI and can contain mistakes. Check opening times, visas and travel advice before you go.
                </p>
              </div>

              {/* Travelpayouts Affiliate Booking Gateways */}
              <div className="bg-gradient-to-r from-blue-50/60 via-indigo-50/60 to-slate-50 border border-indigo-100 p-5 rounded-2xl shadow-xs space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase text-indigo-700 block tracking-widest leading-none">
                      External Booking Links
                    </span>
                    {destination.originIata && destination.destinationIata && (
                      <span className="text-[10px] font-mono font-bold text-blue-800 bg-white px-2 py-0.5 rounded border border-blue-200">
                        {destination.originIata} &rarr; {destination.destinationIata}
                      </span>
                    )}
                    {userInputs.startDate && userInputs.endDate && (
                      <span className="text-[10px] font-semibold text-slate-600 bg-white px-2 py-0.5 rounded border border-slate-200">
                        {userInputs.startDate} &ndash; {userInputs.endDate}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] font-semibold text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200">
                    Partner Links
                  </span>
                </div>
                <div className="flex flex-col sm:flex-row gap-3">
                  <a
                    href={getDynamicBookingLink(prefilledFlightUrl, 'flight')}
                    onClick={() => triggerSimulatedAffiliateClick('flight', `Flights to ${destination.name}`, 1.50)}
                    target="_blank"
                    rel="sponsored noopener noreferrer"
                    className="flex-1 bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 font-extrabold py-2.5 px-4 rounded-xl shadow-xs text-xs transition-all flex items-center justify-center gap-2 hover:border-blue-300 hover:text-blue-700 whitespace-nowrap"
                  >
                    <Plane className="w-4 h-4 text-blue-600 shrink-0" />
                    <span>Book Flights on Booking.com</span>
                  </a>
                  <a
                    href={getDynamicBookingLink(prefilledHotelUrl, 'hotel')}
                    onClick={() => triggerSimulatedAffiliateClick('hotel', selectedHotel.name, 55.00)}
                    target="_blank"
                    rel="sponsored noopener noreferrer"
                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-extrabold py-2.5 px-4 rounded-xl shadow-md text-xs transition-all flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    <Hotel className="w-4 h-4 text-white shrink-0" />
                    <span>Check Stay on Booking.com</span>
                  </a>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Affiliate disclosure: Links to Booking.com, Tripadvisor, Viator, and partner sites may earn Aventtur a commission at no extra cost to you.{' '}
                  <a href="/affiliate-disclosure" className="underline hover:text-blue-700 font-medium">
                    Learn more
                  </a>.
                </p>
              </div>

              {/* Time Blocks List */}
              <div className="space-y-4">
                {currentDay.activities.map((act) => {
                  const isChecked = !!act.completed;
                  const slotKey = `${activeDay}-${act.time}`;
                  const isSwappingThisSlot = swappingSlotKey === slotKey;
                  const isTicketedExcursion =
                    act.bookingCategory === 'ticketed_tour' ||
                    (!act.bookingCategory && act.estimatedCost > 0);
                  return (
                    <div
                      key={act.time}
                      id={`act-block-${activeDay}-${act.time}`}
                      className={`p-5 rounded-2xl border transition bg-white flex items-start gap-4 ${
                        isChecked ? 'border-blue-200 bg-blue-50/15 shadow-xs' : 'border-slate-200'
                      }`}
                    >
                      {/* Interactive checkbox */}
                      <button
                        type="button"
                        id={`chk-act-${activeDay}-${act.time}`}
                        onClick={() => handleToggleActivity(act.time)}
                        aria-label={`Mark ${act.title} complete`}
                        className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 cursor-pointer transition ${
                          isChecked 
                            ? 'bg-blue-600 border-blue-600 text-white shadow-sm' 
                            : 'border-slate-300 hover:border-slate-400 bg-white'
                        }`}
                      >
                        {isChecked && <Check className="w-4 h-4 font-bold" />}
                      </button>

                      {/* Info Panel */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`text-xs font-bold px-2 py-0.5 rounded uppercase tracking-wider ${
                              act.time === 'Morning' 
                                ? 'bg-amber-100 text-amber-800' 
                                : act.time === 'Afternoon' 
                                ? 'bg-sky-100 text-sky-800' 
                                : 'bg-indigo-100 text-indigo-800'
                            }`}>
                              {act.time}
                            </span>
                            {act.neighborhood && (
                              <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                                {act.neighborhood}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2.5">
                            {onSwapActivity && !isSharedView && (
                              <button
                                type="button"
                                disabled={isSwappingThisSlot || isRemixing}
                                onClick={() => onSwapActivity(activeDay, act.time, act.title)}
                                title={`Swap ${act.time} activity`}
                                className="text-[11px] font-bold text-slate-600 hover:text-blue-700 bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-200 px-2 py-1 rounded-lg transition inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                              >
                                <RefreshCw className={`w-3 h-3 ${isSwappingThisSlot ? 'animate-spin text-blue-600' : ''}`} />
                                <span>{isSwappingThisSlot ? 'Swapping...' : 'Swap'}</span>
                              </button>
                            )}
                            <span className="text-xs font-bold text-slate-400 tabular-nums">
                              Est: <span className="text-slate-900 font-black">{act.estimatedCost === 0 ? 'Free' : `$${act.estimatedCost}`}</span>
                            </span>
                          </div>
                        </div>

                        <h3 className={`text-base font-bold mt-2 text-slate-950 font-display ${isChecked ? 'line-through text-slate-400' : ''}`}>
                          {act.title}
                        </h3>

                        <p className={`text-sm text-slate-600 mt-1.5 leading-relaxed ${isChecked ? 'text-slate-400 bg-transparent' : ''}`}>
                          {act.description}
                        </p>

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mt-3.5 pt-3 border-t border-slate-100">
                          <div className="flex items-center flex-wrap gap-2.5 text-xs text-blue-700 font-semibold">
                            <div className="flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5 shrink-0" />
                              <span>{act.locationName}</span>
                            </div>
                            <span className="text-slate-300 select-none">|</span>
                            <TripadvisorEnrichment 
                              locationName={act.title}
                              destinationName={destination.name}
                              session={getUserIdOrSessionId()}
                            />
                          </div>
                          
                          {isTicketedExcursion ? (
                            <a
                              href={getDynamicBookingLink(buildViatorSearchUrl(`${act.title} ${destination.name}`), 'activity')}
                              onClick={() => triggerSimulatedAffiliateClick('activity', act.title, 8.50)}
                              target="_blank"
                              rel="sponsored noopener noreferrer"
                              className="text-xs font-bold text-slate-700 hover:text-blue-700 bg-slate-100 hover:bg-blue-50 border border-slate-200 hover:border-blue-200 px-3 py-1.5 rounded-lg transition inline-flex items-center gap-1.5 select-none cursor-pointer shrink-0 whitespace-nowrap"
                            >
                              <Ticket className="w-3.5 h-3.5 text-blue-600" />
                              <span>Book Excursion via Viator</span>
                            </a>
                          ) : (
                            <a
                              href={getDynamicBookingLink(buildTripadvisorSearchUrl(`${act.title} ${destination.name}`), 'activity')}
                              onClick={() => triggerSimulatedAffiliateClick('activity', `${act.title} Info`, 0)}
                              target="_blank"
                              rel="sponsored noopener noreferrer"
                              className="text-xs font-bold text-slate-600 hover:text-emerald-700 bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-200 px-3 py-1.5 rounded-lg transition inline-flex items-center gap-1.5 select-none cursor-pointer shrink-0 whitespace-nowrap"
                            >
                              <ExternalLink className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Reviews on Tripadvisor</span>
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Recommended Meals Checklist */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4 font-sans">
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2 font-display">
                  <Coffee className="w-5 h-5 text-blue-600" />
                  What to Eat & Drink Today
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {currentDay.recommendedFood.map((food) => {
                    const isChecked = !!food.completed;
                    return (
                      <div
                        key={food.mealType}
                        id={`food-block-${activeDay}-${food.mealType}`}
                        onClick={() => handleToggleFood(food.mealType)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleToggleFood(food.mealType); } }}
                        className={`text-left p-3.5 rounded-xl border transition-all flex items-start gap-3 cursor-pointer ${
                          isChecked 
                            ? 'border-blue-200 bg-blue-50/20 shadow-xs' 
                            : 'border-slate-200 bg-slate-50/40 hover:border-slate-300'
                        }`}
                      >
                        <div className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 mt-0.5 transition ${
                          isChecked ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300 bg-white'
                        }`}>
                          {isChecked && <Check className="w-3.5 h-3.5" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                              {food.mealType}
                            </span>
                            <span className="text-xs font-bold text-blue-700 tabular-nums">${food.avgCost}</span>
                          </div>
                          <h4 className={`text-sm font-bold text-slate-900 mt-1 truncate font-display ${isChecked ? 'line-through text-slate-400' : ''}`}>
                            {food.dishName}
                          </h4>
                          <p className="text-xs text-slate-500 line-clamp-2 mt-1 leading-relaxed">
                            {food.specialtyDetails}
                          </p>
                          <div className="flex flex-col gap-2.5 mt-3.5 pt-2.5 border-t border-slate-100">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1 text-[10.5px] text-slate-500 font-medium leading-none truncate">
                                <Utensils className="w-3 h-3 text-blue-500 shrink-0" />
                                <span className="truncate">{food.venueRecommendation}</span>
                              </div>
                              <TripadvisorEnrichment 
                                locationName={food.venueRecommendation}
                                destinationName={destination.name}
                                session={getUserIdOrSessionId()}
                              />
                            </div>
                            <div className="flex justify-between items-center mt-0.5 gap-2">
                              <span className="text-[10px] text-slate-400 font-bold font-mono tabular-nums">Est: ~${food.avgCost}</span>
                              <a
                                href={getDynamicBookingLink(
                                  buildTripadvisorSearchUrl(`${food.venueRecommendation} ${food.dishName} ${destination.name}`),
                                  'food'
                                )}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  triggerSimulatedAffiliateClick('food', `${food.dishName} Spot`, 1.50);
                                }}
                                target="_blank"
                                rel="sponsored noopener noreferrer"
                                className="text-[10px] font-bold tracking-wide text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded-md border border-emerald-200 transition leading-none whitespace-nowrap inline-flex items-center gap-1"
                              >
                                <Utensils className="w-3 h-3" />
                                <span>Explore on Tripadvisor</span>
                              </a>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Local Pro Concierge Advice */}
              <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200/70 p-5 rounded-2xl flex items-start gap-3">
                <Lightbulb className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-950 leading-relaxed font-sans">
                  <strong>Insider pro-tip:</strong> {currentDay.localTip}
                </div>
              </div>

              {/* AI remix controls */}
              <div className="bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 text-white p-6 rounded-2xl shadow-xl overflow-hidden relative border border-slate-800">
                <div className="absolute top-0 right-0 transform translate-x-4 -translate-y-4">
                  <Sparkles className="w-24 h-24 text-blue-400/10" />
                </div>
                <h3 className="text-base font-bold flex items-center gap-1.5 relative z-10 font-display">
                  <Sparkles className="w-4 h-4 text-blue-400 animate-pulse" />
                  Have a custom tweak for Day {activeDay}?
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed mt-1 relative z-10 max-w-md">
                  Change the pacing, add specific activities, tweak food styles, or focus on absolute relaxation for this single calendar day.
                </p>

                <form onSubmit={triggerRemix} className="mt-4 flex gap-2 relative z-10">
                  <input
                    type="text"
                    required
                    disabled={isRemixing}
                    placeholder="e.g. 'Make is highly focused on ancient temples' or 'Switch the morning walk with diving'..."
                    value={remixPrompt}
                    onChange={(e) => setRemixPrompt(e.target.value)}
                    className="flex-1 text-sm bg-white/10 hover:bg-white/15 focus:bg-white text-white focus:text-slate-900 placeholder-white/45 focus:placeholder-slate-400 border border-white/10 px-3.5 py-2.5 rounded-xl outline-none transition"
                  />
                  <button
                    type="submit"
                    disabled={isRemixing || !remixPrompt.trim()}
                    className="bg-white hover:bg-blue-50 text-slate-950 text-sm font-bold px-4 py-2.5 rounded-xl transition cursor-pointer disabled:bg-slate-200/50 disabled:text-slate-400 shrink-0 flex items-center gap-1 font-display"
                  >
                    {isRemixing ? 'Updating...' : 'Tweak Day'}
                  </button>
                </form>

                {remixError && (
                  <div className="mt-3 text-xs bg-red-900/40 p-2.5 rounded-lg border border-red-500/20 text-red-100 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{remixError}</span>
                  </div>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Financial Estimator & Day Notes Panel (Right Column) */}
        <div className="col-span-1 lg:col-span-3 space-y-6">
          
          {/* Cost Estimates card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5 font-sans">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-1.5 font-display">
                <DollarSign className="w-5 h-5 text-blue-600 font-bold" />
                Trip Cost Estimates
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {adultsCount} adult{adultsCount === 1 ? '' : 's'}
                {childrenCount > 0 ? `, ${childrenCount} child${childrenCount === 1 ? '' : 'ren'}` : ''} &bull; {numDays} days
              </p>
            </div>

            {destination.recommendedHotels && destination.recommendedHotels.length > 1 && onChangeHotel && !isSharedView && (
              <div className="space-y-1.5">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                  Switch Stay Tier
                </span>
                <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-xl">
                  {destination.recommendedHotels.map((hot) => {
                    const active = hot.name === selectedHotel.name && hot.tier === selectedHotel.tier;
                    return (
                      <button
                        key={`${hot.tier}-${hot.name}`}
                        type="button"
                        onClick={() => {
                          onChangeHotel(hot);
                          setIsSaved(false);
                        }}
                        className={`py-1.5 px-2 rounded-lg text-[11px] font-bold capitalize transition cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-blue-600 text-white shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {hot.tier}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Price breakdown summary */}
            <div className="bg-slate-50 p-4 rounded-xl space-y-3 text-xs text-slate-600 border border-slate-200/80 tabular-nums">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <span>Avg Flight Ticket ({numPeople}x):</span>
                <span className="font-bold text-slate-900">${totalFlightCost.toLocaleString()}</span>
              </div>
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <span>Hotel ({selectedHotel.tier}, {numDays}n):</span>
                <span className="font-bold text-slate-900">${totalHotelCost.toLocaleString()}</span>
              </div>
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <span>Activities total:</span>
                <span className="font-bold text-slate-900">${totalActivitiesCost.toLocaleString()}</span>
              </div>
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <span>Dining avg cost:</span>
                <span className="font-bold text-slate-900">${totalFoodCost.toLocaleString()}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Transit &amp; buffers:</span>
                <span className="font-bold text-slate-900">${totalBufferCost.toLocaleString()}</span>
              </div>
            </div>

            {/* Total Budget Price Tag */}
            <div className="border-t border-slate-200 pt-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block font-display">Est Total Budget</span>
                  <span className="text-2xl font-black text-slate-900 font-display tabular-nums">
                    ${grandTotalEstimate.toLocaleString()}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] bg-blue-100 text-blue-900 px-2.5 py-1 rounded font-black font-mono">
                    {userInputs.budgetCategory} Tier
                  </span>
                </div>
              </div>
              {budgetDelta !== null && userInputs.targetBudget && (
                <div
                  className={`text-[11px] font-semibold px-3 py-2 rounded-lg border tabular-nums ${
                    budgetDelta >= 0
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-amber-50 border-amber-200 text-amber-800'
                  }`}
                >
                  {budgetDelta >= 0
                    ? `$${budgetDelta.toLocaleString()} under your $${userInputs.targetBudget.toLocaleString()} target`
                    : `$${Math.abs(budgetDelta).toLocaleString()} above your $${userInputs.targetBudget.toLocaleString()} target`}
                </div>
              )}
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Costs are estimates, not live quotes. Check prices with the provider before you book.
              </p>
            </div>
          </div>

          {/* Interactive Booking Concierge Panel */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 font-sans shadow-xs">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5 font-display">
                <Plane className="w-4 h-4 text-blue-600" />
                Trip Booking Concierge
              </h3>
              <p className="text-[11px] text-slate-500 leading-normal mt-0.5">
                Search pre-filled flights, hotel stays, guided tours, and trip essentials.
              </p>
            </div>
            
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setBookingModalType('flights')}
                id="btn-book-flights-trigger"
                className="w-full text-left p-3 rounded-xl border border-slate-200 hover:border-blue-400 bg-slate-50 hover:bg-blue-50/40 transition flex items-center justify-between group cursor-pointer text-xs font-bold text-slate-800 whitespace-nowrap"
              >
                <div className="flex items-center gap-2 truncate">
                  <Plane className="w-4 h-4 text-blue-600 shrink-0" />
                  <span className="truncate">Flights &amp; Transit</span>
                </div>
                <span className="text-[10px] text-blue-600 bg-blue-50 px-2 py-0.5 rounded font-black shrink-0 whitespace-nowrap">Browse</span>
              </button>

              <button
                type="button"
                onClick={() => setBookingModalType('hotels')}
                id="btn-book-hotels-trigger"
                className="w-full text-left p-3 rounded-xl border border-slate-200 hover:border-blue-400 bg-slate-50 hover:bg-blue-50/40 transition flex items-center justify-between group cursor-pointer text-xs font-bold text-slate-800 whitespace-nowrap"
              >
                <div className="flex items-center gap-2 truncate">
                  <Hotel className="w-4 h-4 text-blue-600 shrink-0" />
                  <span className="truncate">Check {selectedHotel.tier} Hotel</span>
                </div>
                <span className="text-[10px] text-blue-600 bg-blue-50 px-2 py-0.5 rounded font-black shrink-0 whitespace-nowrap">Check-in</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setBookingModalType('guide');
                  setSelectedTourCategory(VIATOR_TOUR_CATEGORIES[0].id);
                }}
                id="btn-hire-guide-trigger"
                className="w-full text-left p-3 rounded-xl border border-slate-200 hover:border-blue-400 bg-slate-50 hover:bg-blue-50/40 transition flex items-center justify-between group cursor-pointer text-xs font-bold text-slate-800 whitespace-nowrap"
              >
                <div className="flex items-center gap-2 truncate">
                  <Compass className="w-4 h-4 text-blue-600 shrink-0" />
                  <span className="truncate">Local Tours &amp; Guides</span>
                </div>
                <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-black shrink-0 whitespace-nowrap">Viator</span>
              </button>
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                  Pre-Trip Essentials
                </span>
                <span className="text-[10px] text-slate-400 font-medium">Partner links</span>
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                <a
                  href={getDynamicBookingLink(buildAirportTransferUrl(destination.name), 'transfer')}
                  onClick={() => triggerSimulatedAffiliateClick('supporter', `Airport Transfer - ${destination.name}`, 0)}
                  target="_blank"
                  rel="sponsored noopener noreferrer"
                  className="p-2.5 rounded-xl border border-slate-200 hover:border-blue-300 bg-slate-50/70 hover:bg-blue-50/30 transition flex items-center justify-between text-xs font-semibold text-slate-700"
                >
                  <span className="flex items-center gap-2">
                    <Car className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span>Airport Transfers</span>
                  </span>
                  <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" />
                </a>
                <a
                  href={getDynamicBookingLink(buildCarRentalUrl(destination.name, userInputs.startDate, userInputs.endDate), 'car')}
                  onClick={() => triggerSimulatedAffiliateClick('supporter', `Car Rental - ${destination.name}`, 0)}
                  target="_blank"
                  rel="sponsored noopener noreferrer"
                  className="p-2.5 rounded-xl border border-slate-200 hover:border-blue-300 bg-slate-50/70 hover:bg-blue-50/30 transition flex items-center justify-between text-xs font-semibold text-slate-700"
                >
                  <span className="flex items-center gap-2">
                    <Car className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                    <span>Rental Cars</span>
                  </span>
                  <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" />
                </a>
                <a
                  href={getDynamicBookingLink(buildEsimUrl(destination.country || destination.name), 'esim')}
                  onClick={() => triggerSimulatedAffiliateClick('supporter', `Travel eSIM - ${destination.country}`, 0)}
                  target="_blank"
                  rel="sponsored noopener noreferrer"
                  className="p-2.5 rounded-xl border border-slate-200 hover:border-blue-300 bg-slate-50/70 hover:bg-blue-50/30 transition flex items-center justify-between text-xs font-semibold text-slate-700"
                >
                  <span className="flex items-center gap-2">
                    <Smartphone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>Travel eSIM Data (Airalo)</span>
                  </span>
                  <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" />
                </a>
              </div>
            </div>
          </div>

          {/* Entry & Visa Readiness Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 font-sans">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5 font-display">
                  <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>Entry &amp; Visa Readiness</span>
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-normal">
                  Check visa steps, city-zone rules, and transit traps for {destination.name}.
                </p>
              </div>
            </div>

            {destination.entryNote && destination.entryNote.trim() && (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
                {destination.entryNote}
              </div>
            )}

            <div className="space-y-2">
              <label htmlFor="workspace-passport-select" className="block text-[11px] font-bold text-slate-700">
                Passport Nationality
              </label>
              <select
                id="workspace-passport-select"
                value={workspacePassport}
                onChange={(e) => {
                  setWorkspacePassport(e.target.value);
                  setVisaCheckResult(null);
                }}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
              >
                {PASSPORT_OPTIONS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              {(userInputs.residenceCountry && userInputs.residenceCountry !== 'Same as passport') ||
              (userInputs.heldVisas && userInputs.heldVisas.length > 0) ? (
                <p className="text-[11px] text-slate-500 leading-snug">
                  Active context:{' '}
                  {[
                    userInputs.residenceCountry && userInputs.residenceCountry !== 'Same as passport'
                      ? `Resident in ${userInputs.residenceCountry}`
                      : null,
                    ...(userInputs.heldVisas || []),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              ) : null}
            </div>

            <button
              type="button"
              onClick={runWorkspaceVisaCheck}
              disabled={visaCheckLoading}
              className="w-full py-2.5 px-3 bg-slate-950 hover:bg-blue-600 disabled:bg-slate-400 text-white text-xs font-bold rounded-xl transition cursor-pointer whitespace-nowrap"
            >
              {visaCheckLoading ? 'Checking Live Entry Rules...' : `Check Visa Steps for ${destination.name}`}
            </button>

            {visaCheckError && (
              <p className="text-[11px] text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5">
                {visaCheckError}
              </p>
            )}

            {visaCheckResult && (
              <div className="space-y-3 pt-2 border-t border-slate-100 text-xs">
                <div>
                  <span className={`font-bold ${VISA_STATUS_META[visaCheckResult.status].toneClass}`}>
                    {visaCheckResult.statusLabel}
                  </span>
                  <p className="font-semibold text-slate-900 mt-1 leading-snug">
                    {visaCheckResult.headline}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
                    Stay: {visaCheckResult.maxStay} &middot; Lead time: {visaCheckResult.leadTime} &middot; Fee: {visaCheckResult.estimatedFee}
                  </p>
                </div>

                {visaCheckResult.cityExceptions.length > 0 && (
                  <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-950 leading-relaxed">
                    <span className="font-bold block">{visaCheckResult.cityExceptions[0].zone}</span>
                    <span>{visaCheckResult.cityExceptions[0].comparisonNote}</span>
                  </div>
                )}

                {visaCheckResult.transitWarning && (
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    <strong className="text-slate-900">Transit note:</strong> {visaCheckResult.transitWarning}
                  </p>
                )}

                {visaCheckResult.officialLinks[0] && (
                  <a
                    href={visaCheckResult.officialLinks[0].uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 hover:underline"
                  >
                    <span>{visaCheckResult.officialLinks[0].title}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            )}

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px]">
              <span className="text-slate-500">
                {userInputs.startDate ? `Departing ${userInputs.startDate}` : 'Verify with Timatic'}
              </span>
              <a
                href={`/visa?destination=${encodeURIComponent(
                  [destination.name, destination.country].filter(Boolean).join(', ')
                )}&passport=${encodeURIComponent(workspacePassport)}`}
                className="font-bold text-blue-700 hover:underline whitespace-nowrap shrink-0"
              >
                Open Full Explorer &rarr;
              </a>
            </div>
          </div>

          {/* Persistent Day Notes Section */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3 font-sans">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5 font-display">
              <ClipboardList className="w-4 h-4 text-blue-600" />
              Day {activeDay} Notes
            </h2>
            <p className="text-[11px] text-slate-500 leading-normal">
              Booking codes, addresses, times, or reminders for Day {activeDay}.
            </p>
            <textarea
              rows={5}
              placeholder="e.g. 'Meet tour guide at 9:15 AM. Booking code: GION-9923'"
              value={dayNotes[activeDay] || ''}
              onChange={(e) => handleNoteChange(e.target.value)}
              className="w-full text-xs p-3 bg-slate-50 border border-slate-200 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none rounded-xl text-slate-950"
            />
          </div>
        </div>

      </div>

      {/* Booking Dialog Modals Overlay */}
      <AnimatePresence>
        {bookingModalType && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4"
          >
            {/* Backdrop close capture */}
            <div className="absolute inset-0" onClick={() => setBookingModalType(null)} />

            <motion.div
              initial={{ scale: 0.96, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.96, y: 15 }}
              className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden border border-slate-200 relative z-10 flex flex-col max-h-[92vh] text-slate-900 font-sans"
            >
              {/* Header */}
              <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-blue-950 px-6 py-4 flex items-center justify-between text-white border-b border-slate-800">
                <div className="flex items-center gap-2">
                  {bookingModalType === 'flights' && <Plane className="w-5 h-5 text-blue-400 animate-pulse" />}
                  {bookingModalType === 'hotels' && <Hotel className="w-5 h-5 text-blue-400 animate-pulse" />}
                  {bookingModalType === 'guide' && <Compass className="w-5 h-5 text-blue-400 animate-pulse" />}
                  <h2 className="text-sm md:text-base font-extrabold font-display">
                    {bookingModalType === 'flights' && 'Flight Search & Estimates'}
                    {bookingModalType === 'hotels' && 'Accommodation Estimates'}
                    {bookingModalType === 'guide' && 'Local Tours & Private Guides'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setBookingModalType(null);
                  }}
                  className="p-1 rounded-lg hover:bg-white/10 text-white/80 hover:text-white transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Scrollable Content Modal */}
              <div className="p-6 md:p-7 overflow-y-auto space-y-5 flex-1">
                
                {/* 1. FLIGHTS PANEL */}
                {bookingModalType === 'flights' && (() => {
                  const multiplier = cabinClass === 'business' ? 2.4 : 1;
                  const estMin = Math.round(destination.estimatedFlightCost.minPrice * multiplier);
                  const estMax = Math.round(destination.estimatedFlightCost.maxPrice * multiplier);
                  const flightUrl = buildFlightSearchUrl({
                    origin: userInputs.origin,
                    destination: destination.name,
                    originIata: destination.originIata,
                    destinationIata: destination.destinationIata,
                    departDate: userInputs.startDate,
                    returnDate: userInputs.endDate,
                    adults: adultsCount,
                    children: childrenCount,
                    cabinClass,
                    stops,
                  });
                  return (
                    <div className="space-y-4">
                      <div className="bg-blue-50/60 border border-blue-100 p-4 rounded-xl text-xs space-y-1">
                        <span className="font-extrabold text-blue-900 font-display text-[11px] block uppercase tracking-wider">Flight Estimator Profile</span>
                        <p className="text-slate-700 leading-relaxed">
                          Roundtrip routes from <strong className="text-slate-950">{userInputs.origin}</strong>
                          {destination.originIata ? ` (${destination.originIata})` : ''} to <strong className="text-slate-950">{destination.name}</strong>
                          {destination.destinationIata ? ` (${destination.destinationIata})` : ''}.
                        </p>
                        <p className="text-slate-600 mt-1">
                          Estimated {cabinClass === 'business' ? 'Business' : 'Economy'} range: <strong className="text-blue-700 tabular-nums">${estMin} - ${estMax}</strong> / person
                        </p>
                        {destination.liveFlightBaseline && (
                          <p className="text-emerald-700 font-semibold mt-1">
                            Cached Aviasales baseline: ~${destination.liveFlightBaseline.price} {destination.liveFlightBaseline.currency}
                          </p>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div>
                          <label className="block text-slate-600 font-bold mb-1">Cabin Preference</label>
                          <select
                            value={cabinClass}
                            onChange={(e) => setCabinClass(e.target.value as 'economy' | 'business')}
                            className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 font-sans"
                          >
                            <option value="economy">Economy</option>
                            <option value="business">Business / First Class</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-slate-600 font-bold mb-1">Stops Preference</label>
                          <select
                            value={stops}
                            onChange={(e) => setStops(e.target.value as 'all' | 'direct')}
                            className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 font-sans"
                          >
                            <option value="all">Any Stops</option>
                            <option value="direct">Direct Flights Only</option>
                          </select>
                        </div>
                      </div>

                      <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2 text-xs text-slate-600">
                        <h3 className="font-bold text-slate-800">Concierge Advice</h3>
                        <p className="leading-relaxed italic">"{destination.estimatedFlightCost.advice}"</p>
                      </div>

                      <div className="pt-2 space-y-2">
                        <a
                          href={getDynamicBookingLink(flightUrl, 'flight')}
                          onClick={() => triggerSimulatedAffiliateClick('flight', `${userInputs.origin} -> ${destination.name}`, 1.50)}
                          target="_blank"
                          rel="sponsored noopener noreferrer"
                          className="w-full py-3 h-12 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-md text-xs font-bold font-display transition flex items-center justify-center gap-1.5 whitespace-nowrap truncate"
                        >
                          <span>Search {cabinClass === 'business' ? 'Business' : 'Economy'} Flights on Booking.com</span>
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        </a>
                        <p className="text-[11px] text-slate-500 leading-relaxed">
                          Costs are estimates, not live quotes. Check prices with the provider before you book. Partner links may earn a commission.
                        </p>
                      </div>
                    </div>
                  );
                })()}
 
                {/* 2. HOTELS DESK */}
                {bookingModalType === 'hotels' && (
                  <div className="space-y-4">
                    <div className="flex gap-4 items-start pb-2 border-b border-slate-100">
                      <div className="flex-1">
                        <span className="text-[10px] font-bold text-blue-700 uppercase tracking-widest block">{selectedHotel.tier} LODGING TIER</span>
                        <h3 className="text-lg font-extrabold text-slate-900 font-display mt-0.5">{selectedHotel.name}</h3>
                        <div className="mt-2 mb-2">
                          <TripadvisorEnrichment 
                            locationName={selectedHotel.name}
                            destinationName={destination.name}
                            session={getUserIdOrSessionId()}
                          />
                        </div>
                        <span className="text-xl font-black text-blue-700 mt-1 block tabular-nums">${selectedHotel.costPerNight} <span className="text-xs font-normal text-slate-400">/ night avg</span></span>
                      </div>
                    </div>
 
                    <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-200">
                      <strong>Hotel Description:</strong> {selectedHotel.description}
                    </p>
 
                    <div className="space-y-2">
                      <span className="text-xs font-bold text-slate-600 block">Stay Amenities Highlighted:</span>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedHotel.highlights.map(h => (
                          <span key={h} className="text-[10px] font-bold text-slate-700 bg-blue-50 px-2 py-1 rounded border border-blue-100">
                            {h}
                          </span>
                        ))}
                      </div>
                    </div>
 
                    <div className="p-4 bg-amber-50 rounded-xl text-xs text-amber-900 border border-amber-200/70">
                      <p className="font-semibold block mb-0.5">Est Hotel Stay Cost ({numDays} nights):</p>
                      <p className="text-sm font-black text-amber-950 tabular-nums">${totalHotelCost.toLocaleString()} (estimated)</p>
                    </div>
 
                    <div className="pt-2 space-y-2">
                      <a
                        href={getDynamicBookingLink(prefilledHotelUrl, 'hotel')}
                        onClick={() => triggerSimulatedAffiliateClick('hotel', selectedHotel.name, 55.00)}
                        target="_blank"
                        rel="sponsored noopener noreferrer"
                        className="w-full py-3 h-12 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-md text-xs font-bold font-display transition flex items-center justify-center gap-1.5 whitespace-nowrap truncate"
                      >
                        <span>Check Availability on Booking.com</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      </a>
                      <p className="text-[11px] text-slate-500 leading-relaxed">
                        Costs are estimates, not live quotes. Check prices with the provider before you book. Partner links may earn a commission.
                      </p>
                    </div>
                  </div>
                )}

                {/* 3. VIATOR LOCAL TOURS & GUIDES */}
                {bookingModalType === 'guide' && (() => {
                  const chosenCategory =
                    VIATOR_TOUR_CATEGORIES.find((c) => c.id === selectedTourCategory) ||
                    VIATOR_TOUR_CATEGORIES[0];
                  const viatorSearchUrl = `https://www.viator.com/searchResults/all?text=${encodeURIComponent(
                    `${destination.name} ${destination.country} ${chosenCategory.querySuffix}`
                  )}`;

                  return (
                    <div className="space-y-4">
                      <div className="bg-emerald-50/70 border border-emerald-200/80 p-4 rounded-xl text-xs space-y-1">
                        <span className="font-extrabold text-emerald-900 font-display text-[11px] block uppercase tracking-wider">
                          Viator Partner Experiences
                        </span>
                        <p className="text-slate-700 leading-relaxed">
                          Choose an experience type for <strong className="text-slate-950">{destination.name}, {destination.country}</strong> to view live tours, guide availability, and traveler reviews directly on Viator.
                        </p>
                      </div>

                      <div className="space-y-2.5">
                        {VIATOR_TOUR_CATEGORIES.map((category) => {
                          const isPicked = selectedTourCategory === category.id;
                          return (
                            <button
                              key={category.id}
                              type="button"
                              onClick={() => setSelectedTourCategory(category.id)}
                              className={`w-full text-left p-3.5 rounded-xl border transition flex items-start justify-between gap-3 cursor-pointer ${
                                isPicked
                                  ? 'border-blue-600 bg-blue-50/50 ring-1 ring-blue-500/20'
                                  : 'border-slate-200 bg-slate-50/60 hover:bg-slate-50'
                              }`}
                            >
                              <div className="space-y-0.5">
                                <span className="text-xs font-black text-slate-900 font-display block">
                                  {category.label}
                                </span>
                                <span className="text-[11px] text-slate-600 leading-snug block">
                                  {category.description}
                                </span>
                              </div>
                              <span
                                className={`w-4 h-4 rounded-full border shrink-0 mt-0.5 flex items-center justify-center ${
                                  isPicked
                                    ? 'border-blue-600 bg-blue-600 text-white'
                                    : 'border-slate-300 bg-white'
                                }`}
                              >
                                {isPicked && <Check className="w-2.5 h-2.5" />}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="pt-2 space-y-2">
                        <a
                          href={getDynamicBookingLink(viatorSearchUrl, 'guide')}
                          onClick={() =>
                            triggerSimulatedAffiliateClick(
                              'guide',
                              `Viator ${chosenCategory.label} - ${destination.name}`,
                              0
                            )
                          }
                          target="_blank"
                          rel="sponsored noopener noreferrer"
                          className="w-full py-3 h-12 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-md text-xs font-bold font-display transition flex items-center justify-center gap-1.5 whitespace-nowrap truncate"
                        >
                          <span>Browse {chosenCategory.label} on Viator</span>
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        </a>
                        <p className="text-[11px] text-slate-500 leading-relaxed">
                          Live pricing, guide availability, and cancellation terms are shown directly on Viator. Partner links may earn Aventtur a commission at no extra cost to you.
                        </p>
                      </div>
                    </div>
                  );
                })()}

              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Branded Email Itinerary Modal */}
      <AnimatePresence>
        {isEmailModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4"
          >
            <div className="absolute inset-0" onClick={() => setIsEmailModalOpen(false)} />
            <motion.div
              initial={{ scale: 0.96, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.96, y: 15 }}
              className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden border border-slate-200 relative z-10 text-slate-900 font-sans"
            >
              <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-blue-950 px-6 py-4 flex items-center justify-between text-white border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <Mail className="w-5 h-5 text-blue-400" />
                  <h2 className="text-sm md:text-base font-extrabold font-display">
                    Email Itinerary
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setIsEmailModalOpen(false)}
                  className="p-1 rounded-lg hover:bg-white/10 text-white/80 hover:text-white transition cursor-pointer"
                  aria-label="Close email modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSendItineraryEmail} className="p-6 space-y-4">
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs text-slate-600 space-y-1">
                  <div className="font-bold text-slate-900 font-display">{tripTitle}</div>
                  <div>
                    Includes full {localDays.length}-day schedule, budget summary, entry/visa tips, and pre-filled flight &amp; hotel links.
                  </div>
                </div>

                <div>
                  <label htmlFor="modal-email-name" className="block text-xs font-bold text-slate-700 mb-1.5">
                    Name <span className="font-normal text-slate-400">(Optional)</span>
                  </label>
                  <input
                    id="modal-email-name"
                    type="text"
                    placeholder="e.g. Ojay"
                    value={emailRecipientName}
                    onChange={(e) => setEmailRecipientName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="modal-email-recipient" className="block text-xs font-bold text-slate-700 mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="modal-email-recipient"
                    type="email"
                    required
                    placeholder="you@example.com"
                    value={emailRecipient}
                    onChange={(e) => setEmailRecipient(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
                  />
                </div>

                {emailModalFeedback && (
                  <div
                    className={`p-3 rounded-xl border text-xs space-y-1 ${
                      emailModalFeedback.type === 'success'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-red-50 border-red-200 text-red-900'
                    }`}
                  >
                    <p className="font-bold">{emailModalFeedback.text}</p>
                    {emailModalFeedback.detail && (
                      <p className="text-[11px] opacity-90">{emailModalFeedback.detail}</p>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsEmailModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    id="btn-confirm-send-email"
                    disabled={isSendingEmail || !emailRecipient.trim()}
                    className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white text-xs font-extrabold font-display flex items-center gap-1.5 shadow-md transition cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{isSendingEmail ? 'Sending...' : 'Send'}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </motion.div>
  );
}

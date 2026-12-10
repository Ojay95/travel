"use client";

import React, { useState } from 'react';
import { UserInputs } from '../types';
import {
  Compass, Calendar, Users, DollarSign, Sparkles, MapPin, Search,
  ArrowLeft, Sun, Trees, Landmark, Utensils, Mountain, HeartPulse,
  ShoppingBag, Wine, FerrisWheel, User, Heart, UsersRound,
  ShieldCheck, ChevronDown, Mail
} from 'lucide-react';
import {
  PASSPORT_OPTIONS,
  RESIDENCE_OPTIONS,
  HELD_VISA_OPTIONS,
  PASSPORT_PREFS_STORAGE_KEY,
  SavedPassportPrefs,
} from '../lib/visaData';
import { motion } from 'motion/react';

interface VacationFormProps {
  onSubmit: (inputs: UserInputs) => void;
  onBack?: () => void;
  isLoading: boolean;
  loadingStage?: string;
  defaultEmail?: string;
}

const INTERESTS_PRESETS = [
  { id: 'beach', label: 'Sun & Beach', icon: Sun },
  { id: 'nature', label: 'Nature & Wildlife', icon: Trees },
  { id: 'culture', label: 'Culture & History', icon: Landmark },
  { id: 'food', label: 'Food & Culinary', icon: Utensils },
  { id: 'adventure', label: 'Hiking & Adventure', icon: Mountain },
  { id: 'wellness', label: 'Spa & Wellness', icon: HeartPulse },
  { id: 'shopping', label: 'Shopping & City', icon: ShoppingBag },
  { id: 'nightlife', label: 'Nightlife & Shows', icon: Wine },
  { id: 'family', label: 'Family Friendly', icon: FerrisWheel }
];

const COMPANIONS_PRESETS = [
  { id: 'Solo', label: 'Solo', desc: 'Me, myself and the world', icon: User, defaultAdults: 1, defaultChildren: 0 },
  { id: 'Couple', label: 'Couple', desc: 'Romantic or quiet getaway', icon: Heart, defaultAdults: 2, defaultChildren: 0 },
  { id: 'Family', label: 'Family', desc: 'Perfect for all ages', icon: UsersRound, defaultAdults: 2, defaultChildren: 2 },
  { id: 'Friends', label: 'Friends', desc: 'Group fun and memories', icon: Users, defaultAdults: 3, defaultChildren: 0 }
] as const;

const BUDGET_PRESETS = [
  { id: 'Budget', label: 'Backpacker / Budget', price: '$', desc: 'Hostels, local transit & free sights' },
  { id: 'Midrange', label: 'Balanced / Midrange', price: '$$', desc: 'Comfortable hotels, tours & good meals' },
  { id: 'Luxury', label: 'Premium / Luxury', price: '$$$', desc: 'Boutique stay, fine dining & private guides' }
] as const;

function addDaysIso(isoDate: string, daysToAdd: number): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3) return '';
  const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + daysToAdd));
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

function diffDaysIso(startIso: string, endIso: string): number | null {
  const s = Date.parse(startIso);
  const e = Date.parse(endIso);
  if (Number.isNaN(s) || Number.isNaN(e) || e < s) return null;
  return Math.round((e - s) / (1000 * 60 * 60 * 24)) || 1;
}

export default function VacationForm({ onSubmit, onBack, isLoading, loadingStage, defaultEmail }: VacationFormProps) {
  const [origin, setOrigin] = useState('');
  const [duration, setDuration] = useState(5);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [companions, setCompanions] = useState<'Solo' | 'Couple' | 'Family' | 'Friends'>('Solo');
  const [adults, setAdults] = useState(1);
  const [children, setChildren] = useState(0);
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [budgetCategory, setBudgetCategory] = useState<'Budget' | 'Midrange' | 'Luxury'>('Midrange');
  const [targetBudgetInput, setTargetBudgetInput] = useState('');
  const [additionalDetails, setAdditionalDetails] = useState('');
  const [planningMode, setPlanningMode] = useState<'recommend' | 'specific'>('recommend');
  const [specificDestination, setSpecificDestination] = useState('');
  const [showPassportPanel, setShowPassportPanel] = useState(false);
  const [passportCountry, setPassportCountry] = useState('');
  const [residenceCountry, setResidenceCountry] = useState('Same as passport');
  const [heldVisas, setHeldVisas] = useState<string[]>([]);
  const [visaPreference, setVisaPreference] = useState<'any' | 'visa_friendly'>('any');
  const [guestEmail, setGuestEmail] = useState('');
  const [autoSendEmail, setAutoSendEmail] = useState(true);

  React.useEffect(() => {
    const heroPrompt = localStorage.getItem('aventur_hero_prompt');
    if (heroPrompt) {
      setAdditionalDetails(heroPrompt);
      const dayMatch = heroPrompt.match(/(\d+)\s*[- ]?\s*day/i);
      if (dayMatch) {
        const parsedDays = Math.min(14, Math.max(1, parseInt(dayMatch[1], 10)));
        if (!Number.isNaN(parsedDays)) setDuration(parsedDays);
      }
      if (/budget|cheap|backpack/i.test(heroPrompt)) setBudgetCategory('Budget');
      else if (/luxury|5-star|premium|resort/i.test(heroPrompt)) setBudgetCategory('Luxury');
      localStorage.removeItem('aventur_hero_prompt');
    }

    const inspiration = localStorage.getItem('aventur_deep_inspiration');
    const seasonContext = localStorage.getItem('aventur_season_context');
    const daysHintRaw = localStorage.getItem('aventur_days_hint');

    if (daysHintRaw) {
      const parsedDays = parseInt(daysHintRaw, 10);
      if (!Number.isNaN(parsedDays) && parsedDays >= 1 && parsedDays <= 14) {
        setDuration(parsedDays);
      }
      localStorage.removeItem('aventur_days_hint');
    }

    if (inspiration) {
      const detailsText = seasonContext
        ? `Planning a ${seasonContext} seasonal trip to ${inspiration}. Please organize neighborhoods around peak seasonal events, transit timing, and local logistics.`
        : `I want to plan an amazing trip inspired by ${inspiration}!`;
      setAdditionalDetails(detailsText);
      if (inspiration.length <= 60 && !inspiration.toLowerCase().includes('itinerary')) {
        setPlanningMode('specific');
        setSpecificDestination(inspiration);
      }
      if (seasonContext) {
        const scLower = seasonContext.toLowerCase();
        if (scLower.includes('detty') || scLower.includes('carnival')) {
          setSelectedInterests(['nightlife', 'culture', 'beach', 'food']);
        } else if (scLower.includes('sakura') || scLower.includes('foliage') || scLower.includes('muertos')) {
          setSelectedInterests(['culture', 'food', 'nature']);
        } else if (scLower.includes('christmas')) {
          setSelectedInterests(['culture', 'food', 'shopping']);
        } else if (scLower.includes('songkran')) {
          setSelectedInterests(['culture', 'food', 'adventure']);
        } else if (scLower.includes('summer')) {
          setSelectedInterests(['beach', 'food', 'culture']);
        }
      } else if (inspiration.includes('Kyoto') || inspiration.includes('Petra') || inspiration.includes('Japan')) {
        setSelectedInterests(['culture', 'food']);
      } else if (inspiration.includes('Serengeti')) {
        setSelectedInterests(['nature', 'adventure']);
      } else if (inspiration.includes('Machu')) {
        setSelectedInterests(['nature', 'culture', 'adventure']);
      } else if (inspiration.includes('Santorini')) {
        setSelectedInterests(['beach', 'culture', 'food']);
      } else if (inspiration.includes('Queenstown')) {
        setSelectedInterests(['nature', 'adventure']);
      }
      localStorage.removeItem('aventur_deep_inspiration');
    } else if (seasonContext) {
      setAdditionalDetails(
        `Planning a seasonal trip focused around ${seasonContext}. Please include signature cultural highlights and optimal timing tips.`
      );
    }

    if (seasonContext) {
      localStorage.removeItem('aventur_season_context');
    }

    const originHint = localStorage.getItem('aventur_origin_hint');
    if (originHint) {
      setOrigin(originHint);
      localStorage.removeItem('aventur_origin_hint');
    }

    const savedPrefsRaw = localStorage.getItem(PASSPORT_PREFS_STORAGE_KEY);
    if (savedPrefsRaw) {
      try {
        const parsed = JSON.parse(savedPrefsRaw) as Partial<SavedPassportPrefs>;
        if (parsed.passportCountry) {
          setPassportCountry(parsed.passportCountry);
          setShowPassportPanel(true);
        }
        if (parsed.residenceCountry) {
          setResidenceCountry(parsed.residenceCountry);
        }
        if (Array.isArray(parsed.heldVisas)) {
          setHeldVisas(parsed.heldVisas);
        }
        if (parsed.visaPreference === 'visa_friendly' || parsed.visaPreference === 'any') {
          setVisaPreference(parsed.visaPreference);
        }
      } catch {
        // ignore invalid saved passport preferences
      }
    }
    const savedGuestEmail = localStorage.getItem('aventur_guest_email');
    if (savedGuestEmail) {
      setGuestEmail(savedGuestEmail);
    }
  }, []);

  const handleDurationChange = (nextDuration: number) => {
    const clamped = Math.min(14, Math.max(1, nextDuration));
    setDuration(clamped);
    if (startDate) {
      const nextEnd = addDaysIso(startDate, clamped);
      if (nextEnd) setEndDate(nextEnd);
    }
  };

  const handleStartDateChange = (nextStart: string) => {
    setStartDate(nextStart);
    if (!nextStart) {
      setEndDate('');
      return;
    }
    if (endDate) {
      const diff = diffDaysIso(nextStart, endDate);
      if (diff !== null) {
        setDuration(Math.min(14, Math.max(1, diff)));
        return;
      }
    }
    const autoEnd = addDaysIso(nextStart, duration);
    if (autoEnd) setEndDate(autoEnd);
  };

  const handleEndDateChange = (nextEnd: string) => {
    setEndDate(nextEnd);
    if (startDate && nextEnd) {
      const diff = diffDaysIso(startDate, nextEnd);
      if (diff !== null) {
        setDuration(Math.min(14, Math.max(1, diff)));
      }
    }
  };

  const handleCompanionSelect = (preset: (typeof COMPANIONS_PRESETS)[number]) => {
    setCompanions(preset.id);
    setAdults(preset.defaultAdults);
    setChildren(preset.defaultChildren);
  };

  const toggleInterest = (id: string) => {
    if (selectedInterests.includes(id)) {
      setSelectedInterests(selectedInterests.filter(item => item !== id));
    } else {
      setSelectedInterests([...selectedInterests, id]);
    }
  };

  const toggleHeldVisa = (label: string) => {
    setHeldVisas((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]
    );
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!origin.trim()) return;
    if (planningMode === 'specific' && !specificDestination.trim()) return;
    const parsedTargetBudget = Number(targetBudgetInput);

    const trimmedPassport = passportCountry.trim();
    if (trimmedPassport) {
      localStorage.setItem(
        PASSPORT_PREFS_STORAGE_KEY,
        JSON.stringify({
          passportCountry: trimmedPassport,
          residenceCountry,
          heldVisas,
          visaPreference,
        })
      );
    }

    const trimmedGuestEmail = guestEmail.trim();
    if (!defaultEmail && trimmedGuestEmail) {
      localStorage.setItem('aventur_guest_email', trimmedGuestEmail);
    }
    const resolvedRecipientEmail = defaultEmail?.trim() || trimmedGuestEmail || undefined;

    onSubmit({
      origin: origin.trim(),
      duration,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      companions,
      adults,
      children,
      interests: selectedInterests,
      budgetCategory,
      targetBudget: parsedTargetBudget > 0 ? Math.round(parsedTargetBudget) : undefined,
      additionalDetails: additionalDetails.trim(),
      specificDestination: planningMode === 'specific' ? specificDestination.trim() : undefined,
      passportCountry: trimmedPassport || undefined,
      residenceCountry: trimmedPassport ? residenceCountry : undefined,
      heldVisas: trimmedPassport && heldVisas.length > 0 ? heldVisas : undefined,
      visaPreference: trimmedPassport ? visaPreference : undefined,
      recipientEmail: resolvedRecipientEmail,
      sendToEmail: Boolean(resolvedRecipientEmail && (defaultEmail ? autoSendEmail : true)),
    });
  };

  const todayIso = new Date().toISOString().slice(0, 10);

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="bg-white rounded-2xl border border-slate-200 shadow-lg overflow-hidden"
      id="vacation-form-card"
    >
      <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-blue-950 p-6 md:p-8 text-white relative">
        <div className="absolute top-5 right-5 bg-white/10 p-2 rounded-full backdrop-blur-md">
          <Compass className="w-6 h-6 animate-spin-slow text-blue-400" />
        </div>
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-200 hover:text-white mb-3 transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Saved Trips</span>
          </button>
        )}
        <h1 className="text-2xl font-display font-extrabold tracking-tight mb-2 pr-12">Build Your Dream Getaway</h1>
        <p className="text-slate-300 text-sm max-w-xl leading-relaxed">
          Tell us where you are based, your travel window, and your style. Our planner builds matched destinations, pre-filled partner search links, and day-by-day schedules.
        </p>
      </div>

      <form onSubmit={handleFormSubmit} className="p-6 md:p-8 space-y-8">
        {/* Row 1: Origin and Duration */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label htmlFor="origin-input" className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-blue-600" />
              Where are you flying/leaving from?
            </label>
            <div className="relative">
              <input
                id="origin-input"
                type="text"
                required
                placeholder="e.g. Chicago, IL or London, UK"
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-600 focus:outline-none focus:bg-white text-slate-900 placeholder-slate-400 transition"
              />
            </div>
            <p className="text-xs text-slate-500 mt-1.5">Used to match airport hubs and flight estimates</p>
          </div>

          <div>
            <label className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-blue-600" />
              How many days is your trip?
            </label>
            <div className="flex items-center gap-4 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2">
              <button
                type="button"
                id="btn-duration-minus"
                onClick={() => handleDurationChange(duration - 1)}
                className="w-8 h-8 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center font-bold text-slate-700 transition cursor-pointer"
                aria-label="Decrease days"
              >
                -
              </button>
              <div className="text-center flex-1 font-display tabular-nums">
                <span className="text-lg font-bold text-slate-950">{duration}</span>
                <span className="text-sm text-slate-500 ml-1">{duration === 1 ? 'day' : 'days'}</span>
              </div>
              <button
                type="button"
                id="btn-duration-plus"
                onClick={() => handleDurationChange(duration + 1)}
                className="w-8 h-8 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center font-bold text-slate-700 transition cursor-pointer"
                aria-label="Increase days"
              >
                +
              </button>
            </div>
            <p className="text-xs text-slate-500 mt-1.5">Supports itineraries from 1 to 14 days</p>
          </div>
        </div>

        {/* Row 1.25: Optional Travel Dates */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50/70 p-4 rounded-xl border border-slate-200/80">
          <div>
            <label htmlFor="start-date-input" className="block text-xs font-bold text-slate-700 mb-1.5">
              Departure Date <span className="font-normal text-slate-400">(Optional — pre-fills flight &amp; hotel links)</span>
            </label>
            <input
              id="start-date-input"
              type="date"
              min={todayIso}
              value={startDate}
              onChange={(e) => handleStartDateChange(e.target.value)}
              className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:ring-2 focus:ring-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="end-date-input" className="block text-xs font-bold text-slate-700">
                Return Date <span className="font-normal text-slate-400">(Optional)</span>
              </label>
              {(startDate || endDate) && (
                <button
                  type="button"
                  onClick={() => { setStartDate(''); setEndDate(''); }}
                  className="text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer"
                >
                  Clear dates
                </button>
              )}
            </div>
            <input
              id="end-date-input"
              type="date"
              min={startDate || todayIso}
              value={endDate}
              onChange={(e) => handleEndDateChange(e.target.value)}
              className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:ring-2 focus:ring-blue-600 focus:outline-none"
            />
          </div>
        </div>

        {/* Row 1.5: Destination Choice Mode Selection */}
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="block text-sm font-semibold text-slate-800">Planning Mode</span>
              <span className="text-xs text-slate-500">Compare 3 AI destination matches or fast-track directly to a specific city</span>
            </div>

            <div className="flex bg-slate-200/80 p-1 rounded-xl self-start sm:self-auto">
              <button
                type="button"
                id="btn-mode-recommend"
                onClick={() => setPlanningMode('recommend')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  planningMode === 'recommend'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Let AI Match
              </button>
              <button
                type="button"
                id="btn-mode-specific"
                onClick={() => setPlanningMode('specific')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  planningMode === 'specific'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <MapPin className="w-3.5 h-3.5" />
                Specific City
              </button>
            </div>
          </div>

          {planningMode === 'specific' && (
            <div className="pt-1 animate-fade-in">
              <label htmlFor="specific-destination-input" className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                Where do you want to go? (Direct Fast-Track)
              </label>
              <input
                id="specific-destination-input"
                type="text"
                required={planningMode === 'specific'}
                placeholder="e.g. Paris, France or Tokyo, Japan or Bali"
                value={specificDestination}
                onChange={(e) => setSpecificDestination(e.target.value)}
                className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-600 focus:outline-none text-sm text-slate-900 placeholder-slate-400 transition shadow-xs"
              />
            </div>
          )}
        </div>

        {/* Row 2: Companions & Exact Party Counts */}
        <div className="space-y-3">
          <label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
            <Users className="w-4 h-4 text-blue-600" />
            Who is joining you?
          </label>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {COMPANIONS_PRESETS.map((item) => {
              const Icon = item.icon;
              const isSelected = companions === item.id;
              return (
                <button
                  key={item.id}
                  id={`companion-${item.id}`}
                  type="button"
                  onClick={() => handleCompanionSelect(item)}
                  className={`p-3.5 text-left rounded-xl border text-sm transition-all flex flex-col justify-between min-h-[84px] cursor-pointer ${
                    isSelected
                      ? 'border-blue-600 bg-blue-50/60 ring-2 ring-blue-500/20'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <span className="font-bold text-slate-900 flex items-center gap-1.5">
                    <Icon className={`w-4 h-4 ${isSelected ? 'text-blue-600' : 'text-slate-500'}`} />
                    {item.label}
                  </span>
                  <span className="text-xs text-slate-500 leading-tight block mt-1">{item.desc}</span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200/80">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-700">Adults</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAdults(Math.max(1, adults - 1))}
                  className="w-7 h-7 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 font-bold text-slate-700 cursor-pointer"
                  aria-label="Decrease adults"
                >
                  -
                </button>
                <span className="w-6 text-center text-sm font-bold text-slate-900 tabular-nums">{adults}</span>
                <button
                  type="button"
                  onClick={() => setAdults(Math.min(8, adults + 1))}
                  className="w-7 h-7 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 font-bold text-slate-700 cursor-pointer"
                  aria-label="Increase adults"
                >
                  +
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 border-l border-slate-200 pl-3">
              <span className="text-xs font-bold text-slate-700">Children</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setChildren(Math.max(0, children - 1))}
                  className="w-7 h-7 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 font-bold text-slate-700 cursor-pointer"
                  aria-label="Decrease children"
                >
                  -
                </button>
                <span className="w-6 text-center text-sm font-bold text-slate-900 tabular-nums">{children}</span>
                <button
                  type="button"
                  onClick={() => setChildren(Math.min(6, children + 1))}
                  className="w-7 h-7 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 font-bold text-slate-700 cursor-pointer"
                  aria-label="Increase children"
                >
                  +
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Row 3: Budget tier & optional budget cap */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-blue-600" />
              What is your desired budget pace?
            </label>
            <div className="flex items-center gap-2">
              <label htmlFor="target-budget-input" className="text-xs font-semibold text-slate-500 whitespace-nowrap">
                Target Total ($ USD):
              </label>
              <input
                id="target-budget-input"
                type="number"
                min={200}
                step={100}
                placeholder="Optional"
                value={targetBudgetInput}
                onChange={(e) => setTargetBudgetInput(e.target.value)}
                className="w-28 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {BUDGET_PRESETS.map((item) => (
              <button
                key={item.id}
                id={`budget-${item.id}`}
                type="button"
                onClick={() => setBudgetCategory(item.id)}
                className={`p-4 text-left rounded-xl border transition flex items-start gap-3 min-h-[96px] cursor-pointer ${
                  budgetCategory === item.id
                    ? 'border-blue-600 bg-blue-50/60 ring-2 ring-blue-500/20'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm shrink-0 ${
                  budgetCategory === item.id ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-500'
                }`}>
                  {item.price}
                </div>
                <div className="flex-1 min-w-0">
                  <span className="font-bold text-slate-900 block text-xs md:text-sm">{item.label}</span>
                  <span className="text-xs text-slate-500 line-clamp-2 mt-0.5 leading-tight">{item.desc}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Row 4: Interests */}
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-3 font-display">
            Select Your Interests (Multi-select)
          </label>
          <div className="flex flex-wrap gap-2">
            {INTERESTS_PRESETS.map((item) => {
              const selected = selectedInterests.includes(item.id);
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  id={`interest-tag-${item.id}`}
                  type="button"
                  onClick={() => toggleInterest(item.id)}
                  className={`px-3.5 py-2 rounded-full border text-xs sm:text-sm transition-all cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                    selected
                      ? 'bg-blue-600 text-white border-blue-600 font-semibold shadow-xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${selected ? 'text-white' : 'text-slate-500'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Row 5: Experience Details */}
        <div>
          <label htmlFor="experience-details" className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-blue-600" />
            Describe your dream experience & scenery
          </label>
          <textarea
            id="experience-details"
            rows={3}
            placeholder="e.g. 'I'd love to explore street markets, stay somewhere close to historical landmarks, hike beautiful greenery, and sample traditional seafood dishes. I prefer walking to driving when possible.'"
            value={additionalDetails}
            onChange={(e) => setAdditionalDetails(e.target.value)}
            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-600 focus:outline-none focus:bg-white text-slate-900 placeholder-slate-400 transition"
          />
          <div className="flex items-center gap-2 mt-2 w-full overflow-hidden">
            <span className="text-xs font-semibold text-slate-500 whitespace-nowrap">Ideas:</span>
            <div className="flex overflow-x-auto gap-1.5 py-1 scroll-smooth max-w-full text-xs">
              {[
                "Historic European alleys & street cafés",
                "Kyoto cherry blossoms & serene bamboo temples",
                "Safari hikes & wildlife game reserves in East Africa",
                "Andean mountain trails & Incan ruins in South America",
                "Middle Eastern spice bazaars & desert oasis dunes",
                "Pristine tropical islands, reefs & coastal sunsets"
              ].map((suggestText) => (
                <button
                  key={suggestText}
                  type="button"
                  onClick={() => setAdditionalDetails(suggestText)}
                  className="text-xs text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-100 px-2.5 py-1 rounded-md transition whitespace-nowrap shrink-0 cursor-pointer block"
                >
                  {suggestText}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Row 5.5: Optional Passport & Entry Preferences */}
        <div className="border border-slate-200 rounded-xl bg-slate-50/70 overflow-hidden">
          <button
            type="button"
            id="btn-toggle-passport-prefs"
            onClick={() => setShowPassportPanel((prev) => !prev)}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-100/70 transition cursor-pointer"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
              <div className="min-w-0">
                <span className="text-sm font-semibold text-slate-800 block">
                  Passport &amp; Entry Check{' '}
                  <span className="font-normal text-slate-500 text-xs">(Optional)</span>
                </span>
                <span className="text-xs text-slate-500 block truncate">
                  {passportCountry
                    ? `${passportCountry} passport${
                        residenceCountry !== 'Same as passport' ? ` · Residing in ${residenceCountry}` : ''
                      }${heldVisas.length > 0 ? ` · ${heldVisas.length} held visa${heldVisas.length > 1 ? 's' : ''}` : ''}`
                    : 'Factor your passport, residence status, or UK/US/Schengen visas into destination matching'}
                </span>
              </div>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                showPassportPanel ? 'rotate-180' : ''
              }`}
            />
          </button>

          {showPassportPanel && (
            <div className="p-4 pt-3 border-t border-slate-200 bg-white space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="passport-country-select" className="block text-xs font-bold text-slate-700 mb-1.5">
                    Passport Nationality
                  </label>
                  <select
                    id="passport-country-select"
                    value={passportCountry}
                    onChange={(e) => setPassportCountry(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
                  >
                    <option value="">Skip passport check</option>
                    {PASSPORT_OPTIONS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="residence-country-select" className="block text-xs font-bold text-slate-700 mb-1.5">
                    Currently Living In / Legal Residence
                  </label>
                  <select
                    id="residence-country-select"
                    value={residenceCountry}
                    onChange={(e) => setResidenceCountry(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
                  >
                    {RESIDENCE_OPTIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-bold text-slate-700">
                  Active Multi-Entry Visas / Residence Permits Held (Unlocks more countries)
                </span>
                <div className="flex flex-wrap gap-2">
                  {HELD_VISA_OPTIONS.map((visa) => {
                    const active = heldVisas.includes(visa);
                    return (
                      <button
                        key={visa}
                        type="button"
                        onClick={() => toggleHeldVisa(visa)}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {visa}
                      </button>
                    );
                  })}
                </div>
              </div>

              {planningMode === 'recommend' && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  <span className="text-xs font-semibold text-slate-700">
                    Entry Matching Preference
                  </span>
                  <div className="inline-flex bg-slate-100 p-1 rounded-lg self-start sm:self-auto">
                    <button
                      type="button"
                      onClick={() => setVisaPreference('any')}
                      className={`px-3 py-1 rounded-md text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                        visaPreference === 'any'
                          ? 'bg-white text-slate-950 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      All Destinations
                    </button>
                    <button
                      type="button"
                      onClick={() => setVisaPreference('visa_friendly')}
                      className={`px-3 py-1 rounded-md text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                        visaPreference === 'visa_friendly'
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Prefer Visa-Free / e-Visa
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Row 5.75: Branded Email Delivery */}
        <div className="border border-slate-200 rounded-xl bg-slate-50/70 p-4 space-y-2.5">
          <div className="flex items-start gap-2.5">
            <Mail className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              {defaultEmail ? (
                <label htmlFor="chk-auto-send-email" className="flex items-start justify-between gap-3 cursor-pointer">
                  <div>
                    <span className="text-sm font-semibold text-slate-800 block">
                      Email Itinerary Automatically
                    </span>
                    <span className="text-xs text-slate-500 block mt-0.5">
                      Send a formatted schedule, budget summary, and booking links to{' '}
                      <strong className="text-slate-700">{defaultEmail}</strong> as soon as your plan finishes.
                    </span>
                  </div>
                  <input
                    id="chk-auto-send-email"
                    type="checkbox"
                    checked={autoSendEmail}
                    onChange={(e) => setAutoSendEmail(e.target.checked)}
                    className="mt-1 w-4 h-4 accent-blue-600 rounded cursor-pointer shrink-0"
                  />
                </label>
              ) : (
                <div className="space-y-2">
                  <div>
                    <label htmlFor="guest-email-input" className="text-sm font-semibold text-slate-800 block">
                      Email Itinerary Copy{' '}
                      <span className="font-normal text-slate-500 text-xs">(Optional)</span>
                    </label>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Enter your email to receive your Aventtur itinerary with pre-filled flight and stay links right after generation.
                    </p>
                  </div>
                  <input
                    id="guest-email-input"
                    type="email"
                    placeholder="you@example.com"
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-blue-600 focus:outline-none"
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Loading feedback banner */}
        {isLoading && (
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-center gap-3 text-xs text-blue-900 animate-fade-in">
            <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin shrink-0" />
            <div>
              <p className="font-bold">{loadingStage || "Searching matching destinations & flight estimates..."}</p>
              <p className="text-blue-700 mt-0.5">Comparing seasonal weather, airfare trends from {origin}, and hotel tiers.</p>
            </div>
          </div>
        )}

        {/* Submit */}
        <div className="pt-2">
          <button
            type="submit"
            id="btn-discover-destinations"
            disabled={isLoading || !origin.trim() || (planningMode === 'specific' && !specificDestination.trim())}
            className="w-full py-4 px-6 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-display font-extrabold rounded-xl shadow-lg shadow-blue-500/15 flex items-center justify-center gap-2 cursor-pointer transition active:scale-[0.98] whitespace-nowrap"
          >
            {isLoading ? (
              <>
                <svg className="animate-spin h-5 w-5 text-white shrink-0" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <span className="whitespace-nowrap">
                  {planningMode === 'specific' ? 'Building Direct Itinerary...' : 'Curating Destinations with AI...'}
                </span>
              </>
            ) : (
              <>
                <Search className="w-5 h-5 shrink-0" />
                <span className="whitespace-nowrap">
                  {planningMode === 'specific' ? (
                    <>
                      <span className="hidden sm:inline">Build Instant Itinerary for {specificDestination.trim() || 'City'}</span>
                      <span className="sm:hidden">Build Instant Itinerary</span>
                    </>
                  ) : (
                    <>
                      <span className="hidden sm:inline">Search Best Destinations & Plan Vacation</span>
                      <span className="sm:hidden">Search & Plan Trip</span>
                    </>
                  )}
                </span>
              </>
            )}
          </button>
        </div>
      </form>
    </motion.div>
  );
}

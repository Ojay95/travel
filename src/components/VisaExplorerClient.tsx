"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  ExternalLink,
  FileCheck2,
  Globe2,
  MapPin,
  PlaneTakeoff,
  Search,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import {
  filterCuratedVisaRules,
  HELD_VISA_OPTIONS,
  inferHeldVisasFromResidence,
  PASSPORT_OPTIONS,
  PASSPORT_PREFS_STORAGE_KEY,
  QUICK_COMPARE_EXAMPLES,
  RESIDENCE_OPTIONS,
  VISA_STATUS_META,
} from "../lib/visaData";
import { CuratedVisaRule, VisaLookupResult, VisaStatusCategory } from "../types";

type ExplorerMode = "explore" | "process";
type StatusFilter = "all" | VisaStatusCategory;

const STATUS_FILTER_TABS: { id: StatusFilter; label: string }[] = [
  { id: "all", label: "All Rules" },
  { id: "visa_free", label: "Visa-Free" },
  { id: "zone_exception", label: "Zone Exceptions" },
  { id: "e_visa", label: "e-Visa / ETA" },
  { id: "visa_on_arrival", label: "Visa on Arrival" },
  { id: "embassy_visa", label: "Embassy Visa" },
];

export default function VisaExplorerClient({
  initialDestination = "",
  initialPassport = "Nigeria",
  initialResidence = "United Kingdom",
}: {
  initialDestination?: string;
  initialPassport?: string;
  initialResidence?: string;
}) {
  const [mode, setMode] = useState<ExplorerMode>(
    initialDestination ? "process" : "explore"
  );
  const [passportCountry, setPassportCountry] = useState<string>(initialPassport);
  const [residenceCountry, setResidenceCountry] = useState<string>(initialResidence);
  const [heldVisas, setHeldVisas] = useState<string[]>(() =>
    inferHeldVisasFromResidence(initialResidence)
  );
  const [originCity, setOriginCity] = useState<string>(
    initialResidence !== "Same as passport" ? initialResidence : initialPassport
  );
  const [destinationQuery, setDestinationQuery] = useState<string>(
    initialDestination || "Sharm El Sheikh, Egypt"
  );
  const [catalogSearch, setCatalogSearch] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const [isChecking, setIsChecking] = useState(false);
  const [checkError, setCheckError] = useState<string | null>(null);
  const [liveResult, setLiveResult] = useState<VisaLookupResult | null>(null);

  const effectiveHeldVisas = useMemo(() => {
    const inferred = inferHeldVisasFromResidence(residenceCountry);
    return Array.from(new Set([...heldVisas, ...inferred]));
  }, [heldVisas, residenceCountry]);

  const matchingCatalog = useMemo(() => {
    const base = filterCuratedVisaRules({
      passportCountry,
      heldVisas: effectiveHeldVisas,
    });
    const q = catalogSearch.trim().toLowerCase();
    return base.filter((rule) => {
      if (statusFilter !== "all" && rule.status !== statusFilter) return false;
      if (!q) return true;
      return (
        rule.destination.toLowerCase().includes(q) ||
        rule.country.toLowerCase().includes(q) ||
        rule.headline.toLowerCase().includes(q) ||
        (rule.cityException?.zone.toLowerCase().includes(q) ?? false)
      );
    });
  }, [passportCountry, effectiveHeldVisas, statusFilter, catalogSearch]);

  const statusCounts = useMemo(() => {
    const all = filterCuratedVisaRules({
      passportCountry,
      heldVisas: effectiveHeldVisas,
    });
    return {
      all: all.length,
      visa_free: all.filter((r) => r.status === "visa_free").length,
      zone_exception: all.filter((r) => r.status === "zone_exception").length,
      e_visa: all.filter((r) => r.status === "e_visa").length,
      visa_on_arrival: all.filter((r) => r.status === "visa_on_arrival").length,
      embassy_visa: all.filter((r) => r.status === "embassy_visa").length,
    };
  }, [passportCountry, effectiveHeldVisas]);

  const handleResidenceChange = (nextResidence: string) => {
    setResidenceCountry(nextResidence);
    if (nextResidence !== "Same as passport") {
      setOriginCity(nextResidence);
    } else {
      setOriginCity(passportCountry);
    }
  };

  const toggleHeldVisa = (visa: string) => {
    setHeldVisas((prev) =>
      prev.includes(visa) ? prev.filter((item) => item !== visa) : [...prev, visa]
    );
  };

  const persistPassportPrefs = (nextPassport: string, nextResidence: string, nextHeld: string[]) => {
    try {
      localStorage.setItem(
        PASSPORT_PREFS_STORAGE_KEY,
        JSON.stringify({
          passportCountry: nextPassport,
          residenceCountry: nextResidence,
          heldVisas: nextHeld,
          visaPreference: "any",
        })
      );
    } catch {
      // ignore storage quota errors
    }
  };

  const runLiveVisaCheck = async (overrides?: {
    passport?: string;
    residence?: string;
    held?: string[];
    origin?: string;
    destination?: string;
  }) => {
    const targetPassport = overrides?.passport ?? passportCountry;
    const targetResidence = overrides?.residence ?? residenceCountry;
    const targetHeld = overrides?.held ?? effectiveHeldVisas;
    const targetOrigin = overrides?.origin ?? originCity;
    const targetDest = (overrides?.destination ?? destinationQuery).trim();

    if (!targetDest) {
      setCheckError("Enter a destination city or country to check visa rules.");
      return;
    }

    setMode("process");
    setIsChecking(true);
    setCheckError(null);
    persistPassportPrefs(targetPassport, targetResidence, targetHeld);

    try {
      const res = await fetch("/api/visa-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          passportCountry: targetPassport,
          residenceCountry: targetResidence,
          heldVisas: targetHeld,
          origin: targetOrigin || targetResidence,
          destination: targetDest,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Unable to verify entry requirements right now.");
      }
      setLiveResult(data as VisaLookupResult);
    } catch (err: any) {
      setCheckError(err?.message || "Failed to check entry requirements.");
    } finally {
      setIsChecking(false);
    }
  };

  const handleBenchmarkSelect = (preset: (typeof QUICK_COMPARE_EXAMPLES)[number]) => {
    setPassportCountry(preset.passportCountry);
    setResidenceCountry(preset.residenceCountry);
    setHeldVisas(preset.heldVisas);
    setOriginCity(preset.residenceCountry);
    setDestinationQuery(preset.destination);
    runLiveVisaCheck({
      passport: preset.passportCountry,
      residence: preset.residenceCountry,
      held: preset.heldVisas,
      origin: preset.residenceCountry,
      destination: preset.destination,
    });
  };

  const handleCheckRuleProcess = (rule: CuratedVisaRule) => {
    const destLabel = `${rule.destination.split("(")[0].trim()}, ${rule.country}`;
    setDestinationQuery(destLabel);
    runLiveVisaCheck({ destination: destLabel });
  };

  const buildPlannerUrl = (destinationName: string) => {
    const params = new URLSearchParams();
    params.set("destination", destinationName);
    if (passportCountry) params.set("passport", passportCountry);
    if (residenceCountry) params.set("residence", residenceCountry);
    if (effectiveHeldVisas.length > 0) params.set("heldVisas", effectiveHeldVisas.join(","));
    if (originCity) params.set("origin", originCity);
    return `/?${params.toString()}`;
  };

  return (
    <div className="space-y-8">
      {/* Control Strip & Mode Switch */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <h2 className="text-lg font-display font-bold text-slate-950">
              Your Passport &amp; Residency Profile
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Include where you live and visas you hold—they often unlock visa-free zones or online e-Visas.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Visa explorer mode"
            className="inline-flex bg-slate-100 p-1 rounded-xl self-start md:self-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "explore"}
              onClick={() => setMode("explore")}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                mode === "explore"
                  ? "bg-slate-950 text-white"
                  : "text-slate-600 hover:text-slate-950"
              }`}
            >
              <Globe2 className="w-3.5 h-3.5" />
              <span>Where Can I Go?</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "process"}
              onClick={() => setMode("process")}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                mode === "process"
                  ? "bg-slate-950 text-white"
                  : "text-slate-600 hover:text-slate-950"
              }`}
            >
              <FileCheck2 className="w-3.5 h-3.5" />
              <span>Check Trip Process</span>
            </button>
          </div>
        </div>

        {/* Shared Traveler Document Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="visa-passport-select"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Passport Nationality
            </label>
            <select
              id="visa-passport-select"
              value={passportCountry}
              onChange={(e) => setPassportCountry(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
            >
              {PASSPORT_OPTIONS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="visa-residence-select"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Currently Living In / Departing From
            </label>
            <select
              id="visa-residence-select"
              value={residenceCountry}
              onChange={(e) => handleResidenceChange(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
            >
              {RESIDENCE_OPTIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="visa-origin-input"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Departure City / Airport Hub
            </label>
            <input
              id="visa-origin-input"
              type="text"
              value={originCity}
              onChange={(e) => setOriginCity(e.target.value)}
              placeholder="e.g. London, UK or Lagos, Nigeria"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
            />
          </div>
        </div>

        {/* Active Multi-Entry Visas / Residence Permits Held */}
        <div className="space-y-2">
          <span className="block text-xs font-semibold text-slate-700">
            Valid Multi-Entry Visas or Residence Permits Held
          </span>
          <div className="flex flex-wrap gap-2">
            {HELD_VISA_OPTIONS.map((visa) => {
              const isHeld = effectiveHeldVisas.includes(visa);
              return (
                <button
                  key={visa}
                  type="button"
                  onClick={() => toggleHeldVisa(visa)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                    isHeld
                      ? "bg-blue-600 text-white border-blue-600"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300"
                  }`}
                >
                  {visa}
                </button>
              );
            })}
          </div>
        </div>

        {/* Mode-specific secondary bar */}
        {mode === "process" ? (
          <div className="pt-4 border-t border-slate-200 space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                runLiveVisaCheck();
              }}
              className="flex flex-col sm:flex-row gap-3"
            >
              <div className="flex-1 relative">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={destinationQuery}
                  onChange={(e) => setDestinationQuery(e.target.value)}
                  placeholder="Enter specific city or country (e.g. Sharm El Sheikh, Egypt or Cairo, Egypt or Tokyo, Japan)"
                  aria-label="Destination city or country"
                  className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-950 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={isChecking || !destinationQuery.trim()}
                className="px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-semibold text-sm rounded-xl transition cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-2"
              >
                <Search className="w-4 h-4" />
                <span>{isChecking ? "Checking Live Rules..." : "Check Entry & Visa Process"}</span>
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-500 font-semibold">Real-world city comparisons:</span>
              {QUICK_COMPARE_EXAMPLES.map((ex) => (
                <button
                  key={ex.label}
                  type="button"
                  onClick={() => handleBenchmarkSelect(ex)}
                  className="px-2.5 py-1 bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 rounded-lg font-medium transition cursor-pointer whitespace-nowrap shrink-0"
                >
                  {ex.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="pt-4 border-t border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {STATUS_FILTER_TABS.map((tab) => {
                const active = statusFilter === tab.id;
                const count = statusCounts[tab.id];
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                      active
                        ? "bg-blue-600 text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {tab.label} ({count})
                  </button>
                );
              })}
            </div>

            <div className="relative w-full lg:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={catalogSearch}
                onChange={(e) => setCatalogSearch(e.target.value)}
                placeholder="Filter city, country, or zone..."
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
              />
            </div>
          </div>
        )}
      </section>

      {/* MODE B: LIVE SEARCH-GROUNDED TRIP PROCESS REPORT */}
      {mode === "process" && (
        <section aria-live="polite" className="space-y-6">
          {checkError && (
            <div className="bg-red-50 border border-red-200 text-red-800 rounded-xl p-4 text-sm flex items-start gap-2.5">
              <ShieldAlert className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Unable to complete lookup</p>
                <p className="text-xs text-red-700 mt-0.5">{checkError}</p>
              </div>
            </div>
          )}

          {isChecking && (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
              <div className="w-7 h-7 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-sm font-semibold text-slate-900">
                Checking {passportCountry} entry rules for {destinationQuery}...
              </p>
              <p className="text-xs text-slate-500">
                Evaluating city-zone stamps (e.g. resort corridors vs. capital hubs), held-visa unlocks, transit requirements, and official portals.
              </p>
            </div>
          )}

          {!isChecking && !liveResult && !checkError && (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1 max-w-2xl">
                <h3 className="text-base font-display font-bold text-slate-950">
                  Test Any Passport + Residency + City Combination
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Enter any destination city or country above—or click a quick scenario like{" "}
                  <strong>Nigeria + UK eVisa -&gt; Sharm El Sheikh</strong> vs.{" "}
                  <strong>Cairo</strong>—to inspect real-time entry steps, transit warnings, and document checklists.
                </p>
              </div>
              <button
                type="button"
                onClick={() => runLiveVisaCheck()}
                className="px-5 py-2.5 bg-slate-950 hover:bg-blue-600 text-white text-xs font-semibold rounded-xl transition cursor-pointer whitespace-nowrap shrink-0"
              >
                Run Check for {destinationQuery.split(",")[0]}
              </button>
            </div>
          )}

          {!isChecking && liveResult && (
            <div className="space-y-6">
              {/* Primary Verdict Card */}
              <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 border-b border-slate-200 pb-6">
                  <div className="space-y-2 max-w-3xl">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className={`font-bold ${VISA_STATUS_META[liveResult.status].toneClass}`}>
                        {liveResult.statusLabel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Passport: {liveResult.passportCountry}</span>
                      {liveResult.residenceCountry !== "Same as passport" && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Residence: {liveResult.residenceCountry}</span>
                        </>
                      )}
                      {liveResult.groundedWithSearch && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-emerald-700 font-semibold">Live Search Verified</span>
                        </>
                      )}
                    </div>

                    <h3 className="text-2xl sm:text-3xl font-display font-extrabold text-slate-950 tracking-tight">
                      {liveResult.destination}
                    </h3>
                    <p className="text-sm sm:text-base font-semibold text-slate-900 leading-relaxed">
                      {liveResult.headline}
                    </p>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {liveResult.summary}
                    </p>
                  </div>

                  <Link
                    href={buildPlannerUrl(liveResult.destination)}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition whitespace-nowrap shrink-0 self-start"
                  >
                    <PlaneTakeoff className="w-4 h-4" />
                    <span>Plan Trip to {liveResult.destination.split(",")[0]}</span>
                  </Link>
                </div>

                {/* Key Tabular Metrics Row */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 tabular-nums">
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                      Allowed Stay
                    </span>
                    <span className="text-sm font-bold text-slate-950 mt-1 block">
                      {liveResult.maxStay}
                    </span>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                      Recommended Lead Time
                    </span>
                    <span className="text-sm font-bold text-slate-950 mt-1 block">
                      {liveResult.leadTime}
                    </span>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                      Estimated Official Fee
                    </span>
                    <span className="text-sm font-bold text-slate-950 mt-1 block">
                      {liveResult.estimatedFee}
                    </span>
                  </div>
                </div>

                {/* City / Zone Exceptions Highlight (e.g., Sharm El Sheikh vs Cairo) */}
                {liveResult.cityExceptions.length > 0 && (
                  <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-5 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-900">
                      <Compass className="w-4 h-4 text-amber-700 shrink-0" />
                      <span>City &amp; Resort Zone Rules vs. Rest of Country</span>
                    </div>
                    <div className="space-y-3">
                      {liveResult.cityExceptions.map((ex, idx) => (
                        <div key={idx} className="space-y-1 text-xs sm:text-sm">
                          <p className="font-bold text-slate-950">{ex.zone}</p>
                          <p className="text-slate-700 leading-relaxed">{ex.ruleSummary}</p>
                          <p className="text-amber-950 font-medium leading-relaxed">
                            Contrast: {ex.comparisonNote}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Residency Unlock + Transit Warning Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-1.5">
                    <span className="text-xs font-bold uppercase tracking-wider text-blue-700 block">
                      Residency &amp; Held-Visa Impact
                    </span>
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                      {liveResult.residencyUnlockNote}
                    </p>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-1.5">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-700 block">
                      Airport &amp; Transit Watchout
                    </span>
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                      {liveResult.transitWarning}
                    </p>
                  </div>
                </div>
              </div>

              {/* Step-by-Step Playbook & Document Checklist */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                  <h4 className="text-base font-display font-bold text-slate-950">
                    Step-by-Step Entry Process
                  </h4>
                  <ol className="space-y-4">
                    {liveResult.steps.map((s) => (
                      <li key={s.step} className="flex items-start gap-3">
                        <span className="w-6 h-6 rounded-lg bg-slate-950 text-white text-xs font-bold flex items-center justify-center shrink-0 tabular-nums mt-0.5">
                          {s.step}
                        </span>
                        <div className="space-y-0.5">
                          <p className="text-sm font-bold text-slate-900">{s.title}</p>
                          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                            {s.detail}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="lg:col-span-5 space-y-6">
                  <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
                    <h4 className="text-base font-display font-bold text-slate-950">
                      Documents Checklist
                    </h4>
                    <ul className="space-y-2.5">
                      {liveResult.documentsChecklist.map((doc, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-xs sm:text-sm text-slate-700">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{doc}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {(liveResult.officialLinks.length > 0 || liveResult.groundingSources.length > 0) && (
                    <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
                      <h4 className="text-sm font-display font-bold text-slate-950">
                        Official Portals &amp; Verification Sources
                      </h4>
                      <div className="space-y-2">
                        {liveResult.officialLinks.map((link) => (
                          <a
                            key={link.uri}
                            href={link.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-between gap-2 p-2.5 bg-slate-50 hover:bg-blue-50 border border-slate-200 rounded-xl text-xs font-semibold text-blue-700 transition"
                          >
                            <span className="truncate">{link.title}</span>
                            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                          </a>
                        ))}
                        {liveResult.groundingSources.map((src) => (
                          <a
                            key={src.uri}
                            href={src.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-between gap-2 px-2.5 py-2 border border-slate-200 hover:border-slate-300 rounded-xl text-xs text-slate-600 hover:text-slate-950 transition"
                          >
                            <span className="truncate">{src.title}</span>
                            <ExternalLink className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <p className="text-xs text-slate-500 leading-relaxed">
                Checked {liveResult.lastChecked} · {liveResult.disclaimer}
              </p>
            </div>
          )}
        </section>
      )}

      {/* MODE A: "WHERE DOES MY PASSPORT TAKE ME?" FILTERABLE DIRECTORY */}
      {mode === "explore" && (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h3 className="text-lg font-display font-bold text-slate-950">
              Matched Entry Benchmarks for {passportCountry} Passport
              {effectiveHeldVisas.length > 0
                ? ` (${effectiveHeldVisas.join(" + ")})`
                : ""}
            </h3>
            <span className="text-xs text-slate-500 tabular-nums">
              Showing {matchingCatalog.length} curated route{matchingCatalog.length === 1 ? "" : "s"} · Need another country? Use Check Trip Process
            </span>
          </div>

          {matchingCatalog.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
              <p className="text-sm font-semibold text-slate-800">
                No pre-cataloged entries matched that exact filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setDestinationQuery(catalogSearch || "London, UK");
                  runLiveVisaCheck({ destination: catalogSearch || "London, UK" });
                }}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl transition cursor-pointer"
              >
                Run Live Web Check Instead
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {matchingCatalog.map((rule) => {
                const statusMeta = VISA_STATUS_META[rule.status];
                const cleanCity = rule.destination.split("(")[0].trim();
                const planTarget = cleanCity.includes(rule.country)
                  ? cleanCity
                  : `${cleanCity}, ${rule.country}`;

                return (
                  <article
                    key={rule.id}
                    className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-slate-300 transition"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                        <span className={`font-bold ${statusMeta.toneClass}`}>
                          {statusMeta.shortLabel}
                        </span>
                        <span className="tabular-nums font-medium">{rule.maxStay}</span>
                      </div>

                      <div>
                        <h4 className="text-base font-display font-bold text-slate-950 leading-snug">
                          {rule.destination}
                        </h4>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {rule.country} · Lead time: {rule.leadTime} · Fee: {rule.estimatedFee}
                        </p>
                      </div>

                      <p className="text-xs text-slate-700 leading-relaxed">
                        {rule.headline}
                      </p>

                      {rule.cityException && (
                        <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3 text-xs text-amber-950 leading-relaxed">
                          <span className="font-bold block">{rule.cityException.zone}:</span>
                          <span>{rule.cityException.comparisonNote}</span>
                        </div>
                      )}

                      {rule.requiresResidenceOrVisaAnyOf && rule.requiresResidenceOrVisaAnyOf.length > 0 && (
                        <p className="text-[11px] font-semibold text-blue-700 flex items-center gap-1">
                          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                          <span>Unlocked by your held visa / residence status</span>
                        </p>
                      )}
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCheckRuleProcess(rule)}
                        className="flex-1 py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl transition cursor-pointer whitespace-nowrap"
                      >
                        Full Visa Steps
                      </button>
                      <Link
                        href={buildPlannerUrl(planTarget)}
                        className="flex-1 py-2 px-3 bg-slate-950 hover:bg-blue-600 text-white text-xs font-semibold rounded-xl transition inline-flex items-center justify-center gap-1 whitespace-nowrap"
                      >
                        <span>Plan Trip</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

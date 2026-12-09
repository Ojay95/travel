"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Compass, Mail, User, Shield, CheckCircle,
  Star, ArrowRight, Eye, EyeOff, Globe,
  Sparkles, Check, ChevronRight, Play, Lock,
  Calendar, Users, DollarSign, Laptop, MapPin,
  Phone, HelpCircle, ShieldCheck, Database, FileText, Menu, X,
  ChevronDown, Map, BookOpen
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { auth } from "../lib/firebase";
import AventurLogo from "./AventurLogo";
import SiteFooter from "./SiteFooter";
import { LANDING_FAQS } from "../lib/seo";
import { trackEvent } from "../lib/analytics";
import {
  SEASON_REGIONS,
  STARTER_SEASONAL_HUBS,
  getSeasonProximityLabel,
  sortSeasonalHubsByUpcoming,
} from "../lib/seasonalSeed";
import { SeasonalHub, SeasonRegion } from "../types";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  getAdditionalUserInfo,
  updateProfile,
  sendEmailVerification,
  signOut
} from "firebase/auth";

interface AventurLandingAuthProps {
  onAuthSuccess: (user: { name: string; email: string }) => void;
  onContinueAsGuest?: () => void;
}

export default function AventurLandingAuth({ onAuthSuccess, onContinueAsGuest }: AventurLandingAuthProps) {
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [verificationSent, setVerificationSent] = useState(false);

  // Custom hero prompt & seasonal filter state
  const [heroPrompt, setHeroPrompt] = useState("");
  const [selectedSeasonRegion, setSelectedSeasonRegion] = useState<"All" | SeasonRegion>("All");

  const sortedSeasonalHubs = React.useMemo(
    () => sortSeasonalHubsByUpcoming(STARTER_SEASONAL_HUBS),
    []
  );

  const visibleSeasonalHubs = React.useMemo(() => {
    const base =
      selectedSeasonRegion === "All"
        ? sortedSeasonalHubs
        : sortedSeasonalHubs.filter((hub) => hub.region === selectedSeasonRegion);
    return base.slice(0, 6);
  }, [selectedSeasonRegion, sortedSeasonalHubs]);

  React.useEffect(() => {
    if (!isAuthModalOpen) {
      setVerificationSent(false);
    }
  }, [isAuthModalOpen]);

  // [CONFIRM: Destination cards use local WebP copies of Unsplash photos (Unsplash License, no attribution required; confirm if custom photography or photographer credits are preferred)]
  const popularDestinations = [
    {
      slug: "kyoto-japan",
      name: "Kyoto Sanctuaries",
      country: "Japan",
      season: "Oct - May",
      cost: "$$$",
      image: "/images/destinations/kyoto-japan.webp",
      highlights: ["Fushimi Inari Torii", "Arashiyama Bamboo Forest", "Zen Gardens"]
    },
    {
      slug: "serengeti-tanzania",
      name: "Serengeti Savannah",
      country: "Tanzania",
      season: "Jun - Oct",
      cost: "$$$$",
      image: "/images/destinations/serengeti-tanzania.webp",
      highlights: ["Nile River Crossings", "Big Five Safaris", "Glamping Tents"]
    },
    {
      slug: "machu-picchu-peru",
      name: "Machu Picchu Citadel",
      country: "Peru",
      season: "May - Sep",
      cost: "$$",
      image: "/images/destinations/machu-picchu-peru.webp",
      highlights: ["Inca Trail Paths", "Sacred Valley Hikes", "Sun Gate Vibe"]
    },
    {
      slug: "santorini-greece",
      name: "Santorini Horizon",
      country: "Greece",
      season: "Jun - Sep",
      cost: "$$$$",
      image: "/images/destinations/santorini-greece.webp",
      highlights: ["Oia Caldera Sunset", "Volcano Catamaran", "Blue Dome Villas"]
    },
    {
      slug: "petra-jordan",
      name: "Petra Rock Gorges",
      country: "Jordan",
      season: "Mar - May",
      cost: "$$$",
      image: "/images/destinations/petra-jordan.webp",
      highlights: ["Al-Khazneh Treasury", "Siq Canyon Walk", "Monastery Trails"]
    },
    {
      slug: "queenstown-new-zealand",
      name: "Queenstown Alpines",
      country: "New Zealand",
      season: "Nov - Apr",
      cost: "$$$",
      image: "/images/destinations/queenstown-new-zealand.webp",
      highlights: ["Milford Sound Fiord", "Glacial Lake Cruise", "Adrenaline Jumps"]
    }
  ];

  const faqs = LANDING_FAQS;

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!email.trim() || !password.trim()) {
      setFormError("Please provide both email address and password.");
      return;
    }
    if (authMode === "signup" && !name.trim()) {
      setFormError("Please provide your name.");
      return;
    }

    setIsLoading(true);

    try {
      if (authMode === "signup") {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(userCredential.user, { displayName: name });
        await sendEmailVerification(userCredential.user);
        trackEvent("sign_up", { method: "email" });
        await signOut(auth);
        localStorage.removeItem("aventur_user_session");
        setVerificationSent(true);
      } else {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);

        if (!userCredential.user.emailVerified) {
          await signOut(auth);
          localStorage.removeItem("aventur_user_session");
          throw new Error("Please verify your email address before logging in.");
        }

        const displayName = userCredential.user.displayName || email.split("@")[0];
        const payload = {
          name: displayName.charAt(0).toUpperCase() + displayName.slice(1),
          email: userCredential.user.email || email.toLowerCase()
        };
        localStorage.setItem("aventur_user_session", JSON.stringify(payload));
        setIsAuthModalOpen(false);
        onAuthSuccess(payload);
      }
    } catch (err: any) {
      let message = err.message || "Authentication failed.";
      if (err.code === "auth/invalid-credential" || err.code === "auth/wrong-password" || err.code === "auth/user-not-found") {
        message = "Incorrect email address or password.";
      } else if (err.code === "auth/weak-password") {
        message = "Password must be at least 6 characters long.";
      } else if (err.code === "auth/email-already-in-use") {
        message = "This email address is already registered.";
      }
      setFormError(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    setFormError(null);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      const result = await signInWithPopup(auth, provider);
      if (getAdditionalUserInfo(result)?.isNewUser) {
        trackEvent("sign_up", { method: "google" });
      }
      const userObj = result.user;
      const payload = {
        name: userObj.displayName || userObj.email?.split("@")[0] || "Traveler",
        email: userObj.email || "unknown@domain.com"
      };
      localStorage.setItem("aventur_user_session", JSON.stringify(payload));
      setIsAuthModalOpen(false);
      onAuthSuccess(payload);
    } catch (err: any) {
      const code = err?.code || "";
      if (code === "auth/popup-blocked") {
        setFormError("Google sign-in popup was blocked by your browser or preview frame. Please allow popups or open the site in a new tab.");
      } else if (code === "auth/unauthorized-domain") {
        const host = typeof window !== "undefined" ? window.location.hostname : "this domain";
        setFormError(`Google sign-in is not authorized for "${host}". Add this domain in Firebase Authentication settings.`);
      } else if (code !== "auth/popup-closed-by-user" && code !== "auth/cancelled-popup-request") {
        setFormError(err.message || "Failed to authenticate via Google.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const persistHeroPrompt = () => {
    if (heroPrompt.trim()) {
      localStorage.setItem("aventur_hero_prompt", heroPrompt.trim());
    }
  };

  const handleHeroGenerate = () => {
    trackEvent("generate_trip_click", {
      has_prompt: Boolean(heroPrompt.trim()),
    });
    persistHeroPrompt();
    if (onContinueAsGuest) {
      onContinueAsGuest();
    } else {
      setAuthMode("signup");
      setIsAuthModalOpen(true);
    }
  };

  const openAuthWithPreselection = (destName: string) => {
    localStorage.setItem("aventur_deep_inspiration", destName);
    if (onContinueAsGuest) {
      onContinueAsGuest();
    } else {
      setAuthMode("signup");
      setIsAuthModalOpen(true);
    }
  };

  const launchSeasonalPlanner = (hub: SeasonalHub) => {
    trackEvent("seasonal_hub_plan_click", { season: hub.slug });
    localStorage.setItem("aventur_deep_inspiration", hub.featuredDestination);
    localStorage.setItem("aventur_season_context", hub.seasonTag);
    localStorage.setItem("aventur_days_hint", String(hub.plannerSuggestedDays));
    if (onContinueAsGuest) {
      onContinueAsGuest();
    } else {
      setAuthMode("signup");
      setIsAuthModalOpen(true);
    }
  };

  return (
      <div className="w-full font-sans text-slate-800 bg-slate-50 selection:bg-blue-500 selection:text-white pb-12">

        {/* FLOATING STICKY HEADER WITH CORNER RADIUS */}
        <div className="sticky top-4 z-50 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <header className="w-full bg-white/80 backdrop-blur-md border border-slate-200/80 rounded-2xl shadow-sm transition-all">
            <div className="px-4 sm:px-6 h-16 flex items-center justify-between">
              {/* Header Logo */}
              <Link href="/" className="flex items-center" aria-label="Aventtur home">
                <AventurLogo size="sm" showTagline={true} />
              </Link>
              {/* Desktop Nav */}
              <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
                <a href="#how-it-works" className="hover:text-blue-600 transition-colors whitespace-nowrap">How It Works</a>
                <Link href="/seasons" className="hover:text-blue-600 transition-colors whitespace-nowrap">Seasons</Link>
                <Link href="/destinations" className="hover:text-blue-600 transition-colors whitespace-nowrap">Travel Guides</Link>
                <Link href="/blog" className="hover:text-blue-600 transition-colors whitespace-nowrap">Blog</Link>
                <a href="#faq" className="hover:text-blue-600 transition-colors whitespace-nowrap">FAQ</a>
              </nav>

              <div className="flex items-center gap-3">
                <button
                    onClick={() => {
                      trackEvent("sign_in_click", { location: "header_desktop" });
                      setAuthMode("login");
                      setIsAuthModalOpen(true);
                    }}
                    className="hidden md:inline-flex px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs rounded-xl shadow-sm transition-all"
                >
                  Sign In
                </button>

                <button
                    onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                    className="md:hidden p-2 text-slate-700 hover:bg-slate-100 rounded-xl transition-colors"
                    aria-label="Toggle Navigation"
                >
                  {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                </button>
              </div>
            </div>

            {/* Mobile Nav Dropdown with Rounded Bottom Corners */}
            <AnimatePresence>
              {isMobileMenuOpen && (
                  <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="md:hidden border-t border-slate-100 bg-white/95 backdrop-blur-md px-6 pt-3 pb-6 space-y-3 font-medium text-slate-600 rounded-b-2xl"
                  >
                    <a href="#how-it-works" onClick={() => setIsMobileMenuOpen(false)} className="block py-2 hover:text-blue-600">How It Works</a>
                    <Link href="/seasons" onClick={() => setIsMobileMenuOpen(false)} className="block py-2 hover:text-blue-600">Seasons</Link>
                    <Link href="/destinations" onClick={() => setIsMobileMenuOpen(false)} className="block py-2 hover:text-blue-600">Travel Guides</Link>
                    <Link href="/blog" onClick={() => setIsMobileMenuOpen(false)} className="block py-2 hover:text-blue-600">Blog</Link>
                    <a href="#faq" onClick={() => setIsMobileMenuOpen(false)} className="block py-2 hover:text-blue-600">FAQ</a>
                    <button
                        onClick={() => {
                          trackEvent("sign_in_click", { location: "header_mobile" });
                          setIsMobileMenuOpen(false);
                          setAuthMode("login");
                          setIsAuthModalOpen(true);
                        }}
                        className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm rounded-xl shadow-md transition-all"
                    >
                      Sign In
                    </button>
                  </motion.div>
              )}
            </AnimatePresence>
          </header>
        </div>

        {/* HERO SECTION */}
        <section className="relative overflow-hidden pt-12 pb-20 md:pt-16 md:pb-28">
          <div className="absolute top-0 left-1/2 -z-10 h-[450px] w-[800px] -translate-x-1/2 rounded-full bg-blue-500/10 blur-3xl" />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">

              {/* Left Content Column */}
              <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-xs font-semibold">
                  <Sparkles className="w-4 h-4 text-blue-600 animate-pulse" />
                  <span>Next-Gen Travel Intelligence</span>
                </div>

                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 tracking-tight leading-[1.12]">
                  Plan Your Perfect Trip in <span className="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">Minutes with AI</span>
                </h1>

                <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
                  Tell Aventtur your dates, budget, and travel style to get a day-by-day itinerary with estimated flight and hotel costs in minutes.
                </p>

                {/* Interactive Quick Generator Form */}
                <div className="p-2 bg-white rounded-2xl shadow-xl shadow-slate-200/60 border border-slate-200/80 flex flex-col sm:flex-row gap-2 max-w-xl mx-auto lg:mx-0">
                  <input
                      type="text"
                      value={heroPrompt}
                      onChange={(e) => setHeroPrompt(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleHeroGenerate();
                        }
                      }}
                      placeholder="Where to? (e.g. 5 days in Kyoto under $1,500)"
                      className="flex-1 px-4 py-3 text-sm text-slate-800 focus:outline-none placeholder:text-slate-400 bg-transparent"
                  />
                  <button
                      onClick={handleHeroGenerate}
                      className="px-6 py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm rounded-xl transition-all shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 shrink-0 cursor-pointer"
                  >
                    <span>Generate Trip</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="pt-4 flex flex-wrap items-center justify-center lg:justify-start gap-6 text-xs text-slate-500 font-medium">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle className="w-4 h-4 text-emerald-500" />
                    No sign-up required to try
                  </span>
                  <span className="flex items-center gap-1.5">
                    <CheckCircle className="w-4 h-4 text-emerald-500" />
                    Offline-Ready Trip Journal
                  </span>
                  <span className="flex items-center gap-1.5">
                    <CheckCircle className="w-4 h-4 text-emerald-500" />
                    Now in early access
                  </span>
                </div>
              </div>

              {/* Right App Workspace Mockup with Corner Radius */}
              <div className="lg:col-span-5">
                <div className="relative mx-auto max-w-md lg:max-w-none rounded-3xl bg-slate-900 p-5 shadow-2xl ring-1 ring-slate-800 text-left font-sans">

                  {/* Header Window Bar */}
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
                    <div className="flex items-center gap-1.5">
                      <div className="w-3 h-3 rounded-full bg-red-500/80" />
                      <div className="w-3 h-3 rounded-full bg-yellow-500/80" />
                      <div className="w-3 h-3 rounded-full bg-green-500/80" />
                    </div>
                    <span className="text-[11px] font-mono text-slate-400">AVENTTUR WORKSPACE</span>
                  </div>

                  {/* Simulated App Content */}
                  <div className="space-y-4">
                    <div className="bg-slate-800/80 p-3.5 rounded-2xl border border-slate-700/60 flex items-center justify-between">
                      <div>
                        <div className="text-sm font-bold text-white flex items-center gap-1.5">
                          <MapPin className="w-4 h-4 text-blue-400" />
                          7 Days in Kyoto, Japan
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5">Estimated Budget: $1,850 - $2,400</div>
                      </div>
                      {/* [CONFIRM: Confirm whether to keep "Sample itinerary" label or remove badge] */}
                      <span className="px-2.5 py-1 bg-blue-500/20 text-blue-300 border border-blue-500/30 text-[10px] font-mono font-bold rounded-full">
                      Sample itinerary
                    </span>
                    </div>

                    <div className="space-y-2.5">
                      <div className="p-3 bg-slate-950/60 rounded-2xl border border-slate-800 flex gap-3 items-center">
                        <div className="w-8 h-8 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400 font-bold text-xs shrink-0">
                          D1
                        </div>
                        <div>
                          <div className="text-xs font-semibold text-slate-200">Arashiyama Bamboo Forest & Tenryu-ji</div>
                          <div className="text-[11px] text-slate-400">Morning Walk • Traditional Matcha Tea</div>
                        </div>
                      </div>

                      <div className="p-3 bg-slate-950/60 rounded-2xl border border-slate-800 flex gap-3 items-center">
                        <div className="w-8 h-8 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400 font-bold text-xs shrink-0">
                          D2
                        </div>
                        <div>
                          <div className="text-xs font-semibold text-slate-200">Fushimi Inari Shrine Hike</div>
                          <div className="text-[11px] text-slate-400">Early Morning • Torii Gates Tour</div>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-slate-400">
                      <div className="flex flex-wrap gap-2">
                        <span className="px-2.5 py-1 rounded-xl bg-slate-800 border border-slate-700">Prices are estimates</span>
                        <span className="px-2.5 py-1 rounded-xl bg-slate-800 border border-slate-700">AI-generated sample</span>
                      </div>
                      <Link
                        href="/itineraries/7-days-in-japan"
                        className="text-blue-400 hover:text-blue-300 font-semibold hover:underline"
                      >
                        Read full 7-day sample &rarr;
                      </Link>
                    </div>
                  </div>

                </div>
              </div>

            </div>
          </div>
        </section>

        {/* HOW IT WORKS SECTION WITH ROUNDED CONTAINER */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 my-12" id="how-it-works">
          <div className="bg-white border border-slate-200 rounded-3xl p-8 sm:p-12 text-center shadow-xs">
            <div className="max-w-2xl mx-auto space-y-3 mb-12">
              <span className="text-xs font-bold uppercase tracking-widest text-blue-600 font-mono">Zero Friction</span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">How It Works</h2>
              <p className="text-slate-600 text-sm sm:text-base">
                Your personalized vacation plan takes three simple steps to assemble.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
              <div className="bg-slate-50 border border-slate-200/80 p-6 rounded-2xl space-y-4 hover:border-blue-200 transition-colors">
                <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-sm">
                  1
                </div>
                <h3 className="text-lg font-bold text-slate-900">Tell Us About Your Trip</h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Provide travel dates, departure city, companions, and preferences. Enter a specific destination or let the AI discover options for you.
                </p>
              </div>

              <div className="bg-slate-50 border border-slate-200/80 p-6 rounded-2xl space-y-4 hover:border-blue-200 transition-colors">
                <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-sm">
                  2
                </div>
                <h3 className="text-lg font-bold text-slate-900">AI Builds Your Itinerary</h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Itineraries are generated with AI to suggest a customized daily schedule, estimated costs, and lodging options.
                </p>
              </div>

              <div className="bg-slate-50 border border-slate-200/80 p-6 rounded-2xl space-y-4 hover:border-blue-200 transition-colors">
                <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-sm">
                  3
                </div>
                <h3 className="text-lg font-bold text-slate-900">Review, Save &amp; Book</h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Open external links to check current hotel and flight pricing, and keep your saved itinerary in your browser journal.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* FEATURES SECTION */}
        <section className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12" id="features">
          <div className="max-w-2xl space-y-3 text-left">
            <span className="text-xs font-bold uppercase tracking-widest text-blue-600 font-mono">Complete Travel Suite</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">Everything You Need to Travel Smarter</h2>
            <p className="text-slate-600 text-sm sm:text-base">
              Aventtur brings AI trip customization, estimated budgets, and external booking links into one workspace.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 text-left">
            <div className="bg-white border border-slate-200 p-6 rounded-2xl space-y-3 hover:shadow-md transition-shadow">
              <Sparkles className="w-6 h-6 text-blue-600" />
              <h3 className="text-base font-bold text-slate-900">Adaptive Itinerary Generation</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Itineraries are generated with AI into day-by-day plans. Request a different version of any day to swap activities or pace.
              </p>
            </div>

            <div className="bg-white border border-slate-200 p-6 rounded-2xl space-y-3 hover:shadow-md transition-shadow">
              <DollarSign className="w-6 h-6 text-blue-600" />
              <h3 className="text-base font-bold text-slate-900">Estimated Trip Budgets</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Estimated cost ranges for flights and hotel tiers (budget, mid, luxury) from your departure city help you plan ahead.
              </p>
            </div>

            <div className="bg-white border border-slate-200 p-6 rounded-2xl space-y-3 hover:shadow-md transition-shadow">
              <Laptop className="w-6 h-6 text-blue-600" />
              <h3 className="text-base font-bold text-slate-900">Browser Trip Storage</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Saved guest plans are stored locally in your browser so you can open notes and daily schedules offline on your device.
              </p>
            </div>

            <div className="bg-white border border-slate-200 p-6 rounded-2xl space-y-3 hover:shadow-md transition-shadow">
              <MapPin className="w-6 h-6 text-blue-600" />
              <h3 className="text-base font-bold text-slate-900">Accommodation Suggestions</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Browse suggested stays across budget tiers with outbound links to check live rates and availability on Booking.com.
              </p>
            </div>

            {/* [CONFIRM: Removed "Vetted Local Guides" feature card because workspace guide profiles/messaging use static demo data with no real guide network] */}
            {/* [CONFIRM: Replaced "Absolute Privacy First / No invasive tracking / data encryption" with factual storage copy matching Firestore traffic/click logging and IndexedDB/Firebase behavior] */}
            <div className="bg-white border border-slate-200 p-6 rounded-2xl space-y-3 hover:shadow-md transition-shadow">
              <ShieldCheck className="w-6 h-6 text-blue-600" />
              <h3 className="text-base font-bold text-slate-900">Optional Account Sync</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Try the planner without signing up, or sign in to sync saved itineraries with your account and export JSON backups anytime.
              </p>
            </div>
          </div>
        </section>

        {/* SAMPLE ITINERARY SECTION WITH ROUNDED CARD WRAPPER */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 my-12" id="sample-itinerary">
          <div className="bg-slate-900 text-white p-8 sm:p-12 rounded-3xl shadow-2xl text-left border border-slate-800">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">

              <div className="lg:col-span-4 space-y-6">
                <span className="text-xs font-bold uppercase tracking-widest text-blue-400 font-mono">Sample Itinerary</span>
                <h2 className="text-3xl font-extrabold text-white">Sample AI Trip Plan</h2>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Sample itinerary for a midrange trip to Japan for illustration only, not a live quote.
                </p>

                <div className="space-y-3 border-y border-slate-800 py-4 text-xs font-mono text-slate-300">
                  <div className="flex justify-between">
                    <span>Trip Type:</span>
                    <span className="font-bold text-white">Couples Adventure</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Duration:</span>
                    <span className="font-bold text-white">7 Days / 6 Nights</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Estimated Cost:</span>
                    <span className="font-bold text-emerald-400">$1,850 - $2,400</span>
                  </div>
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Costs are estimates, not live quotes. Check prices with the provider before you book.
                </p>

                <button
                    onClick={() => { setAuthMode("signup"); setIsAuthModalOpen(true); }}
                    className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-xl shadow-md transition-all cursor-pointer"
                >
                  Generate Your Own Trip
                </button>
              </div>

              <div className="lg:col-span-8 bg-slate-950 border border-slate-800 p-6 rounded-2xl shadow-xl space-y-6">
                <div className="flex justify-between items-center border-b border-slate-800 pb-4">
                  <div>
                    <h3 className="text-base font-bold text-white">7 Days in Japan (Kyoto & Tokyo)</h3>
                    <span className="text-[11px] text-slate-500 font-mono">ORIGIN: SFO DEPARTURE</span>
                  </div>
                  <span className="bg-emerald-950 text-emerald-400 font-bold border border-emerald-800/80 px-3 py-1 rounded-full text-[10px] uppercase font-mono">
                  Midrange Tier
                </span>
                </div>

                <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 space-y-2 text-xs">
                  <div className="flex justify-between font-mono text-slate-400">
                    <span>ESTIMATED FLIGHT COST:</span>
                    <span className="text-white font-bold">$750 - $1,100 / person</span>
                  </div>
                  <p className="text-slate-400 leading-relaxed">
                    💡 <strong>Insider Tip:</strong> Direct flights from SFO to Haneda are typically cheaper on Tuesdays and Wednesdays. Avoid weekend departures.
                  </p>
                </div>

                <div className="space-y-4 text-xs">
                  <div className="border-l-2 border-blue-500 pl-4 space-y-1">
                    <h4 className="font-bold text-slate-200">Day 1: Arrival & Historic Higashiyama District</h4>
                    <p className="text-slate-400 leading-relaxed">
                      Morning hotel check-in. Afternoon stroll through Higashiyama's historic streets. Catch twilight views at Yasaka Pagoda.
                    </p>
                  </div>

                  <div className="border-l-2 border-blue-500 pl-4 space-y-1">
                    <h4 className="font-bold text-slate-200">Day 2: Zen Temples & Bamboo Forest Walk</h4>
                    <p className="text-slate-400 leading-relaxed">
                      Early visit to Kinkaku-ji (Golden Pavilion), followed by Arashiyama Bamboo Forest and a traditional tea ceremony.
                    </p>
                  </div>
                </div>

                <p className="text-[11px] text-slate-400 pt-2 border-t border-slate-800 leading-relaxed">
                  Itineraries are generated by AI and can contain mistakes. Check opening times, visas and travel advice before you go.
                </p>
              </div>

            </div>
          </div>
        </section>

        {/* GLOBAL SEASONAL TRAVEL HUBS SHOWCASE */}
        <section className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 text-left" id="seasonal-hubs">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <span className="text-xs font-bold uppercase tracking-widest text-blue-600 font-mono">
                Annual Cultural Waves
              </span>
              <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
                Trending Global Travel Seasons
              </h2>
              <p className="text-sm text-slate-600">
                From Detty December across Lagos and Accra to Japan Sakura and Songkran—check peak windows, neighborhoods, and launch an itinerary built for the season.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div
                role="tablist"
                aria-label="Filter seasonal showcase by region"
                className="inline-flex flex-wrap items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl"
              >
                {(["All", ...SEASON_REGIONS] as const).map((region) => {
                  const active = selectedSeasonRegion === region;
                  return (
                    <button
                      key={region}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedSeasonRegion(region)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? "bg-slate-900 text-white"
                          : "text-slate-600 hover:text-slate-950 hover:bg-slate-100"
                      }`}
                    >
                      {region}
                    </button>
                  );
                })}
              </div>

              <Link
                href="/seasons"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0"
              >
                <span>All Seasonal Hubs</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleSeasonalHubs.map((hub) => (
              <article
                key={hub.slug}
                className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-xs hover:shadow-xl hover:border-slate-300 transition-all duration-300 flex flex-col justify-between group"
              >
                <div>
                  <Link href={`/seasons/${hub.slug}`} className="relative h-44 overflow-hidden rounded-t-3xl block bg-slate-100">
                    <img
                      src={hub.coverImageUrl}
                      alt={hub.coverImageAlt || hub.title}
                      width={800}
                      height={450}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </Link>

                  <div className="p-5 space-y-2.5">
                    <div className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5">
                      <span className="font-bold text-blue-600">{hub.seasonTag}</span>
                      <span aria-hidden="true">·</span>
                      <span>{hub.countries}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-emerald-700 font-semibold">
                        {getSeasonProximityLabel(hub.peakMonths)}
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-slate-900 leading-snug">
                      <Link href={`/seasons/${hub.slug}`} className="hover:text-blue-600 transition-colors">
                        {hub.featuredDestination} ({hub.peakWindowLabel})
                      </Link>
                    </h3>

                    <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                      {hub.tagline}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-2 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => launchSeasonalPlanner(hub)}
                    className="flex-1 py-2.5 bg-slate-900 hover:bg-blue-600 text-white font-semibold text-xs rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <span>Plan This Season</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <Link
                    href={`/seasons/${hub.slug}`}
                    className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition-colors inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap"
                  >
                    <Calendar className="w-3.5 h-3.5 text-blue-600" />
                    <span>Hub</span>
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* DESTINATION INSPIRATIONS */}
        <section className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 text-left" id="inspirations">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-widest text-blue-600 font-mono">Curated Escapes</span>
              <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">Handpicked Worldwide Destinations</h2>
              <p className="text-sm text-slate-600 max-w-2xl">
                Read full seasonal budget guides or pre-populate parameters straight into your AI vacation planner.
              </p>
            </div>
            <Link
              href="/destinations"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-700 shrink-0"
            >
              <span>Explore All Travel Guides</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {popularDestinations.map((dest) => (
                <article
                    key={dest.name}
                    className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-xs hover:shadow-xl hover:border-slate-300 transition-all duration-300 flex flex-col justify-between group"
                >
                  <div className="relative h-48 overflow-hidden rounded-t-3xl">
                    <img
                        src={dest.image}
                        alt={`${dest.name}, ${dest.country} — ${dest.highlights[0]} travel highlight`}
                        width={600}
                        height={400}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-3 right-3 bg-slate-900/80 backdrop-blur-md text-white text-[10px] font-bold font-mono px-2.5 py-1 rounded-full">
                      {dest.cost}
                    </div>
                  </div>

                  <div className="p-5 space-y-4 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="text-xs font-bold text-blue-600 uppercase font-mono">{dest.country} • {dest.season}</div>
                      <h3 className="text-lg font-bold text-slate-900 mt-1">
                        <Link href={`/destinations/${dest.slug}`} className="hover:text-blue-600 transition-colors">
                          {dest.name}
                        </Link>
                      </h3>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {dest.highlights.map((h, i) => (
                            <span key={i} className="text-[10px] bg-slate-100 text-slate-600 px-2.5 py-1 rounded-lg font-medium">
                        {h}
                      </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 flex items-center gap-2">
                      <button
                          onClick={() => openAuthWithPreselection(dest.name)}
                          className="flex-1 py-2.5 bg-slate-900 hover:bg-blue-600 text-white font-semibold text-xs rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <span>Instant Plan</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                      <Link
                          href={`/destinations/${dest.slug}`}
                          className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition-colors inline-flex items-center gap-1.5 shrink-0"
                          aria-label={`Read ${dest.name} travel guide`}
                      >
                        <BookOpen className="w-3.5 h-3.5 text-blue-600" />
                        <span>Guide</span>
                      </Link>
                    </div>
                  </div>
                </article>
            ))}
          </div>
        </section>

        {/* PASSPORT & VISA INTELLIGENCE SECTION */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 my-12" id="visa-explorer">
          <div className="bg-white border border-slate-200 rounded-3xl p-8 sm:p-10 text-left flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="space-y-3 max-w-2xl">
              <span className="text-xs font-bold uppercase tracking-widest text-blue-600 font-mono">
                Entry &amp; Border Intelligence
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Know Where Your Passport Takes You Before Booking
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Check visa-free countries, see how UK eVisa, US, or Schengen residency unlocks extra destinations, and catch city-level exceptions—like Sharm El Sheikh&apos;s Sinai resort stamp versus Cairo&apos;s embassy visa—before locking non-refundable flights.
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 pt-1">
                <span>Passport + Residency Matrix</span>
                <span aria-hidden="true">&middot;</span>
                <span>City &amp; Resort Zone Exceptions</span>
                <span aria-hidden="true">&middot;</span>
                <span>Step-by-Step Playbooks</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0">
              <Link
                href="/visa"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-slate-950 hover:bg-blue-600 text-white font-semibold text-xs rounded-xl transition-colors whitespace-nowrap"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Explore Passport &amp; Visa Hub</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/visa?destination=Sharm%20El%20Sheikh%2C%20Egypt&passport=Nigeria&residence=United%20Kingdom"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition-colors whitespace-nowrap"
              >
                <span>Compare Sharm El Sheikh vs. Cairo</span>
              </Link>
            </div>
          </div>
        </section>

        {/* FAQ SECTION WITH ROUNDED CONTAINER */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 my-12" id="faq">
          <div className="bg-white border border-slate-200 rounded-3xl p-8 sm:p-12 text-left shadow-xs">
            <div className="max-w-4xl mx-auto space-y-8">
              <div className="text-center space-y-2">
                <span className="text-xs font-bold uppercase tracking-widest text-blue-600 font-mono">Got Questions?</span>
                <h2 className="text-3xl font-extrabold text-slate-900">Frequently Asked Questions</h2>
              </div>

              <div className="space-y-4">
                {faqs.map((faq, idx) => (
                    <details
                        key={idx}
                        className="group border border-slate-200 rounded-2xl overflow-hidden transition-colors"
                    >
                      <summary
                          className="w-full p-5 text-left font-bold text-slate-900 flex justify-between items-center gap-4 bg-slate-50/50 hover:bg-slate-50 transition-colors cursor-pointer list-none [&::-webkit-details-marker]:hidden"
                      >
                        <span className="text-sm sm:text-base">{faq.question}</span>
                        <ChevronDown className="w-5 h-5 text-slate-500 transition-transform group-open:rotate-180 shrink-0" />
                      </summary>
                      <div className="p-5 text-xs sm:text-sm text-slate-600 leading-relaxed bg-white border-t border-slate-100">
                        {faq.answer}
                      </div>
                    </details>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* FOOTER WITH TRUST, LEGAL & SEO LINKS */}
        <SiteFooter />

        {/* AUTHENTICATION MODAL */}
        <AnimatePresence>
          {isAuthModalOpen && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl relative text-left border border-slate-200"
                >
                  <button
                      onClick={() => setIsAuthModalOpen(false)}
                      className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 p-1"
                  >
                    <X className="w-5 h-5" />
                  </button>

                  {verificationSent ? (
                      <div className="space-y-4 py-4 text-center">
                        <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto" />
                        <h3 className="text-lg font-bold text-slate-900">Verification Link Sent</h3>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          We've sent a verification link to <strong>{email}</strong>. Please check your inbox and verify your email address to log in.
                        </p>
                        <button
                            onClick={() => setIsAuthModalOpen(false)}
                            className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-xl shadow-sm transition-all"
                        >
                          Done
                        </button>
                      </div>
                  ) : (
                      <div className="space-y-5">
                        <div>
                          <h3 className="text-xl font-bold text-slate-900">
                            {authMode === "login" ? "Welcome Back" : "Create Your Account"}
                          </h3>
                          <p className="text-xs text-slate-500 mt-1">
                            {authMode === "login" ? "Enter your credentials to access saved trips" : "Start planning personalized AI itineraries today"}
                          </p>
                        </div>

                        {formError && (
                            <div className="p-3 bg-red-50 border border-red-200 text-red-600 text-xs rounded-xl leading-relaxed">
                              {formError}
                            </div>
                        )}

                        <form onSubmit={handleAuthSubmit} className="space-y-3.5">
                          {authMode === "signup" && (
                              <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                                <input
                                    type="text"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="Jane Doe"
                                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                              </div>
                          )}

                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="jane@example.com"
                                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                            <div className="relative">
                              <input
                                  type={showPassword ? "text" : "password"}
                                  value={password}
                                  onChange={(e) => setPassword(e.target.value)}
                                  placeholder="••••••••"
                                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 pr-10"
                              />
                              <button
                                  type="button"
                                  onClick={() => setShowPassword(!showPassword)}
                                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                              >
                                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                              </button>
                            </div>
                          </div>

                          <button
                              type="submit"
                              disabled={isLoading}
                              className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-md transition-all cursor-pointer disabled:opacity-50 mt-2"
                          >
                            {isLoading ? "Processing..." : authMode === "login" ? "Sign In" : "Create Account"}
                          </button>
                        </form>

                        <div className="relative my-4 text-center">
                          <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200" /></div>
                          <span className="relative bg-white px-2 text-[10px] text-slate-400 uppercase font-mono">Or</span>
                        </div>

                        <button
                            onClick={handleGoogleSignIn}
                            disabled={isLoading}
                            className="w-full py-2.5 border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold text-xs rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Globe className="w-4 h-4 text-blue-500" />
                          <span>Continue with Google</span>
                        </button>

                        {onContinueAsGuest && (
                          <button
                              type="button"
                              onClick={() => {
                                persistHeroPrompt();
                                setIsAuthModalOpen(false);
                                onContinueAsGuest();
                              }}
                              className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition-all cursor-pointer"
                          >
                            Continue as Guest (Local Storage)
                          </button>
                        )}

                        <div className="text-center text-xs text-slate-500 pt-2">
                          {authMode === "login" ? (
                              <p>
                                Don't have an account?{" "}
                                <button onClick={() => setAuthMode("signup")} className="text-blue-600 font-bold hover:underline">
                                  Sign Up
                                </button>
                              </p>
                          ) : (
                              <p>
                                Already have an account?{" "}
                                <button onClick={() => setAuthMode("login")} className="text-blue-600 font-bold hover:underline">
                                  Sign In
                                </button>
                              </p>
                          )}
                        </div>
                      </div>
                  )}
                </motion.div>
              </div>
          )}
        </AnimatePresence>

      </div>
  );
}
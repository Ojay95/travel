"use client";

import React, { useState } from "react";
import {
  Compass, Mail, User, Shield, CheckCircle,
  Star, ArrowRight, Eye, EyeOff, Globe,
  Sparkles, Check, ChevronRight, Play, Lock,
  Calendar, Users, DollarSign, Laptop, MapPin,
  Phone, HelpCircle, ShieldCheck, Database, FileText, Menu, X,
  ChevronDown, Map
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { auth } from "../lib/firebase";
import AventurLogo from "./AventurLogo";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  updateProfile,
  sendEmailVerification,
  signOut
} from "firebase/auth";

interface AventurLandingAuthProps {
  onAuthSuccess: (user: { name: string; email: string }) => void;
}

export default function AventurLandingAuth({ onAuthSuccess }: AventurLandingAuthProps) {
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

  // Custom hero prompt state
  const [heroPrompt, setHeroPrompt] = useState("");

  // FAQ Accordion index
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(null);

  React.useEffect(() => {
    if (!isAuthModalOpen) {
      setVerificationSent(false);
    }
  }, [isAuthModalOpen]);

  const popularDestinations = [
    {
      name: "Kyoto Sanctuaries",
      country: "Japan",
      season: "Oct - May",
      cost: "$$$",
      image: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=600&h=400&q=80",
      highlights: ["Fushimi Inari Torii", "Arashiyama Bamboo Forest", "Zen Gardens"]
    },
    {
      name: "Serengeti Savannah",
      country: "Tanzania",
      season: "Jun - Oct",
      cost: "$$$$",
      image: "https://images.unsplash.com/photo-1516426122078-c23e76319801?auto=format&fit=crop&w=600&h=400&q=80",
      highlights: ["Nile River Crossings", "Big Five Safaris", "Glamping Tents"]
    },
    {
      name: "Machu Picchu Citadel",
      country: "Peru",
      season: "May - Sep",
      cost: "$$",
      image: "https://images.unsplash.com/photo-1526392060635-9d6019884377?auto=format&fit=crop&w=600&h=400&q=80",
      highlights: ["Inca Trail Paths", "Sacred Valley Hikes", "Sun Gate Vibe"]
    },
    {
      name: "Santorini Horizon",
      country: "Greece",
      season: "Jun - Sep",
      cost: "$$$$",
      image: "https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=600&h=400&q=80",
      highlights: ["Oia Caldera Sunset", "Volcano Catamaran", "Blue Dome Villas"]
    },
    {
      name: "Petra Rock Gorges",
      country: "Jordan",
      season: "Mar - May",
      cost: "$$$",
      image: "https://images.unsplash.com/photo-1541432901042-2d8bd64b4a9b?auto=format&fit=crop&w=600&h=400&q=80",
      highlights: ["Al-Khazneh Treasury", "Siq Canyon Walk", "Monastery Trails"]
    },
    {
      name: "Queenstown Alpines",
      country: "New Zealand",
      season: "Nov - Apr",
      cost: "$$$",
      image: "https://images.unsplash.com/photo-1508739773434-c26b3d09e071?auto=format&fit=crop&w=600&h=400&q=80",
      highlights: ["Milford Sound Fiord", "Glacial Lake Cruise", "Adrenaline Jumps"]
    }
  ];

  const faqs = [
    {
      question: "How does the AI create my travel itinerary?",
      answer: "Aventtur combines advanced LLMs with real-time flight and hotel data. It analyzes your travel dates, departure city, budget, and personal preferences to map out optimized daily schedules."
    },
    {
      question: "Can I customize or modify my trip after it is generated?",
      answer: "Yes! Every generated itinerary is fully editable. You can swap out individual activities, adjust stay lengths, or request a complete day-by-day remix with a single click."
    },
    {
      question: "Are hotel and flight prices accurate?",
      answer: "We pull directly from verified partners like Booking.com and global flight search networks to provide realistic price estimates for your origin city and selected dates."
    },
    {
      question: "Can I view my saved itineraries offline?",
      answer: "Yes. All saved trips are cached securely in your browser's storage, allowing you to access hotel details, activity addresses, and travel routes without an active internet connection."
    }
  ];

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
      const result = await signInWithPopup(auth, provider);
      const userObj = result.user;
      const payload = {
        name: userObj.displayName || userObj.email?.split("@")[0] || "Traveler",
        email: userObj.email || "unknown@domain.com"
      };
      localStorage.setItem("aventur_user_session", JSON.stringify(payload));
      setIsAuthModalOpen(false);
      onAuthSuccess(payload);
    } catch (err: any) {
      if (err.code !== "auth/popup-closed-by-user" && err.code !== "auth/cancelled-popup-request") {
        setFormError(err.message || "Failed to authenticate via Google.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const openAuthWithPreselection = (destName: string) => {
    localStorage.setItem("aventur_deep_inspiration", destName);
    setAuthMode("signup");
    setIsAuthModalOpen(true);
  };

  return (
      <div className="w-full font-sans text-slate-800 bg-slate-50 selection:bg-blue-500 selection:text-white pb-12">

        {/* FLOATING STICKY HEADER WITH CORNER RADIUS */}
        <div className="sticky top-4 z-50 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <header className="w-full bg-white/80 backdrop-blur-md border border-slate-200/80 rounded-2xl shadow-sm transition-all">
            <div className="px-4 sm:px-6 h-16 flex items-center justify-between">
              {/* Header Logo Replacement */}
              <a href="#" className="flex items-center gap-2">
                <img
                    src="/aventtur_logo_no_bg.png"
                    alt="Aventtur Logo"
                    className="h-8 w-auto object-contain"
                />
              </a>
              {/* Desktop Nav */}
              <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
                <a href="#how-it-works" className="hover:text-blue-600 transition-colors">How It Works</a>
                <a href="#features" className="hover:text-blue-600 transition-colors">Features</a>
                <a href="#sample-itinerary" className="hover:text-blue-600 transition-colors">Sample Trip</a>
                <a href="#inspirations" className="hover:text-blue-600 transition-colors">Destinations</a>
                <a href="#faq" className="hover:text-blue-600 transition-colors">FAQ</a>
              </nav>

              <div className="flex items-center gap-3">
                <button
                    onClick={() => { setAuthMode("login"); setIsAuthModalOpen(true); }}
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
                    <a href="#features" onClick={() => setIsMobileMenuOpen(false)} className="block py-2 hover:text-blue-600">Features</a>
                    <a href="#sample-itinerary" onClick={() => setIsMobileMenuOpen(false)} className="block py-2 hover:text-blue-600">Sample Trip</a>
                    <a href="#inspirations" onClick={() => setIsMobileMenuOpen(false)} className="block py-2 hover:text-blue-600">Destinations</a>
                    <a href="#faq" onClick={() => setIsMobileMenuOpen(false)} className="block py-2 hover:text-blue-600">FAQ</a>
                    <button
                        onClick={() => { setIsMobileMenuOpen(false); setAuthMode("login"); setIsAuthModalOpen(true); }}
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
                  Personalized itineraries, real-time cost estimates, and custom travel routes tailored to your budget and travel style.
                </p>

                {/* Interactive Quick Generator Form */}
                <div className="p-2 bg-white rounded-2xl shadow-xl shadow-slate-200/60 border border-slate-200/80 flex flex-col sm:flex-row gap-2 max-w-xl mx-auto lg:mx-0">
                  <input
                      type="text"
                      value={heroPrompt}
                      onChange={(e) => setHeroPrompt(e.target.value)}
                      placeholder="Where to? (e.g. 5 days in Kyoto under $1,500)"
                      className="flex-1 px-4 py-3 text-sm text-slate-800 focus:outline-none placeholder:text-slate-400 bg-transparent"
                  />
                  <button
                      onClick={() => { setAuthMode("signup"); setIsAuthModalOpen(true); }}
                      className="px-6 py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm rounded-xl transition-all shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 shrink-0 cursor-pointer"
                  >
                    <span>Generate Trip</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="pt-4 flex flex-wrap items-center justify-center lg:justify-start gap-6 text-xs text-slate-500 font-medium">
                <span className="flex items-center gap-1.5">
                  <CheckCircle className="w-4 h-4 text-emerald-500" />
                  50,000+ Journeys Created
                </span>
                  <span className="flex items-center gap-1.5">
                  <CheckCircle className="w-4 h-4 text-emerald-500" />
                  Trusted in 40+ Countries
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
                      <span className="px-2.5 py-1 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-mono font-bold rounded-full">
                      98% Match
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

                    <div className="flex gap-2 text-[11px] font-medium text-slate-400">
                      <span className="px-2.5 py-1 rounded-xl bg-slate-800 border border-slate-700">✓ Booking.com Rates Verified</span>
                      <span className="px-2.5 py-1 rounded-xl bg-slate-800 border border-slate-700">✓ Flight Route Optimized</span>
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
                  Our models analyze flight rates and hotel tiers to produce a customized daily schedule, budget breakdown, and curated local suggestions.
                </p>
              </div>

              <div className="bg-slate-50 border border-slate-200/80 p-6 rounded-2xl space-y-4 hover:border-blue-200 transition-colors">
                <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-sm">
                  3
                </div>
                <h3 className="text-lg font-bold text-slate-900">Book & Enjoy the Journey</h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Review verified Booking.com accommodations and live flight searches. Save your itinerary offline and travel with peace of mind.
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
              Aventtur combines smart AI customization with actual bookings in a single, unified workflow.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 text-left">
            <div className="bg-white border border-slate-200 p-6 rounded-2xl space-y-3 hover:shadow-md transition-shadow">
              <Sparkles className="w-6 h-6 text-blue-600" />
              <h3 className="text-base font-bold text-slate-900">Adaptive Itinerary Generation</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Day-by-day schedules mapped dynamically. Request a remix for any specific day to switch activities or modify timing instantly.
              </p>
            </div>

            <div className="bg-white border border-slate-200 p-6 rounded-2xl space-y-3 hover:shadow-md transition-shadow">
              <DollarSign className="w-6 h-6 text-blue-600" />
              <h3 className="text-base font-bold text-slate-900">Smart Budget Estimation</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Real-time budget ranges for flights and hotel tiers (budget, mid, luxury) from your origin city to avoid unexpected checkout pricing.
              </p>
            </div>

            <div className="bg-white border border-slate-200 p-6 rounded-2xl space-y-3 hover:shadow-md transition-shadow">
              <Laptop className="w-6 h-6 text-blue-600" />
              <h3 className="text-base font-bold text-slate-900">Offline Itinerary Access</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                All saved plans are stored in your browser's local cache. Pull up hotel names, tickets, and routes with zero network coverage.
              </p>
            </div>

            <div className="bg-white border border-slate-200 p-6 rounded-2xl space-y-3 hover:shadow-md transition-shadow">
              <MapPin className="w-6 h-6 text-blue-600" />
              <h3 className="text-base font-bold text-slate-900">Accommodation Suggestions</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Curated hotel selections with verified attributes linked directly to Booking.com portals for transparent checkout.
              </p>
            </div>

            <div className="bg-white border border-slate-200 p-6 rounded-2xl space-y-3 hover:shadow-md transition-shadow">
              <Compass className="w-6 h-6 text-blue-600" />
              <h3 className="text-base font-bold text-slate-900">Vetted Local Guides</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Connect directly with licensed native guides in major travel hubs to coordinate customized private tours and skip long lines.
              </p>
            </div>

            <div className="bg-white border border-slate-200 p-6 rounded-2xl space-y-3 hover:shadow-md transition-shadow">
              <ShieldCheck className="w-6 h-6 text-blue-600" />
              <h3 className="text-base font-bold text-slate-900">Absolute Privacy First</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                No invasive tracking. Data encryption ensures you retain full ownership and control over your personal profile inputs and itineraries.
              </p>
            </div>
          </div>
        </section>

        {/* SAMPLE ITINERARY SECTION WITH ROUNDED CARD WRAPPER */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 my-12" id="sample-itinerary">
          <div className="bg-slate-900 text-white p-8 sm:p-12 rounded-3xl shadow-2xl text-left border border-slate-800">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">

              <div className="lg:col-span-4 space-y-6">
                <span className="text-xs font-bold uppercase tracking-widest text-blue-400 font-mono">Product Output</span>
                <h2 className="text-3xl font-extrabold text-white">Aventtur Itinerary Output</h2>
                <p className="text-sm text-slate-300 leading-relaxed">
                  A curated sample of a midrange trip to Japan combining daily activities, flight advice, and verified stays.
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
              </div>

            </div>
          </div>
        </section>

        {/* DESTINATION INSPIRATIONS */}
        <section className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 text-left" id="inspirations">
          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-widest text-blue-600 font-mono">Curated Escapes</span>
            <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">Handpicked Worldwide Destinations</h2>
            <p className="text-sm text-slate-600 max-w-2xl">
              Select an itinerary concept to pre-populate parameters into your AI vacation planner.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {popularDestinations.map((dest) => (
                <div
                    key={dest.name}
                    className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-xs hover:shadow-xl hover:border-slate-300 transition-all duration-300 flex flex-col justify-between group"
                >
                  <div className="relative h-48 overflow-hidden rounded-t-3xl">
                    <img
                        referrerPolicy="no-referrer"
                        src={dest.image}
                        alt={dest.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-3 right-3 bg-slate-900/80 backdrop-blur-md text-white text-[10px] font-bold font-mono px-2.5 py-1 rounded-full">
                      {dest.cost}
                    </div>
                  </div>

                  <div className="p-5 space-y-4 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="text-xs font-bold text-blue-600 uppercase font-mono">{dest.country} • {dest.season}</div>
                      <h3 className="text-lg font-bold text-slate-900 mt-1">{dest.name}</h3>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {dest.highlights.map((h, i) => (
                            <span key={i} className="text-[10px] bg-slate-100 text-slate-600 px-2.5 py-1 rounded-lg font-medium">
                        {h}
                      </span>
                        ))}
                      </div>
                    </div>

                    <button
                        onClick={() => openAuthWithPreselection(dest.name)}
                        className="w-full mt-4 py-2.5 bg-slate-900 hover:bg-blue-600 text-white font-semibold text-xs rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <span>Instant Plan</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
            ))}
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
                    <div
                        key={idx}
                        className="border border-slate-200 rounded-2xl overflow-hidden transition-colors"
                    >
                      <button
                          onClick={() => setOpenFaqIdx(openFaqIdx === idx ? null : idx)}
                          className="w-full p-5 text-left font-bold text-slate-900 flex justify-between items-center bg-slate-50/50 hover:bg-slate-50 transition-colors cursor-pointer"
                      >
                        <span className="text-sm sm:text-base">{faq.question}</span>
                        <ChevronDown className={`w-5 h-5 text-slate-500 transition-transform ${openFaqIdx === idx ? "rotate-180" : ""}`} />
                      </button>
                      {openFaqIdx === idx && (
                          <div className="p-5 text-xs sm:text-sm text-slate-600 leading-relaxed bg-white border-t border-slate-100">
                            {faq.answer}
                          </div>
                      )}
                    </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* FOOTER WITH ROUNDED CONTAINER */}
        <footer className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12">
          <div className="bg-slate-950 text-slate-400 py-10 px-8 rounded-3xl border border-slate-800 text-xs flex flex-col sm:flex-row justify-between items-center gap-6">
            <AventurLogo size="sm" light showTagline={false} />
            <p>© {new Date().getFullYear()} Aventtur. All rights reserved.</p>
          </div>
        </footer>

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
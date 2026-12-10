"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Destination, ItineraryDay, RecommendedHotel, UserInputs, VacationPlan } from './types';
import VacationForm from './components/VacationForm';
import DestinationSelector from './components/DestinationSelector';
import ItineraryWorkspace, { AutoEmailNotice } from './components/ItineraryWorkspace';
import SavedPlansList from './components/SavedPlansList';
import AventurLandingAuth from './components/AventurLandingAuth';
import AventurLogo from './components/AventurLogo';
import { ErrorBoundary } from './components/ErrorBoundary';
import { auth } from './lib/firebase';
import { getUserPlans, getPlanById, saveUserPlan, deleteUserPlan, logTrafficEvent } from './lib/firestoreService';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './lib/db';
import { syncPlans } from './lib/syncService';
import { trackEvent, getAnalyticsConsent } from './lib/analytics';
import { 
  Luggage, Sparkles, FolderUp, 
  PlaneTakeoff, Globe, LogOut,
  User, AlertTriangle, ShieldAlert, Menu, X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [user, setUser] = useState<{ name: string; email: string } | null>(null);
  const [activePhase, setActivePhase] = useState<'journal' | 'form' | 'choices' | 'workspace'>('journal');
  const [cameFromChoices, setCameFromChoices] = useState(false);
  const [isWorkspaceMobileMenuOpen, setIsWorkspaceMobileMenuOpen] = useState(false);

  // Load plans reactively from Dexie IndexedDB local-first database
  const savedPlans = useLiveQuery(
    async () => {
      if (!user) return [];
      const localPlans = await db.plans
        .where('userEmail')
        .equalsIgnoreCase(user.email)
        .toArray();
      
      // Filter out plans pending deletion and sort by creation date
      return localPlans
        .filter((p) => p.syncStatus !== 'pending-delete')
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    },
    [user]
  ) || [];

  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setIsOffline(!navigator.onLine);
      const handleOnline = () => setIsOffline(false);
      const handleOffline = () => setIsOffline(true);
      window.addEventListener('online', handleOnline);
      window.addEventListener('offline', handleOffline);
      return () => {
        window.removeEventListener('online', handleOnline);
        window.removeEventListener('offline', handleOffline);
      };
    }
  }, []);

  // Track visitor traffic only after explicit analytics consent
  useEffect(() => {
    const runTrafficLog = () => {
      if (getAnalyticsConsent() !== 'granted') return;
      let sessId = 'sessguest';
      const currentUser = auth.currentUser;
      if (currentUser) {
        sessId = currentUser.uid.substring(0, 10);
      } else if (typeof window !== 'undefined') {
        let savedSess = sessionStorage.getItem('aventur_session_id');
        if (!savedSess) {
          savedSess = 'sess' + Math.random().toString(36).substring(2, 8);
          sessionStorage.setItem('aventur_session_id', savedSess);
        }
        sessId = savedSess;
      }
      logTrafficEvent(sessId).catch((err) => console.warn('[Traffic Monitor] Skipped:', err));
    };

    runTrafficLog();

    const handleConsentChange = (e: Event) => {
      const detail = (e as CustomEvent<'granted' | 'denied'>).detail;
      if (detail === 'granted') {
        runTrafficLog();
      }
    };

    window.addEventListener('aventtur:consent-updated', handleConsentChange);
    return () => {
      window.removeEventListener('aventtur:consent-updated', handleConsentChange);
    };
  }, [user]);
  
  // Dynamic search inputs
  const [userInputs, setUserInputs] = useState<UserInputs | null>(null);
  
  // Results structures
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [selectedDestination, setSelectedDestination] = useState<Destination | null>(null);
  const [selectedHotel, setSelectedHotel] = useState<RecommendedHotel | null>(null);
  const [itinerary, setItinerary] = useState<ItineraryDay[]>([]);
  const [activePlanId, setActivePlanId] = useState<string | null>(null);

  // Loaders and errors
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStage, setLoadingStage] = useState<string>('');
  const [isGeneratingItinerary, setIsGeneratingItinerary] = useState(false);
  const [isRemixing, setIsRemixing] = useState(false);
  const [swappingSlotKey, setSwappingSlotKey] = useState<string | null>(null);
  const [errorHeader, setErrorHeader] = useState<string | null>(null);
  const [remixError, setRemixError] = useState<string | undefined>(undefined);

  // File drag states
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  // Full stack shared states
  const [sharedPlan, setSharedPlan] = useState<VacationPlan | null>(null);
  const [isLoadingShared, setIsLoadingShared] = useState(false);
  const [shareInfoMessage, setShareInfoMessage] = useState<string | null>(null);
  const [autoEmailNotice, setAutoEmailNotice] = useState<AutoEmailNotice | null>(null);

  const isWorkspaceActive = Boolean(user || sharedPlan);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    let robotsMeta = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
    if (!robotsMeta) {
      robotsMeta = document.createElement('meta');
      robotsMeta.name = 'robots';
      document.head.appendChild(robotsMeta);
    }
    robotsMeta.content = isWorkspaceActive ? 'noindex, nofollow' : 'index, follow';
  }, [isWorkspaceActive]);

  // Sync users plans list from firestore database
  const fetchUserPlans = async (email: string) => {
    try {
      const currentUser = auth.currentUser;
      if (currentUser) {
        console.log("[App] Fetching remote plans from Firestore...");
        const remotePlans = await getUserPlans(currentUser.uid);
        
        // Merge remote plans into local IndexedDB
        for (const plan of remotePlans) {
          const existingLocal = await db.plans.get(plan.id);
          // If local plan does not exist or remote is newer and local is already synced, update local
          if (!existingLocal || (existingLocal.syncStatus === 'synced')) {
            await db.plans.put({
              ...plan,
              userId: currentUser.uid,
              userEmail: email.toLowerCase(),
              syncStatus: 'synced',
              localUpdatedAt: Date.now()
            });
          }
        }
        // Run background sync for any queued changes
        syncPlans().catch(console.error);
      }
    } catch (err) {
      console.error("Failed to sync plans from Firestore database:", err);
    }
  };

  // Fetch specific shared plan from public link on Mount
  const loadSharedItinerary = async (shareId: string) => {
    setIsLoadingShared(true);
    setShareInfoMessage(null);
    try {
      const data = await getPlanById(shareId);
      if (!data) {
        throw new Error("Shared travel plan not found.");
      }
      setSharedPlan(data);
      
      // Load directly into the interactive Workspace!
      setSelectedDestination(data.destination);
      setSelectedHotel(data.selectedHotel);
      setUserInputs(data.userInputs);
      setItinerary(data.itinerary);
      setActivePlanId(data.id);
      setActivePhase('workspace');
      
      setShareInfoMessage(`Viewing shared travel itinerary: "${data.title}". Click "Clone & Customize" to save a copy to your personal journal.`);
    } catch (err: any) {
      console.error(err);
      setErrorHeader(err.message || "Failed to load public shared destination link.");
    } finally {
      setIsLoadingShared(false);
    }
  };

  // Clone a shared plan into personal Vacation Journal list
  const handleClonePlan = async () => {
    if (!sharedPlan) return;
    
    const cleanId = `plan-cloned-${Date.now()}`;
    const clonedObj: VacationPlan = {
      ...sharedPlan,
      id: cleanId,
      title: `Cloned: ${sharedPlan.title}`,
      createdAt: new Date().toISOString()
    };

    const currentUser = auth.currentUser;
    const isOnline = typeof window !== 'undefined' && navigator.onLine;

    // Save locally to Dexie IndexedDB
    await db.plans.put({
      ...clonedObj,
      userId: currentUser?.uid || 'guest',
      userEmail: currentUser?.email?.toLowerCase() || 'guest',
      syncStatus: isOnline && currentUser ? 'synced' : 'pending-save',
      localUpdatedAt: Date.now()
    });

    setActivePlanId(cleanId);

    if (isOnline && currentUser) {
      try {
        await saveUserPlan(currentUser.uid, currentUser.email || '', clonedObj);
      } catch (e) {
        console.error("Failed to sync cloned plan to Firestore:", e);
        await db.plans.update(cleanId, { syncStatus: 'pending-save' });
      }
    }

    setSharedPlan(null); // Now editing user's active clone
    setShareInfoMessage("Successfully cloned this itinerary to your personal Vacation Journal.");
  };

  // Sync state on Mount & parse shared itinerary query params
  useEffect(() => {
    try {
      const persistedUser = localStorage.getItem('aventur_user_session');
      if (persistedUser) {
        const parsedUser = JSON.parse(persistedUser);
        setUser(parsedUser);
        // Sync user list directly from database
        fetchUserPlans(parsedUser.email);
      }

      // Detect and process public shared links, seasonal hubs, destination guides, or search queries
      const params = new URLSearchParams(window.location.search);
      const shareId = params.get('share');
      const destinationParam = params.get('destination');
      const seasonParam = params.get('season');
      const daysParam = params.get('days');
      const queryParam = params.get('q');
      const passportParam = params.get('passport');
      const residenceParam = params.get('residence');
      const heldVisasParam = params.get('heldVisas');
      const originParam = params.get('origin');

      if (passportParam || residenceParam || heldVisasParam) {
        const parsedHeld = heldVisasParam
          ? heldVisasParam.split(',').map((s) => s.trim()).filter(Boolean)
          : [];
        localStorage.setItem(
          'aventur_passport_prefs',
          JSON.stringify({
            passportCountry: passportParam || '',
            residenceCountry: residenceParam || 'Same as passport',
            heldVisas: parsedHeld,
            visaPreference: 'any',
          })
        );
      }
      if (originParam) {
        localStorage.setItem('aventur_origin_hint', originParam);
      }

      if (shareId) {
        loadSharedItinerary(shareId);
      } else if (destinationParam || seasonParam || queryParam || passportParam) {
        if (destinationParam) {
          localStorage.setItem('aventur_deep_inspiration', destinationParam);
        } else if (queryParam) {
          localStorage.setItem('aventur_hero_prompt', queryParam);
        }
        if (seasonParam) {
          localStorage.setItem('aventur_season_context', seasonParam);
        }
        if (daysParam) {
          const parsedDays = parseInt(daysParam, 10);
          if (!Number.isNaN(parsedDays) && parsedDays >= 1 && parsedDays <= 14) {
            localStorage.setItem('aventur_days_hint', String(parsedDays));
          }
        }
        if (!persistedUser) {
          const guestProfile = { name: 'Guest Traveler', email: 'guest' };
          localStorage.setItem('aventur_user_session', JSON.stringify(guestProfile));
          setUser(guestProfile);
        }
        setActivePhase('form');
      }
    } catch (e) {
      console.error("Local storage read error on mounting:", e);
    }
  }, []);

  // Sync state dynamically with real Firebase Auth credentials
  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((firebaseUser) => {
      if (firebaseUser) {
        // Gate unverified email/password accounts from auto-login on state change
        const isPasswordProvider = firebaseUser.providerData.some(
          (provider) => provider.providerId === 'password'
        );
        if (!firebaseUser.emailVerified && isPasswordProvider) {
          auth.signOut().catch(console.error);
          setUser(null);
          localStorage.removeItem('aventur_user_session');
          return;
        }

        const parsed = {
          name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || "Traveler",
          email: firebaseUser.email || ""
        };
        setUser(parsed);
        localStorage.setItem('aventur_user_session', JSON.stringify(parsed));
        fetchUserPlans(parsed.email);
      }
    });
    return () => unsubscribe();
  }, []);

  //savePlansToLocal removed since we use Dexie hooks

  const triggerAutoEmailItinerary = async (params: {
    destination: Destination;
    selectedHotel: RecommendedHotel;
    itinerary: ItineraryDay[];
    inputs: UserInputs;
  }) => {
    const accountEmail = user?.email && user.email !== 'guest' ? user.email.trim() : '';
    const rawTarget = accountEmail || params.inputs.recipientEmail?.trim() || '';
    if (!rawTarget || params.inputs.sendToEmail === false || params.itinerary.length === 0) {
      return;
    }

    setAutoEmailNotice({ status: 'sending', email: rawTarget });
    try {
      const res = await fetch('/api/send-itinerary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toEmail: rawTarget,
          recipientName: user?.name && user.name !== 'Guest Traveler' ? user.name : undefined,
          title: `${params.inputs.duration}-Day Escape in ${params.destination.name}`,
          destination: params.destination,
          selectedHotel: params.selectedHotel,
          itinerary: params.itinerary,
          userInputs: params.inputs,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAutoEmailNotice({
          status: data?.configured === false ? 'unconfigured' : 'error',
          email: rawTarget,
          message: data?.error || `Could not auto-send itinerary to ${rawTarget}.`,
        });
        return;
      }

      trackEvent('itinerary_emailed', {
        destination: params.destination.name,
        duration: params.inputs.duration,
        manual: false,
      });

      setAutoEmailNotice({
        status: 'sent',
        email: rawTarget,
        usedSandboxSender: Boolean(data?.usedSandboxSender),
      });
    } catch {
      setAutoEmailNotice({
        status: 'error',
        email: rawTarget,
        message: `Could not auto-send email to ${rawTarget}. You can retry with the "Email Itinerary" button.`,
      });
    }
  };

  // Submission of prompt to search choices (or single-call fast-track direct to itinerary for Specific City mode)
  const handleFormSubmit = async (inputs: UserInputs) => {
    setIsLoading(true);
    setLoadingStage(
      inputs.specificDestination
        ? `Building your ${inputs.duration}-day itinerary & stays for ${inputs.specificDestination}...`
        : 'Searching matching destinations & flight estimates...'
    );
    setErrorHeader(null);
    setUserInputs(inputs);

    try {
      if (inputs.specificDestination) {
        const fastRes = await fetch("/api/fast-track-trip", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(inputs),
        });
        const fastData = await fastRes.json();
        if (!fastRes.ok) {
          throw new Error(fastData.error || "Failed to assemble the itinerary.");
        }

        const matchedDest: Destination = fastData.destination;
        const preferredTier =
          inputs.budgetCategory === 'Budget'
            ? 'budget'
            : inputs.budgetCategory === 'Luxury'
            ? 'luxury'
            : 'mid';
        const matchedHotel: RecommendedHotel =
          matchedDest.recommendedHotels?.find((h) => h.tier === preferredTier) ||
          matchedDest.recommendedHotels?.[1] ||
          matchedDest.recommendedHotels?.[0];

        setDestinations([matchedDest]);
        setSelectedDestination(matchedDest);
        setSelectedHotel(matchedHotel);
        setItinerary(fastData.itinerary || []);
        trackEvent('itinerary_generated', {
          destination: matchedDest.name,
          country: matchedDest.country,
          duration: inputs.duration,
          fast_track: true,
        });
        setActivePlanId(null);
        setCameFromChoices(true);
        setAutoEmailNotice(null);
        setActivePhase('workspace');
        void triggerAutoEmailItinerary({
          destination: matchedDest,
          selectedHotel: matchedHotel,
          itinerary: fastData.itinerary || [],
          inputs,
        });
      } else {
        const res = await fetch("/api/find-destinations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(inputs)
        });
        
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Failed to search destinations from server.");
        }
        
        setDestinations(data);
        setActivePhase('choices');
      }
    } catch (err: any) {
      console.error(err);
      setErrorHeader(err.message || "Something went wrong. Please confirm your API key is correctly configured.");
    } finally {
      setIsLoading(false);
      setLoadingStage('');
    }
  };

  // Launch of Itinerary generation
  const handleDestinationSelect = async (destination: Destination, hotel: RecommendedHotel) => {
    if (!userInputs) return;
    setIsGeneratingItinerary(true);
    setErrorHeader(null);
    setSelectedDestination(destination);
    setSelectedHotel(hotel);

    try {
      const res = await fetch("/api/generate-itinerary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          destination,
          userInputs,
          selectedHotel: hotel
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to assemble the itinerary.");
      }

      setItinerary(data);
      trackEvent('itinerary_generated', {
        destination: destination.name,
        country: destination.country,
        duration: userInputs.duration,
      });
      setActivePlanId(null); // Fresh planning iteration
      setCameFromChoices(true);
      setAutoEmailNotice(null);
      setActivePhase('workspace');
      void triggerAutoEmailItinerary({
        destination,
        selectedHotel: hotel,
        itinerary: Array.isArray(data) ? data : [],
        inputs: userInputs,
      });
    } catch (err: any) {
      console.error(err);
      setErrorHeader(err.message || "Failed to craft your day-by-day plan. Please retry.");
    } finally {
      setIsGeneratingItinerary(false);
    }
  };

  // AI Remix of a single day
  const handleRemixDay = async (dayNumber: number, remixInstructions: string) => {
    if (!selectedDestination || !itinerary || !userInputs) return;
    setIsRemixing(true);
    setRemixError(undefined);

    try {
      const activeIdx = dayNumber - 1;
      const currentDayData = itinerary[activeIdx];
      
      const res = await fetch("/api/remix-day", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          destinationName: selectedDestination.name,
          dayNumber,
          currentDayData,
          remixPrompt: remixInstructions,
          userInputs
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to revise Day " + dayNumber);
      }

      const updatedItinerary = itinerary.map((d) => 
        d.dayNumber === dayNumber ? data : d
      );
      setItinerary(updatedItinerary);
    } catch (err: any) {
      console.error(err);
      setRemixError(err.message || "Could not remix this day. Try a simpler prompt.");
    } finally {
      setIsRemixing(false);
    }
  };

  // Single activity slot 1-click swap
  const handleSwapActivity = async (
    dayNumber: number,
    slotTime: 'Morning' | 'Afternoon' | 'Evening',
    currentTitle: string
  ) => {
    if (!selectedDestination || !itinerary || !userInputs) return;
    const key = `${dayNumber}-${slotTime}`;
    setSwappingSlotKey(key);
    setRemixError(undefined);

    try {
      const currentDayData = itinerary.find((d) => d.dayNumber === dayNumber) || itinerary[dayNumber - 1];
      const res = await fetch("/api/remix-day", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          destinationName: selectedDestination.name,
          dayNumber,
          currentDayData,
          slotTime,
          remixPrompt: `Replace "${currentTitle}" in the ${slotTime} slot with a different, appealing local experience nearby.`,
          userInputs,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Failed to swap ${slotTime} activity`);
      }

      const updatedItinerary = itinerary.map((d) => (d.dayNumber === dayNumber ? data : d));
      setItinerary(updatedItinerary);
    } catch (err: any) {
      console.error(err);
      setRemixError(err.message || `Could not swap the ${slotTime} activity right now.`);
    } finally {
      setSwappingSlotKey(null);
    }
  };

  // Save active vacation plan to Local Journals with IndexedDB local-first storage & sync
  const handleSavePlan = async (title: string, updatedDays: ItineraryDay[]): Promise<string> => {
    if (!selectedDestination || !selectedHotel || !userInputs) return activePlanId || '';

    const planId = activePlanId || `plan-${Date.now()}`;
    const refreshedPlan: VacationPlan = {
      id: planId,
      title,
      destination: selectedDestination,
      selectedHotel,
      daysCount: userInputs.duration,
      itinerary: updatedDays,
      userInputs,
      createdAt: new Date().toISOString()
    };

    const currentUser = auth.currentUser;
    const isOnline = typeof window !== 'undefined' && navigator.onLine;

    // Save locally to Dexie IndexedDB
    await db.plans.put({
      ...refreshedPlan,
      userId: currentUser?.uid || 'guest',
      userEmail: currentUser?.email?.toLowerCase() || 'guest',
      syncStatus: isOnline && currentUser ? 'synced' : 'pending-save',
      localUpdatedAt: Date.now()
    });

    setActivePlanId(planId);
    trackEvent('itinerary_saved', {
      destination: selectedDestination.name,
      duration: userInputs.duration,
      is_guest: !currentUser,
    });

    // Sync saved plans to backend database if user is logged in and online
    if (isOnline && currentUser) {
      try {
        await saveUserPlan(currentUser.uid, currentUser.email || '', refreshedPlan);
      } catch (e) {
        console.error("Failed to sync plan to Firestore on write:", e);
        // Set syncStatus back to pending-save so background sync retries later
        await db.plans.update(planId, { syncStatus: 'pending-save' });
      }
    }

    return planId;
  };

  // Load old vacation from list
  const handleLoadPlan = (plan: VacationPlan) => {
    // Clear shared state since we load a personal saved copy
    setSharedPlan(null);
    setShareInfoMessage(null);
    setSelectedDestination(plan.destination);
    setSelectedHotel(plan.selectedHotel);
    setUserInputs(plan.userInputs);
    setItinerary(plan.itinerary);
    setActivePlanId(plan.id);
    setCameFromChoices(false);
    setActivePhase('workspace');
  };

  // Delete plan card and sync with backend
  const handleDeletePlan = async (id: string) => {
    const currentUser = auth.currentUser;
    const isOnline = typeof window !== 'undefined' && navigator.onLine;

    if (activePlanId === id) {
      setActivePlanId(null);
    }

    if (isOnline && currentUser) {
      try {
        await deleteUserPlan(id);
        await db.plans.delete(id);
      } catch (e) {
        console.error("Failed to delete plan on Firestore, marking pending-delete:", e);
        await db.plans.update(id, { syncStatus: 'pending-delete' });
      }
    } else {
      // Offline or guest - mark for deletion sync
      const plan = await db.plans.get(id);
      if (plan) {
        if (plan.syncStatus === 'pending-save') {
          // Never synced to Firestore, delete locally immediately
          await db.plans.delete(id);
        } else {
          // Mark pending-delete to propagate to Firestore later
          await db.plans.update(id, { syncStatus: 'pending-delete' });
        }
      }
    }
  };

  // Parse backup travel JSON input safely
  const handleImportJSON = async (fileText: string) => {
    try {
      const obj = JSON.parse(fileText);
      // basic validate
      if (obj.destination && obj.localDays && obj.selectedHotel && obj.userInputs) {
        const parsedPlan: VacationPlan = {
          id: obj.id || `plan-${Date.now()}`,
          title: obj.tripTitle || `${obj.userInputs.duration}-Day Escape in ${obj.destination.name}`,
          destination: obj.destination,
          selectedHotel: obj.selectedHotel,
          daysCount: obj.userInputs.duration,
          itinerary: obj.localDays,
          userInputs: obj.userInputs,
          createdAt: obj.createdAt || new Date().toISOString()
        };

        const currentUser = auth.currentUser;
        const isOnline = typeof window !== 'undefined' && navigator.onLine;

        // Save locally to Dexie IndexedDB
        await db.plans.put({
          ...parsedPlan,
          userId: currentUser?.uid || 'guest',
          userEmail: currentUser?.email?.toLowerCase() || 'guest',
          syncStatus: isOnline && currentUser ? 'synced' : 'pending-save',
          localUpdatedAt: Date.now()
        });

        handleLoadPlan(parsedPlan);

        if (isOnline && currentUser) {
          try {
            await saveUserPlan(currentUser.uid, currentUser.email || '', parsedPlan);
          } catch (e) {
            console.error("Failed to sync imported plan to Firestore:", e);
            await db.plans.update(parsedPlan.id, { syncStatus: 'pending-save' });
          }
        }
      } else {
        throw new Error("JSON file missing required traveler fields (itinerary, selected hotel, inputs).");
      }
    } catch (err: any) {
      console.error(err);
      setErrorHeader("Invalid file. Please upload a valid JSON backup file created by this planner.");
    }
  };

  // Drag and drop event handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(true);
  };

  const handleDragLeave = () => {
    setIsDraggingFile(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      const file = files[0];
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          handleImportJSON(event.target.result as string);
        }
      };
      reader.readAsText(file);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const file = files[0];
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          handleImportJSON(event.target.result as string);
        }
      };
      reader.readAsText(file);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-gray-800 flex flex-col font-sans overflow-x-clip">
      
      {/* Floating Brand Header matching Landing Page */}
      {(user || sharedPlan) && (
        <div className="sticky top-4 z-50 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <header className="w-full bg-white/80 backdrop-blur-md border border-slate-200/80 rounded-2xl shadow-sm transition-all">
            <div className="px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
              <Link
                href="/"
                onClick={() => {
                  if (user) setActivePhase('journal');
                  setIsWorkspaceMobileMenuOpen(false);
                }}
                className="flex items-center gap-2 group cursor-pointer shrink-0"
                id="brand-navigation-logo"
                aria-label="Aventtur home"
              >
                <AventurLogo size="sm" showTagline={true} />
                {isOffline && (
                  <span className="text-[10px] font-bold text-amber-800 bg-amber-100 border border-amber-200 px-1.5 py-0.5 rounded uppercase tracking-wider leading-none self-center ml-1 whitespace-nowrap">
                    Offline
                  </span>
                )}
              </Link>

              {/* Desktop Navigation & User Actions */}
              {user ? (
                <>
                  <nav
                    aria-label="Workspace navigation"
                    className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
                  >
                    <button
                      type="button"
                      onClick={() => setActivePhase('journal')}
                      className={`hover:text-blue-600 transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                        activePhase === 'journal' ? 'text-blue-600 font-semibold' : ''
                      }`}
                    >
                      <Luggage className="w-4 h-4 shrink-0" />
                      <span>Offline Itinerary</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setUserInputs(null);
                        setDestinations([]);
                        setActivePhase('form');
                      }}
                      className={`hover:text-blue-600 transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                        activePhase === 'form' ? 'text-blue-600 font-semibold' : ''
                      }`}
                    >
                      <PlaneTakeoff className="w-4 h-4 shrink-0" />
                      <span>Plan Vacation</span>
                    </button>
                    <Link
                      href="/seasons"
                      className="hover:text-blue-600 transition-colors whitespace-nowrap shrink-0"
                    >
                      Seasons
                    </Link>
                    <Link
                      href="/visa"
                      className="hover:text-blue-600 transition-colors whitespace-nowrap shrink-0"
                    >
                      Visa Explorer
                    </Link>
                  </nav>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="hidden md:flex items-center gap-3">
                      <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5 select-none max-w-[140px] truncate">
                        <User className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        <span className="truncate">{user.name}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          auth.signOut().catch(console.error);
                          localStorage.removeItem('aventur_user_session');
                          setUser(null);
                          setUserInputs(null);
                          setDestinations([]);
                          setActivePhase('journal');
                        }}
                        title={user.email === 'guest' ? 'Exit Guest Session' : 'Sign Out'}
                        id="btn-header-logout"
                        className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs rounded-xl shadow-sm transition-all cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 shrink-0"
                      >
                        <LogOut className="w-3.5 h-3.5 shrink-0" />
                        <span>{user.email === 'guest' ? 'Exit Guest' : 'Sign Out'}</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsWorkspaceMobileMenuOpen((prev) => !prev)}
                      className="md:hidden p-2 text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                      aria-label="Toggle Workspace Navigation"
                    >
                      {isWorkspaceMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                    </button>
                  </div>
                </>
              ) : (
                <div className="flex items-center gap-2 text-xs select-none shrink-0">
                  <span className="text-slate-600 font-semibold tracking-wider uppercase text-[10px] whitespace-nowrap">
                    Shared Preview
                  </span>
                </div>
              )}
            </div>

            {/* Mobile Nav Dropdown matching Landing Page Header */}
            <AnimatePresence>
              {user && isWorkspaceMobileMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="md:hidden border-t border-slate-100 bg-white/95 backdrop-blur-md px-6 pt-3 pb-6 space-y-2.5 font-medium text-slate-600 rounded-b-2xl overflow-hidden"
                >
                  <div className="flex items-center gap-2 py-2 border-b border-slate-100 text-xs font-semibold text-slate-800">
                    <User className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span className="truncate">{user.name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActivePhase('journal');
                      setIsWorkspaceMobileMenuOpen(false);
                    }}
                    className={`w-full text-left py-2 flex items-center gap-2 cursor-pointer ${
                      activePhase === 'journal' ? 'text-blue-600 font-semibold' : 'hover:text-blue-600'
                    }`}
                  >
                    <Luggage className="w-4 h-4 shrink-0" />
                    <span>Offline Itinerary</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setUserInputs(null);
                      setDestinations([]);
                      setActivePhase('form');
                      setIsWorkspaceMobileMenuOpen(false);
                    }}
                    className={`w-full text-left py-2 flex items-center gap-2 cursor-pointer ${
                      activePhase === 'form' ? 'text-blue-600 font-semibold' : 'hover:text-blue-600'
                    }`}
                  >
                    <PlaneTakeoff className="w-4 h-4 shrink-0" />
                    <span>Plan Vacation</span>
                  </button>
                  <Link
                    href="/seasons"
                    onClick={() => setIsWorkspaceMobileMenuOpen(false)}
                    className="block py-2 hover:text-blue-600"
                  >
                    Seasons
                  </Link>
                  <Link
                    href="/visa"
                    onClick={() => setIsWorkspaceMobileMenuOpen(false)}
                    className="block py-2 hover:text-blue-600"
                  >
                    Visa Explorer
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setIsWorkspaceMobileMenuOpen(false);
                      auth.signOut().catch(console.error);
                      localStorage.removeItem('aventur_user_session');
                      setUser(null);
                      setUserInputs(null);
                      setDestinations([]);
                      setActivePhase('journal');
                    }}
                    className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer mt-2"
                  >
                    <LogOut className="w-4 h-4 shrink-0" />
                    <span>{user.email === 'guest' ? 'Exit Guest' : 'Sign Out'}</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </header>
        </div>
      )}

      {/* Main Container Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 min-w-0">
        
        {/* Error alert billboard */}
        {errorHeader && (() => {
          const isLeaked = errorHeader.includes("YOUR_API_KEY_LEAKED") || errorHeader.toLowerCase().includes("leaked");
          const isInvalid = errorHeader.includes("INVALID_API_KEY") || errorHeader.toLowerCase().includes("invalid");
          
          if (isLeaked) {
            return (
              <div className="bg-amber-50 border border-amber-200 p-6 rounded-2xl flex flex-col md:flex-row items-start gap-4 shadow-md font-sans animate-fade-in" id="error-billboard">
                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0 border border-amber-200">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="space-y-3">
                  <h2 className="text-base font-extrabold text-amber-950 font-display">Gemini API Key Disabled (Leaked Key detected)</h2>
                  <p className="text-sm text-amber-800 leading-relaxed max-w-3xl">
                    Google automatically disabled the configured Gemini API key because it has been flagged as publicly leaked.
                  </p>
                  
                  <div className="bg-white/80 border border-amber-100 p-4 rounded-xl text-xs text-amber-900 space-y-2">
                    <p className="font-bold text-amber-950">How to configure your custom API key:</p>
                    <ol className="list-decimal pl-5 space-y-1 text-slate-700">
                      <li>Generate a fresh API key from the <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline font-bold">Google AI Studio Console</a>.</li>
                      <li>Open <strong>Settings</strong> &rarr; <strong>Secrets</strong> and update <code className="bg-slate-100 px-1 py-0.5 rounded font-mono text-[11px]">GEMINI_API_KEY</code>.</li>
                      <li>Save and retry planning.</li>
                    </ol>
                  </div>
                  
                  <div className="flex items-center gap-4 pt-1">
                    <button
                      onClick={() => setErrorHeader(null)}
                      className="text-xs font-bold text-amber-950 hover:underline cursor-pointer bg-white px-3 py-1.5 rounded-lg border border-amber-200 hover:bg-amber-50 transition"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              </div>
            );
          }
          
          if (isInvalid) {
            return (
              <div className="bg-red-50 border border-red-200 p-6 rounded-2xl flex flex-col md:flex-row items-start gap-4 shadow-md font-sans animate-fade-in" id="error-billboard">
                <div className="w-10 h-10 rounded-xl bg-red-100 text-red-700 flex items-center justify-center shrink-0 border border-red-200">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div className="space-y-3">
                  <h2 className="text-base font-extrabold text-red-950 font-display">Invalid Gemini API Key</h2>
                  <p className="text-sm text-red-800 leading-relaxed max-w-3xl">
                    The Gemini API returned an error stating that your API key is invalid or copied incorrectly.
                  </p>
                  
                  <div className="bg-white/80 border border-red-100 p-4 rounded-xl text-xs text-red-900 space-y-2">
                    <p className="font-bold text-red-950">Instructions to resolve:</p>
                    <ol className="list-decimal pl-5 space-y-1 text-slate-700">
                      <li>Go to <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline font-bold">Google AI Studio Keys panel</a> and copy your active key.</li>
                      <li>Open <strong>Settings</strong> &rarr; <strong>Secrets</strong> and update <code className="bg-slate-100 px-1 py-0.5 rounded font-mono text-[11px]">GEMINI_API_KEY</code>.</li>
                      <li>Save and retry your action.</li>
                    </ol>
                  </div>
                  
                  <div className="flex items-center gap-4 pt-1">
                    <button
                      onClick={() => setErrorHeader(null)}
                      className="text-xs font-bold text-red-950 hover:underline cursor-pointer bg-white px-3 py-1.5 rounded-lg border border-red-200 hover:bg-red-50 transition"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              </div>
            );
          }

          return (
            <div className="bg-red-50 border border-red-200 p-5 rounded-2xl flex items-start gap-3 shadow-sm font-sans" id="error-billboard">
              <div className="w-8 h-8 rounded-lg bg-red-100 text-red-700 flex items-center justify-center shrink-0 border border-red-200">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-red-950">Unable to Complete Request</h2>
                <p className="text-xs text-red-800 leading-normal mt-0.5">{errorHeader}</p>
                <div className="mt-3 flex items-center gap-4">
                  <button
                    onClick={() => setErrorHeader(null)}
                    className="text-xs font-bold text-red-950 hover:underline cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Phase router viewports */}
        {isLoadingShared ? (
          <div className="w-full flex flex-col justify-center items-center py-24 space-y-4">
            <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
            <p className="text-sm font-mono text-slate-500">Retrieving shared travel itinerary...</p>
          </div>
        ) : !user && !sharedPlan ? (
          <div key="auth-landing-view" className="w-full">
            <AventurLandingAuth
              onAuthSuccess={(profile) => {
                setUser(profile);
                const hasPendingPrompt = localStorage.getItem('aventur_hero_prompt') || localStorage.getItem('aventur_deep_inspiration');
                setActivePhase(hasPendingPrompt ? 'form' : 'journal');
                fetchUserPlans(profile.email);
              }}
              onContinueAsGuest={() => {
                const guestProfile = { name: 'Guest Traveler', email: 'guest' };
                localStorage.setItem('aventur_user_session', JSON.stringify(guestProfile));
                setUser(guestProfile);
                setActivePhase('form');
              }}
            />
          </div>
        ) : (
          <AnimatePresence mode="wait" initial={false}>
            <div className="w-full space-y-6 min-w-0">
              {/* Share Info Notification Alert */}
              {shareInfoMessage && (
                <div className="bg-blue-50 border border-blue-200 text-blue-800 p-4 rounded-2xl flex items-center justify-between gap-4 font-sans text-xs animate-fade-in">
                  <div className="flex items-center gap-2">
                    <Globe className="w-4 h-4 text-blue-600 shrink-0" />
                    <span className="font-medium">{shareInfoMessage}</span>
                  </div>
                  <button
                    onClick={() => setShareInfoMessage(null)}
                    className="text-blue-600 hover:text-blue-800 font-bold px-2 cursor-pointer shrink-0"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              {/* Phase 0: The journal diary */}
              {activePhase === 'journal' && (
                <motion.div
                  key="journal-phase"
                  initial={{ opacity: 0, scale: 0.99 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.99 }}
                  className="space-y-8"
                >
                  {/* Journal Hero Billboard */}
                  <div className="bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 text-white rounded-3xl p-6 md:p-10 shadow-xl relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="absolute top-0 right-0 transform translate-x-12 -translate-y-12 pointer-events-none">
                      <Globe className="w-64 h-64 text-blue-500/5 animate-spin-slow" />
                    </div>
                    
                    <div className="space-y-4 max-w-2xl relative z-10">
                      <div className="inline-flex items-center gap-1.5 bg-white/10 text-white px-3 py-1 rounded-full text-xs font-bold font-mono">
                        <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                        <span>Next-gen vacation planner</span>
                      </div>
                      <h1 className="text-3xl md:text-4xl font-display font-extrabold tracking-tight">Your Personalized Trip, Perfected by AI</h1>
                      <p className="text-sm md:text-base text-slate-300 leading-relaxed font-sans">
                        Configure your travel details, find flight pricing options, select accommodation tiers, and generate custom itineraries—stored offline for easy access.
                      </p>
                      <div>
                        <button
                          onClick={() => setActivePhase('form')}
                          id="btn-journal-plan-now"
                          className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded-xl shadow-lg shadow-blue-500/20 transition cursor-pointer active:scale-[0.98] whitespace-nowrap"
                        >
                          Plan New Vacation
                        </button>
                      </div>
                    </div>

                    {/* Drag and Drop uploader widget for backup files */}
                    <div 
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                      className={`border-2 border-dashed rounded-2xl p-6 text-center select-none cursor-pointer transition relative z-10 w-full md:w-80 flex flex-col justify-center items-center gap-2 backdrop-blur-md ${
                        isDraggingFile 
                          ? 'border-blue-400 bg-blue-950/40' 
                          : 'border-white/15 bg-white/5 hover:border-white/30'
                      }`}
                      onClick={() => document.getElementById('backup-file-picker')?.click()}
                    >
                      <label htmlFor="backup-file-picker" className="cursor-pointer flex flex-col items-center">
                        <FolderUp className="w-8 h-8 text-blue-400 mb-2" />
                        <span className="text-xs font-bold text-white block font-display">Import Travel Backup</span>
                        <span className="text-[11px] text-slate-300 block mt-0.5 leading-normal">
                          Drag & drop your saved trip .json file here, or click to choose a file.
                        </span>
                      </label>
                      <input
                        id="backup-file-picker"
                        type="file"
                        accept=".json"
                        onChange={handleFileSelect}
                        className="hidden"
                      />
                    </div>
                  </div>

                  {/* Saved trip cards list */}
                  <SavedPlansList
                    plans={savedPlans}
                    onSelect={handleLoadPlan}
                    onDelete={handleDeletePlan}
                    onNewTrip={() => setActivePhase('form')}
                  />
                </motion.div>
              )}

              {/* Phase 1: Input Preferences Questionnaire */}
              {activePhase === 'form' && (
                <ErrorBoundary name="VacationForm">
                  <VacationForm
                    onSubmit={handleFormSubmit}
                    onBack={() => setActivePhase('journal')}
                    isLoading={isLoading}
                    loadingStage={loadingStage}
                    defaultEmail={user?.email && user.email !== 'guest' ? user.email : undefined}
                  />
                </ErrorBoundary>
              )}

              {/* Phase 2: Matches selector slider */}
              {activePhase === 'choices' && (
                <ErrorBoundary name="DestinationSelector">
                  <DestinationSelector
                    destinations={destinations}
                    userInputs={userInputs}
                    onBack={() => setActivePhase('form')}
                    onSelect={handleDestinationSelect}
                    isGeneratingItinerary={isGeneratingItinerary}
                  />
                </ErrorBoundary>
              )}

              {/* Phase 3: Interactive Itinerary Workspace */}
              {activePhase === 'workspace' && selectedDestination && selectedHotel && userInputs && (
                <ErrorBoundary name="ItineraryWorkspace">
                  <ItineraryWorkspace
                    destination={selectedDestination}
                    selectedHotel={selectedHotel}
                    userInputs={userInputs}
                    itinerary={itinerary}
                    backLabel={
                      sharedPlan
                        ? "Exit Shared Trip"
                        : cameFromChoices
                        ? "Back to Matches"
                        : "Back to Saved Trips"
                    }
                    onBack={() => {
                      if (sharedPlan && !user) {
                        setSharedPlan(null);
                        setShareInfoMessage(null);
                        setActivePhase('journal');
                      } else if (cameFromChoices && destinations.length > 0) {
                        setActivePhase('choices');
                      } else {
                        setSharedPlan(null);
                        setShareInfoMessage(null);
                        setActivePhase('journal');
                      }
                    }}
                    onSavePlan={handleSavePlan}
                    onRemixDay={handleRemixDay}
                    onSwapActivity={handleSwapActivity}
                    onChangeHotel={(hotel) => setSelectedHotel(hotel)}
                    swappingSlotKey={swappingSlotKey}
                    isRemixing={isRemixing}
                    remixError={remixError}
                    isSharedView={!!sharedPlan}
                    onClonePlan={handleClonePlan}
                    userLoggedIn={!!user}
                    userEmail={user?.email}
                    activePlanId={activePlanId}
                    autoEmailNotice={autoEmailNotice}
                    onDismissAutoEmailNotice={() => setAutoEmailNotice(null)}
                  />
                </ErrorBoundary>
              )}
            </div>
          </AnimatePresence>
        )}
      </main>

      {/* Footer credits and trust links (only shown in authenticated/workspace views; landing page uses SiteFooter) */}
      {(user || sharedPlan) && (
        <footer className="bg-white border-t border-slate-200/70 py-6 text-xs text-slate-500">
          <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
            <p>&copy; 2026 Aventtur. Personalized travel planning &amp; offline trip journal.</p>
            <nav aria-label="Footer legal navigation" className="flex flex-wrap items-center justify-center gap-4">
              <Link href="/about" className="hover:text-slate-900 transition-colors">About</Link>
              <Link href="/contact" className="hover:text-slate-900 transition-colors">Contact</Link>
              <Link href="/privacy" className="hover:text-slate-900 transition-colors">Privacy</Link>
              <Link href="/terms" className="hover:text-slate-900 transition-colors">Terms</Link>
              <Link href="/affiliate-disclosure" className="hover:text-slate-900 transition-colors">Affiliate Disclosure</Link>
            </nav>
          </div>
        </footer>
      )}

    </div>
  );
}

import { db, auth } from './firebase';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  query,
  where,
  addDoc,
  orderBy,
  limit,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { VacationPlan } from '../types';
import { getAnalyticsConsent } from './analytics';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function clampString(val: unknown, maxLen: number, fallback = ''): string {
  const str = typeof val === 'string' && val.trim() ? val.trim() : fallback;
  return str.slice(0, maxLen);
}

function normalizeTimestamp(ts: any): string {
  if (!ts) return new Date(0).toISOString();
  if (typeof ts === 'string') return ts;
  if (typeof ts?.toDate === 'function') return ts.toDate().toISOString();
  if (typeof ts?.seconds === 'number') return new Date(ts.seconds * 1000).toISOString();
  return new Date(0).toISOString();
}

const BOOTSTRAP_ADMIN_EMAILS = new Set([
  'iamojay89@gmail.com',
  'aventtur26@gmail.com',
]);

/**
 * Check if a signed-in user is registered in /admins/{uid} or matches a bootstrap admin email.
 */
export async function checkIsAdminUser(uid: string, email?: string | null): Promise<boolean> {
  if (!uid) return false;
  if (email && BOOTSTRAP_ADMIN_EMAILS.has(email.toLowerCase())) {
    return true;
  }
  const path = `admins/${uid}`;
  try {
    const adminSnap = await getDoc(doc(db, 'admins', uid));
    return adminSnap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    return false;
  }
}

/**
 * Fetch all vacations belonging to the specified user from Firestore
 */
export async function getUserPlans(userId: string): Promise<VacationPlan[]> {
  const path = 'plans';
  try {
    const plansRef = collection(db, path);
    const q = query(plansRef, where('userId', '==', userId), limit(100));
    const querySnapshot = await getDocs(q);
    const plans: VacationPlan[] = [];
    querySnapshot.forEach((docSnap) => {
      plans.push(docSnap.data() as VacationPlan);
    });
    return plans;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

/**
 * Retrieve a specific plan by its public identifier
 */
export async function getPlanById(planId: string): Promise<VacationPlan | null> {
  const path = `plans/${planId}`;
  try {
    const docRef = doc(db, 'plans', planId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return docSnap.data() as VacationPlan;
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    return null;
  }
}

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const proto = Object.getPrototypeOf(value);
    if (proto === Object.prototype || proto === null) {
      const cleaned: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
        if (v !== undefined) {
          cleaned[k] = stripUndefined(v);
        }
      }
      return cleaned as T;
    }
  }
  return value;
}

/**
 * Persist or update a traveler's plan in Firestore
 */
export async function saveUserPlan(userId: string, userEmail: string, plan: VacationPlan): Promise<void> {
  const safeId = clampString(plan.id, 128);
  const path = `plans/${safeId}`;
  try {
    const docRef = doc(db, 'plans', safeId);
    const payload = stripUndefined({
      id: safeId,
      title: clampString(plan.title, 256, 'My Trip'),
      destination: plan.destination,
      selectedHotel: plan.selectedHotel,
      daysCount: Math.min(30, Math.max(1, Math.round(Number(plan.daysCount) || 5))),
      itinerary: Array.isArray(plan.itinerary) ? plan.itinerary.slice(0, 30) : [],
      userInputs: plan.userInputs,
      createdAt: clampString(plan.createdAt, 64, new Date().toISOString()),
      userId: clampString(userId, 128),
      userEmail: clampString(userEmail, 256, 'traveler'),
    });
    await setDoc(docRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Delete a specific traveler's plan from Firestore
 */
export async function deleteUserPlan(planId: string): Promise<void> {
  const path = `plans/${planId}`;
  try {
    const docRef = doc(db, 'plans', planId);
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Log consented user page views, traffic referrers, devices, and approximate location
 */
export async function logTrafficEvent(userId: string): Promise<void> {
  const path = 'traffic_logs';
  try {
    if (typeof window === 'undefined') return;
    // Enforce analytics consent before running IP lookup or recording session traffic
    if (getAnalyticsConsent() !== 'granted') return;

    const referrer = clampString(document.referrer || 'Direct', 512, 'Direct');
    const pathName = clampString(window.location.pathname || '/', 256, '/');
    const userAgent = navigator.userAgent;

    if (pathName.startsWith('/admin')) return;

    let source = 'Direct';
    if (referrer.includes('google.com')) source = 'Google Search';
    else if (referrer.includes('bing.com') || referrer.includes('yahoo.com')) source = 'Organic Search';
    else if (referrer.includes('t.co') || referrer.includes('twitter.com') || referrer.includes('x.com')) source = 'Twitter/X';
    else if (referrer.includes('facebook.com') || referrer.includes('fb.me')) source = 'Facebook';
    else if (referrer.includes('instagram.com')) source = 'Instagram';
    else if (referrer.includes('linkedin.com')) source = 'LinkedIn';
    else if (referrer.includes('producthunt.com')) source = 'Product Hunt';
    else if (referrer !== 'Direct' && referrer !== '') {
      try {
        source = clampString(new URL(referrer).hostname, 128, 'Referral');
      } catch {
        source = clampString(referrer, 128, 'Referral');
      }
    }

    let device = 'Desktop';
    if (/Mobi|Android|iPhone/i.test(userAgent)) {
      device = 'Mobile';
    } else if (/Tablet|iPad/i.test(userAgent)) {
      device = 'Tablet';
    }

    let country = 'Unknown';
    let countryCode = 'UN';
    let city = 'Unknown';
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2500);
      const res = await fetch('https://freeipapi.com/api/json', { signal: controller.signal });
      clearTimeout(timeoutId);
      if (res.ok) {
        const data = await res.json();
        country = clampString(data.countryName, 128, 'Unknown');
        countryCode = clampString(data.countryCode, 8, 'UN');
        city = clampString(data.cityName, 128, 'Unknown');
      }
    } catch {
      // Geotargeting lookup optional
    }

    const trafficRef = collection(db, path);
    await addDoc(trafficRef, {
      userId: clampString(userId, 128, 'sessguest'),
      referrer,
      source: clampString(source, 128, 'Direct'),
      device,
      country,
      countryCode,
      city,
      path: pathName,
      timestamp: serverTimestamp(),
    });
  } catch (error) {
    console.warn('[Traffic Monitor] Skipped traffic log:', error);
  }
}

export type TimeframeFilter = '24h' | '7d' | '30d' | 'all';

function getTimeframeCutoff(timeframe: TimeframeFilter): Timestamp | null {
  if (timeframe === 'all') return null;
  const now = Date.now();
  const ms =
    timeframe === '24h'
      ? 24 * 60 * 60 * 1000
      : timeframe === '7d'
      ? 7 * 24 * 60 * 60 * 1000
      : 30 * 24 * 60 * 60 * 1000;
  return Timestamp.fromDate(new Date(now - ms));
}

/**
 * Fetch traffic logs for the authenticated admin dashboard
 */
export async function getTrafficLogs(
  limitCount = 500,
  timeframe: TimeframeFilter = 'all'
): Promise<any[]> {
  const path = 'traffic_logs';
  try {
    const trafficRef = collection(db, path);
    const cutoff = getTimeframeCutoff(timeframe);
    const q = cutoff
      ? query(trafficRef, where('timestamp', '>=', cutoff), orderBy('timestamp', 'desc'), limit(limitCount))
      : query(trafficRef, orderBy('timestamp', 'desc'), limit(limitCount));
    const querySnapshot = await getDocs(q);
    const logs: any[] = [];
    querySnapshot.forEach((docSnap) => {
      const data = docSnap.data();
      logs.push({
        id: docSnap.id,
        ...data,
        timestamp: normalizeTimestamp(data.timestamp),
      });
    });
    return logs;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

/**
 * Fetch affiliate click logs for the authenticated admin dashboard
 */
export async function getAffiliateClicks(
  limitCount = 500,
  timeframe: TimeframeFilter = 'all'
): Promise<any[]> {
  const path = 'affiliate_clicks';
  try {
    const clicksRef = collection(db, path);
    const cutoff = getTimeframeCutoff(timeframe);
    const q = cutoff
      ? query(clicksRef, where('timestamp', '>=', cutoff), orderBy('timestamp', 'desc'), limit(limitCount))
      : query(clicksRef, orderBy('timestamp', 'desc'), limit(limitCount));
    const querySnapshot = await getDocs(q);
    const clicks: any[] = [];
    querySnapshot.forEach((docSnap) => {
      const data = docSnap.data();
      clicks.push({
        id: docSnap.id,
        ...data,
        timestamp: normalizeTimestamp(data.timestamp),
      });
    });
    return clicks;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

/**
 * Fetch AI planner operational demand & reliability events for the admin dashboard
 */
export async function getPlannerEvents(
  limitCount = 500,
  timeframe: TimeframeFilter = 'all'
): Promise<any[]> {
  const path = 'planner_events';
  try {
    const eventsRef = collection(db, path);
    const cutoff = getTimeframeCutoff(timeframe);
    const q = cutoff
      ? query(eventsRef, where('timestamp', '>=', cutoff), orderBy('timestamp', 'desc'), limit(limitCount))
      : query(eventsRef, orderBy('timestamp', 'desc'), limit(limitCount));
    const querySnapshot = await getDocs(q);
    const events: any[] = [];
    querySnapshot.forEach((docSnap) => {
      const data = docSnap.data();
      events.push({
        id: docSnap.id,
        ...data,
        timestamp: normalizeTimestamp(data.timestamp),
      });
    });
    return events;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

/**
 * Clear all records in traffic_logs, affiliate_clicks, and planner_events collections (Admin only)
 */
export async function clearLogs(): Promise<{ traffic: number; clicks: number; planner: number }> {
  const path = 'traffic_logs,affiliate_clicks,planner_events';
  try {
    const trafficRef = collection(db, 'traffic_logs');
    const clicksRef = collection(db, 'affiliate_clicks');
    const plannerRef = collection(db, 'planner_events');

    const [trafficSnap, clicksSnap, plannerSnap] = await Promise.all([
      getDocs(query(trafficRef, limit(500))),
      getDocs(query(clicksRef, limit(500))),
      getDocs(query(plannerRef, limit(500))),
    ]);

    const promises: Promise<void>[] = [];
    trafficSnap.forEach((docSnap) => {
      promises.push(deleteDoc(doc(db, 'traffic_logs', docSnap.id)));
    });
    clicksSnap.forEach((docSnap) => {
      promises.push(deleteDoc(doc(db, 'affiliate_clicks', docSnap.id)));
    });
    plannerSnap.forEach((docSnap) => {
      promises.push(deleteDoc(doc(db, 'planner_events', docSnap.id)));
    });

    await Promise.all(promises);
    return {
      traffic: trafficSnap.size,
      clicks: clicksSnap.size,
      planner: plannerSnap.size,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
    return { traffic: 0, clicks: 0, planner: 0 };
  }
}

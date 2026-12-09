'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { GoogleAuthProvider, signInWithPopup, signOut, User as FirebaseUser } from 'firebase/auth';
import { auth } from '@/src/lib/firebase';
import {
  getTrafficLogs,
  getAffiliateClicks,
  getPlannerEvents,
  clearLogs,
  checkIsAdminUser,
  TimeframeFilter,
} from '@/src/lib/firestoreService';
import AventurLogo from '@/src/components/AventurLogo';
import AdminBlogCMS from '@/src/components/AdminBlogCMS';
import AdminSeasonalCMS from '@/src/components/AdminSeasonalCMS';
import {
  Trash2,
  RotateCw,
  Users,
  MousePointer,
  Globe,
  Laptop,
  Check,
  AlertCircle,
  LogOut,
  MapPin,
  ExternalLink,
  ChevronRight,
  Smartphone,
  Tablet,
  ShieldCheck,
  Copy,
  Download,
  Search,
  Cpu,
  Activity,
  Clock,
  X,
  BookOpen,
  BarChart3,
  Calendar,
} from 'lucide-react';

function getFlagEmoji(countryCode: string): string {
  if (!countryCode || countryCode === 'UN' || countryCode === 'Unknown') return '🌐';
  const codePoints = countryCode
    .toUpperCase()
    .split('')
    .map((char) => 127397 + char.charCodeAt(0));
  try {
    return String.fromCodePoint(...codePoints);
  } catch {
    return '🌐';
  }
}

function formatDateTime(ts: string): string {
  const date = new Date(ts);
  if (Number.isNaN(date.getTime()) || date.getTime() === 0) return 'Pending';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatActionLabel(action: string): string {
  if (action === 'find_destinations') return 'Find Destinations';
  if (action === 'generate_itinerary') return 'Generate Itinerary';
  if (action === 'remix_day') return 'Remix Day';
  return action || 'Unknown';
}

function formatTravelType(type: string): string {
  if (!type || type === 'unknown') return 'General';
  return type.charAt(0).toUpperCase() + type.slice(1);
}

const DEVICE_COLORS: Record<string, { bar: string; dot: string }> = {
  Desktop: { bar: 'bg-blue-600', dot: 'bg-blue-600' },
  Mobile: { bar: 'bg-emerald-600', dot: 'bg-emerald-600' },
  Tablet: { bar: 'bg-amber-500', dot: 'bg-amber-500' },
};

export default function AdminDashboard() {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [isAdminAuthorized, setIsAdminAuthorized] = useState(false);
  const [authError, setAuthError] = useState('');
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isEmbeddedFrame, setIsEmbeddedFrame] = useState(false);
  const [popupBlocked, setPopupBlocked] = useState(false);

  // Dashboard operational state
  const [trafficLogs, setTrafficLogs] = useState<any[]>([]);
  const [clickLogs, setClickLogs] = useState<any[]>([]);
  const [plannerEvents, setPlannerEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [dashboardError, setDashboardError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Controls & filters (auto-refresh defaults OFF to protect Firestore read quotas)
  const [isAutoRefresh, setIsAutoRefresh] = useState(false);
  const [workspaceMode, setWorkspaceMode] = useState<'analytics' | 'blog' | 'seasons'>('analytics');
  const [timeframe, setTimeframe] = useState<TimeframeFilter>('7d');
  const [activeTab, setActiveTab] = useState<'clicks' | 'planner' | 'traffic'>('clicks');
  const [searchQuery, setSearchQuery] = useState('');
  const [partnerFilter, setPartnerFilter] = useState('all');
  const [travelTypeFilter, setTravelTypeFilter] = useState('all');
  const [plannerActionFilter, setPlannerActionFilter] = useState('all');
  const [plannerStatusFilter, setPlannerStatusFilter] = useState('all');
  const [deviceFilter, setDeviceFilter] = useState('all');
  const [hoveredBucketIndex, setHoveredBucketIndex] = useState<number | null>(null);
  const [isClearModalOpen, setIsClearModalOpen] = useState(false);

  // Verify signed-in Firebase Auth session and admin status
  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      setAuthChecking(true);
      setFirebaseUser(user);
      if (!user) {
        setIsAdminAuthorized(false);
        setAuthChecking(false);
        return;
      }

      if (!user.emailVerified) {
        setIsAdminAuthorized(false);
        setAuthError('A verified Google email address is required for admin access.');
        setAuthChecking(false);
        return;
      }

      try {
        const isAdmin = await checkIsAdminUser(user.uid, user.email);
        setIsAdminAuthorized(isAdmin);
        if (!isAdmin) {
          setAuthError(`Access denied. ${user.email || 'This account'} is not an authorized administrator.`);
        } else {
          setAuthError('');
        }
      } catch {
        setIsAdminAuthorized(false);
        setAuthError('Could not verify administrator permissions with Firestore.');
      } finally {
        setAuthChecking(false);
      }
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        setIsEmbeddedFrame(window.self !== window.top);
      } catch {
        setIsEmbeddedFrame(true);
      }
    }
  }, []);

  const handleGoogleAdminSignIn = async () => {
    setAuthError('');
    setPopupBlocked(false);
    setIsSigningIn(true);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider);
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'auth/popup-blocked') {
        setPopupBlocked(true);
        setAuthError(
          'Your browser or preview frame blocked the Google Sign-In popup. Allow popups for this site or open the Admin Console in a new browser tab.'
        );
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setPopupBlocked(isEmbeddedFrame);
        setAuthError(
          'The Google Sign-In window was closed or blocked before completing. If no popup appeared, open the Admin Console in a new browser tab.'
        );
      } else if (code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
        setAuthError(
          `Domain "${host}" is not authorized in Firebase Authentication. Add it under Firebase Console → Authentication → Settings → Authorized domains.`
        );
      } else if (code === 'auth/operation-not-allowed') {
        setAuthError(
          'Google Sign-In is not enabled in Firebase Authentication → Sign-in method.'
        );
      } else {
        setAuthError(err?.message || 'Google sign-in was cancelled or failed.');
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth).catch(console.error);
    setIsAdminAuthorized(false);
    setTrafficLogs([]);
    setClickLogs([]);
    setPlannerEvents([]);
    setHasLoadedOnce(false);
    setDashboardError('');
    setAuthError('');
  };

  const fetchData = useCallback(
    async (silent = false) => {
      if (!isAdminAuthorized) return;
      if (!silent) setLoading(true);
      setDashboardError('');
      try {
        const [traffic, clicks, planner] = await Promise.all([
          getTrafficLogs(500, timeframe),
          getAffiliateClicks(500, timeframe),
          getPlannerEvents(500, timeframe),
        ]);
        setTrafficLogs(traffic);
        setClickLogs(clicks);
        setPlannerEvents(planner);
        setHasLoadedOnce(true);
      } catch (err) {
        console.error('Error fetching admin logs:', err);
        setDashboardError(
          'Could not load telemetry from Firestore. Check your admin permissions or network connection and retry.'
        );
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [isAdminAuthorized, timeframe]
  );

  useEffect(() => {
    if (!isAdminAuthorized) return;
    fetchData();

    if (!isAutoRefresh) return;
    const intervalId = setInterval(() => {
      if (typeof document === 'undefined' || !document.hidden) {
        fetchData(true);
      }
    }, 60000);

    return () => clearInterval(intervalId);
  }, [isAdminAuthorized, isAutoRefresh, fetchData]);

  const showToast = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => {
      setSuccessMsg((prev) => (prev === msg ? '' : prev));
    }, 4500);
  };

  const handleConfirmClear = async () => {
    setActionLoading(true);
    setDashboardError('');
    try {
      const deleted = await clearLogs();
      setTrafficLogs([]);
      setClickLogs([]);
      setPlannerEvents([]);
      setIsClearModalOpen(false);
      showToast(
        `Cleared ${deleted.clicks} clicks, ${deleted.planner} planner events, and ${deleted.traffic} traffic logs.`
      );
    } catch (err) {
      console.error('Purging failed:', err);
      setIsClearModalOpen(false);
      setDashboardError('Failed to clear logs. Verify Firestore administrator delete rules.');
    } finally {
      setActionLoading(false);
    }
  };

  // CSV Exports
  const downloadCSV = (data: any[], filename: string, headers: string[], rowMapper: (item: any) => string[]) => {
    const csvContent = [
      headers.join(','),
      ...data.map((item) =>
        rowMapper(item)
          .map((val) => `"${String(val ?? '').replace(/"/g, '""')}"`)
          .join(',')
      ),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const exportClicksCSV = () => {
    downloadCSV(
      clickLogs,
      `aventtur_outbound_clicks_${timeframe}_${Date.now()}.csv`,
      ['Timestamp', 'Partner', 'Category', 'Destination City', 'Sub ID', 'Destination Link'],
      (click) => [click.timestamp, click.brand, click.travelType, click.destinationCity, click.subId, click.dest]
    );
    showToast('Outbound clicks CSV exported.');
  };

  const exportPlannerCSV = () => {
    downloadCSV(
      plannerEvents,
      `aventtur_planner_events_${timeframe}_${Date.now()}.csv`,
      ['Timestamp', 'Action', 'Status', 'Destination', 'Origin', 'Budget', 'Companions', 'Days', 'Latency (ms)'],
      (ev) => [
        ev.timestamp,
        ev.action,
        ev.status,
        ev.destination,
        ev.origin,
        ev.budgetCategory,
        ev.companions,
        String(ev.durationDays ?? ''),
        String(ev.latencyMs ?? ''),
      ]
    );
    showToast('AI planner demand CSV exported.');
  };

  const exportTrafficCSV = () => {
    downloadCSV(
      trafficLogs,
      `aventtur_traffic_report_${timeframe}_${Date.now()}.csv`,
      ['Timestamp', 'Session ID', 'Referrer', 'Source', 'Device', 'Country', 'Country Code', 'City', 'Path'],
      (log) => [log.timestamp, log.userId, log.referrer, log.source, log.device, log.country, log.countryCode, log.city, log.path]
    );
    showToast('Traffic report CSV exported.');
  };

  // Aggregated KPIs
  const totalClicks = clickLogs.length;
  const totalTraffic = trafficLogs.length;
  const totalPlannerRuns = plannerEvents.length;

  const plannerSuccessCount = plannerEvents.filter((e) => e.status === 'success').length;
  const plannerErrorCount = plannerEvents.filter((e) => e.status === 'error').length;
  const plannerRateLimitedCount = plannerEvents.filter((e) => e.status === 'rate_limited').length;
  const plannerSuccessRate =
    totalPlannerRuns > 0 ? ((plannerSuccessCount / totalPlannerRuns) * 100).toFixed(0) : null;

  const avgLatencyMs = useMemo(() => {
    const valid = plannerEvents.filter((e) => typeof e.latencyMs === 'number' && e.latencyMs > 0);
    if (valid.length === 0) return 0;
    return Math.round(valid.reduce((sum, e) => sum + e.latencyMs, 0) / valid.length);
  }, [plannerEvents]);

  const uniqueDestinationsCount = useMemo(() => {
    const set = new Set<string>();
    clickLogs.forEach((c) => {
      const val = (c.destinationCity || '').trim().toLowerCase();
      if (val && val !== 'unknown') set.add(val);
    });
    plannerEvents.forEach((p) => {
      const val = (p.destination || '').trim().toLowerCase();
      if (val && val !== 'ai discovery' && val !== 'rate limited' && val !== 'unknown destination') {
        set.add(val);
      }
    });
    return set.size;
  }, [clickLogs, plannerEvents]);

  const clickRate = totalTraffic > 0 ? (totalClicks / totalTraffic) * 100 : 0;

  // Time-series chart buckets
  const activitySeries = useMemo(() => {
    const now = new Date();
    const buckets: { label: string; key: string; clicks: number; planner: number; traffic: number }[] = [];

    if (timeframe === '24h') {
      // 12 two-hour buckets covering last 24h
      for (let i = 11; i >= 0; i--) {
        const d = new Date(now.getTime() - i * 2 * 60 * 60 * 1000);
        const startHour = Math.floor(d.getHours() / 2) * 2;
        const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}-${startHour}`;
        const label = `${String(startHour).padStart(2, '0')}:00`;
        buckets.push({ key, label, clicks: 0, planner: 0, traffic: 0 });
      }
      const bucketMap = new Map(buckets.map((b) => [b.key, b]));
      const toKey = (ts: string) => {
        const d = new Date(ts);
        if (Number.isNaN(d.getTime())) return '';
        const startHour = Math.floor(d.getHours() / 2) * 2;
        return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}-${startHour}`;
      };
      clickLogs.forEach((c) => {
        const b = bucketMap.get(toKey(c.timestamp));
        if (b) b.clicks += 1;
      });
      plannerEvents.forEach((p) => {
        const b = bucketMap.get(toKey(p.timestamp));
        if (b) b.planner += 1;
      });
      trafficLogs.forEach((t) => {
        const b = bucketMap.get(toKey(t.timestamp));
        if (b) b.traffic += 1;
      });
      return buckets;
    }

    const daysCount = timeframe === '7d' ? 7 : 14;
    for (let i = daysCount - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      buckets.push({ key, label, clicks: 0, planner: 0, traffic: 0 });
    }
    const bucketMap = new Map(buckets.map((b) => [b.key, b]));
    const toDayKey = (ts: string) => {
      const d = new Date(ts);
      if (Number.isNaN(d.getTime())) return '';
      return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    };
    clickLogs.forEach((c) => {
      const b = bucketMap.get(toDayKey(c.timestamp));
      if (b) b.clicks += 1;
    });
    plannerEvents.forEach((p) => {
      const b = bucketMap.get(toDayKey(p.timestamp));
      if (b) b.planner += 1;
    });
    trafficLogs.forEach((t) => {
      const b = bucketMap.get(toDayKey(t.timestamp));
      if (b) b.traffic += 1;
    });
    return buckets;
  }, [timeframe, clickLogs, plannerEvents, trafficLogs]);

  const maxBucketVal = useMemo(() => {
    let max = 1;
    activitySeries.forEach((b) => {
      max = Math.max(max, b.clicks, b.planner, b.traffic);
    });
    return max;
  }, [activitySeries]);

  const hasAnyChartData = activitySeries.some((b) => b.clicks > 0 || b.planner > 0 || b.traffic > 0);

  // Planner Demand Breakdowns
  const topRequestedDestinations = useMemo(() => {
    const counts: Record<string, number> = {};
    plannerEvents.forEach((ev) => {
      const dest = (ev.destination || '').trim();
      if (!dest || dest === 'Rate Limited' || dest === 'AI Discovery') return;
      counts[dest] = (counts[dest] || 0) + 1;
    });
    const list = Object.entries(counts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
    const maxCount = list[0]?.count || 1;
    return list.map((item) => ({ ...item, pct: (item.count / maxCount) * 100 }));
  }, [plannerEvents]);

  const budgetBreakdown = useMemo(() => {
    const counts: Record<string, number> = {};
    plannerEvents.forEach((ev) => {
      const b = (ev.budgetCategory || 'Unspecified').trim();
      if (b === 'Unspecified') return;
      counts[b] = (counts[b] || 0) + 1;
    });
    const total = Object.values(counts).reduce((s, n) => s + n, 0);
    return Object.entries(counts)
      .map(([label, count]) => ({ label, count, pct: total > 0 ? (count / total) * 100 : 0 }))
      .sort((a, b) => b.count - a.count);
  }, [plannerEvents]);

  const endpointHealth = useMemo(() => {
    const actions: ('find_destinations' | 'generate_itinerary' | 'remix_day')[] = [
      'find_destinations',
      'generate_itinerary',
      'remix_day',
    ];
    return actions.map((action) => {
      const matching = plannerEvents.filter((e) => e.action === action);
      const errors = matching.filter((e) => e.status !== 'success').length;
      const latencies = matching.filter((e) => typeof e.latencyMs === 'number' && e.latencyMs > 0);
      const avgMs =
        latencies.length > 0
          ? Math.round(latencies.reduce((sum, e) => sum + e.latencyMs, 0) / latencies.length)
          : 0;
      return {
        action,
        label: formatActionLabel(action),
        total: matching.length,
        errors,
        avgMs,
      };
    });
  }, [plannerEvents]);

  // Partner Breakdown
  const programPerformanceList = useMemo(() => {
    const brandStats: Record<string, number> = {};
    clickLogs.forEach((click) => {
      const b = click.brand || 'Others';
      brandStats[b] = (brandStats[b] || 0) + 1;
    });
    const knownBrands = ['Booking.com', 'Viator', 'Tripadvisor', 'Google Flights', 'Yelp'];
    const otherClicks = Object.entries(brandStats)
      .filter(([b]) => !knownBrands.includes(b))
      .reduce((sum, [, count]) => sum + count, 0);

    const rows = [
      ...knownBrands.map((b) => ({
        brand: b,
        clicks: brandStats[b] || 0,
        share: totalClicks > 0 ? ((brandStats[b] || 0) / totalClicks) * 100 : 0,
      })),
    ];
    if (otherClicks > 0) {
      rows.push({
        brand: 'Others',
        clicks: otherClicks,
        share: totalClicks > 0 ? (otherClicks / totalClicks) * 100 : 0,
      });
    }
    return rows.sort((a, b) => b.clicks - a.clicks);
  }, [clickLogs, totalClicks]);

  const travelTypeBreakdown = useMemo(() => {
    const counts: Record<string, number> = {};
    clickLogs.forEach((c) => {
      const t = formatTravelType(c.travelType || 'unknown');
      counts[t] = (counts[t] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([label, count]) => ({ label, count, share: totalClicks > 0 ? (count / totalClicks) * 100 : 0 }))
      .sort((a, b) => b.count - a.count);
  }, [clickLogs, totalClicks]);

  // Traffic Audience Stats
  const sortedSources = useMemo(() => {
    const stats: Record<string, number> = {};
    trafficLogs.forEach((log) => {
      const src = log.source || 'Direct';
      stats[src] = (stats[src] || 0) + 1;
    });
    return Object.entries(stats)
      .map(([source, count]) => ({ source, count, percentage: totalTraffic > 0 ? (count / totalTraffic) * 100 : 0 }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [trafficLogs, totalTraffic]);

  const deviceList = useMemo(() => {
    const stats: Record<string, number> = {};
    trafficLogs.forEach((log) => {
      const dev = log.device || 'Desktop';
      stats[dev] = (stats[dev] || 0) + 1;
    });
    const order = ['Desktop', 'Mobile', 'Tablet'];
    return Object.entries(stats)
      .map(([device, count]) => ({ device, count, percentage: totalTraffic > 0 ? (count / totalTraffic) * 100 : 0 }))
      .sort((a, b) => {
        const ai = order.indexOf(a.device);
        const bi = order.indexOf(b.device);
        return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
      });
  }, [trafficLogs, totalTraffic]);

  const sortedLocations = useMemo(() => {
    const stats: Record<string, { city: string; country: string; code: string; count: number }> = {};
    trafficLogs.forEach((log) => {
      const city = log.city || 'Unknown';
      const country = log.country || 'Unknown';
      const code = log.countryCode || 'UN';
      const key = `${city}|${country}|${code}`;
      if (!stats[key]) stats[key] = { city, country, code, count: 0 };
      stats[key].count += 1;
    });
    return Object.values(stats)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [trafficLogs]);

  // Filtered Log Rows
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredClicks = useMemo(() => {
    return clickLogs.filter((click) => {
      if (partnerFilter !== 'all' && click.brand !== partnerFilter) return false;
      if (travelTypeFilter !== 'all' && (click.travelType || 'unknown') !== travelTypeFilter) return false;
      if (normalizedQuery) {
        const hay = `${click.brand} ${click.destinationCity} ${click.travelType} ${click.subId}`.toLowerCase();
        if (!hay.includes(normalizedQuery)) return false;
      }
      return true;
    });
  }, [clickLogs, partnerFilter, travelTypeFilter, normalizedQuery]);

  const filteredPlannerEvents = useMemo(() => {
    return plannerEvents.filter((ev) => {
      if (plannerActionFilter !== 'all' && ev.action !== plannerActionFilter) return false;
      if (plannerStatusFilter !== 'all' && ev.status !== plannerStatusFilter) return false;
      if (normalizedQuery) {
        const hay = `${ev.destination} ${ev.origin} ${ev.budgetCategory} ${ev.companions} ${ev.action}`.toLowerCase();
        if (!hay.includes(normalizedQuery)) return false;
      }
      return true;
    });
  }, [plannerEvents, plannerActionFilter, plannerStatusFilter, normalizedQuery]);

  const filteredTraffic = useMemo(() => {
    return trafficLogs.filter((log) => {
      if (deviceFilter !== 'all' && log.device !== deviceFilter) return false;
      if (normalizedQuery) {
        const hay = `${log.city} ${log.country} ${log.source} ${log.path} ${log.referrer}`.toLowerCase();
        if (!hay.includes(normalizedQuery)) return false;
      }
      return true;
    });
  }, [trafficLogs, deviceFilter, normalizedQuery]);

  const copySummaryToClipboard = () => {
    const timeLabel =
      timeframe === '24h'
        ? 'Last 24 Hours'
        : timeframe === '7d'
        ? 'Last 7 Days'
        : timeframe === '30d'
        ? 'Last 30 Days'
        : 'All Time';
    const topDest = topRequestedDestinations[0]
      ? `${topRequestedDestinations[0].name} (${topRequestedDestinations[0].count} runs)`
      : 'N/A';
    const topLocation = sortedLocations[0]
      ? `${sortedLocations[0].city}, ${sortedLocations[0].country} (${sortedLocations[0].count} visits)`
      : 'N/A';

    const summaryText = `Aventtur Operations Report (${timeLabel})
----------------------------------------
Outbound Partner Clicks: ${totalClicks}
AI Planner Runs: ${totalPlannerRuns} (${plannerSuccessRate ?? 'N/A'}% success)
Consented Visits: ${totalTraffic}
Click-to-Visit Ratio: ${clickRate.toFixed(1)}%
Unique Destinations: ${uniqueDestinationsCount}

Top Requested Destination: ${topDest}
Top Visitor Location: ${topLocation}
Generated: ${new Date().toLocaleString()}`;

    navigator.clipboard.writeText(summaryText);
    showToast('Operations summary copied to clipboard.');
  };

  const handlePartnerRowClick = (brand: string) => {
    setActiveTab('clicks');
    setPartnerFilter((prev) => (prev === brand ? 'all' : brand));
  };

  if (authChecking) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 font-sans">
        <div className="text-center space-y-3">
          <div className="w-9 h-9 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-mono text-slate-500">Verifying administrator credentials...</p>
        </div>
      </div>
    );
  }

  if (!isAdminAuthorized) {
    return (
      <div
        className="min-h-screen bg-slate-50 text-slate-900 flex items-center justify-center p-4 font-sans"
        id="admin-login-viewport"
      >
        <div className="max-w-md w-full bg-white border border-slate-200 p-8 rounded-2xl space-y-6">
          <div className="flex flex-col items-center text-center space-y-3">
            <Link href="/" aria-label="Aventtur home">
              <AventurLogo onlyIcon={true} size="lg" />
            </Link>
            <div className="space-y-1">
              <h1 className="text-2xl font-display font-bold tracking-tight text-slate-950">
                Aventtur Operations
              </h1>
              <p className="text-sm text-slate-500">
                Sign in with an authorized administrator account
              </p>
            </div>
          </div>

          {authError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs"
              id="admin-auth-error"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
              <span className="font-medium leading-relaxed">{authError}</span>
            </div>
          )}

          {firebaseUser ? (
            <div className="space-y-3">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600">
                Signed in as <strong className="text-slate-900">{firebaseUser.email}</strong>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm rounded-xl transition cursor-pointer flex items-center justify-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out &amp; Switch Account</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <button
                id="btn-admin-login-submit"
                type="button"
                disabled={isSigningIn}
                onClick={handleGoogleAdminSignIn}
                className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold text-sm rounded-xl transition cursor-pointer flex items-center justify-center gap-2"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{isSigningIn ? 'Signing in...' : 'Sign In with Google'}</span>
                <ChevronRight className="w-4 h-4" />
              </button>

              {(isEmbeddedFrame || popupBlocked) && (
                <a
                  href="/admin"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs rounded-xl transition flex items-center justify-center gap-2 border border-slate-200"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Popup blocked? Open Admin in New Tab</span>
                </a>
              )}
            </div>
          )}

          <p className="text-center text-xs text-slate-500 leading-relaxed">
            Access is enforced by Firebase Auth and Firestore security rules. If you already signed in on the{' '}
            <Link href="/" className="text-blue-600 hover:underline font-medium">
              home page
            </Link>{' '}
            with your admin account, refresh this page.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans" id="admin-dashboard-viewport">
      {/* Single-Row Top Bar Contract */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/"
              aria-label="Aventtur home"
              className="flex items-center gap-2.5 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-lg"
            >
              <AventurLogo onlyIcon={true} size="sm" />
              <span className="font-display font-bold text-base tracking-tight text-slate-950 whitespace-nowrap">
                Aventtur
              </span>
            </Link>
            <span className="text-slate-300 select-none" aria-hidden="true">/</span>
            <h1 className="font-display font-semibold text-sm text-slate-600 whitespace-nowrap">
              Operations Console
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setIsAutoRefresh((prev) => !prev)}
              aria-pressed={isAutoRefresh}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer inline-flex items-center gap-2 whitespace-nowrap shrink-0 ${
                isAutoRefresh
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
              title="Toggle 60-second background polling"
            >
              {isAutoRefresh && <span className="w-2 h-2 rounded-full bg-emerald-600" />}
              <span>{isAutoRefresh ? 'Live (60s)' : 'Live: Off'}</span>
            </button>

            <button
              id="btn-admin-refresh"
              type="button"
              onClick={() => fetchData()}
              disabled={loading}
              className="px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 rounded-lg border border-slate-200 cursor-pointer disabled:opacity-50 transition inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0"
            >
              <RotateCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>{loading ? 'Refreshing...' : 'Refresh'}</span>
            </button>

            <span className="hidden md:inline text-xs text-slate-500 truncate max-w-[200px]">
              {firebaseUser?.email}
            </span>

            <button
              id="btn-admin-logout"
              type="button"
              onClick={handleLogout}
              className="px-3 py-1.5 bg-white hover:bg-red-50 text-slate-700 hover:text-red-700 rounded-lg border border-slate-200 hover:border-red-200 cursor-pointer transition inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Alert & Status Banners */}
        {dashboardError && (
          <div
            role="alert"
            id="admin-error-banner"
            className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-xl flex items-center justify-between gap-3 text-sm"
          >
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              <span className="font-medium">{dashboardError}</span>
            </div>
            <button
              type="button"
              onClick={() => setDashboardError('')}
              aria-label="Dismiss error"
              className="p-1 text-red-600 hover:text-red-800 rounded cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {successMsg && (
          <div
            role="status"
            id="admin-alert-banner"
            className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl flex items-center justify-between gap-3 text-sm"
          >
            <div className="flex items-center gap-2.5">
              <Check className="w-4 h-4 shrink-0 text-emerald-600" />
              <span className="font-medium">{successMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setSuccessMsg('')}
              aria-label="Dismiss notification"
              className="p-1 text-emerald-600 hover:text-emerald-800 rounded cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Workspace Switch: Analytics & Telemetry vs. Blog CMS vs. Seasonal Hubs */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl self-start">
            <button
              id="btn-admin-workspace-analytics"
              type="button"
              onClick={() => setWorkspaceMode('analytics')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                workspaceMode === 'analytics'
                  ? 'bg-slate-950 text-white'
                  : 'text-slate-600 hover:text-slate-950 hover:bg-slate-50'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Analytics &amp; Telemetry</span>
            </button>

            <button
              id="btn-admin-workspace-blog"
              type="button"
              onClick={() => setWorkspaceMode('blog')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                workspaceMode === 'blog'
                  ? 'bg-slate-950 text-white'
                  : 'text-slate-600 hover:text-slate-950 hover:bg-slate-50'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Blog CMS</span>
            </button>

            <button
              id="btn-admin-workspace-seasons"
              type="button"
              onClick={() => setWorkspaceMode('seasons')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                workspaceMode === 'seasons'
                  ? 'bg-slate-950 text-white'
                  : 'text-slate-600 hover:text-slate-950 hover:bg-slate-50'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Seasonal Hubs</span>
            </button>
          </div>

          <div className="flex items-center gap-4 self-start sm:self-auto">
            <Link
              href="/seasons"
              target="_blank"
              className="text-xs font-medium text-blue-600 hover:underline inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>Open Seasonal Hubs</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/blog"
              target="_blank"
              className="text-xs font-medium text-blue-600 hover:underline inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>Open Public Blog</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {workspaceMode === 'blog' ? (
          <AdminBlogCMS
            onNotifySuccess={(msg) => {
              setDashboardError('');
              setSuccessMsg(msg);
            }}
            onNotifyError={(msg) => {
              setSuccessMsg('');
              setDashboardError(msg);
            }}
          />
        ) : workspaceMode === 'seasons' ? (
          <AdminSeasonalCMS
            onNotifySuccess={(msg) => {
              setDashboardError('');
              setSuccessMsg(msg);
            }}
            onNotifyError={(msg) => {
              setSuccessMsg('');
              setDashboardError(msg);
            }}
          />
        ) : (
        <>
        {/* Unified Timeframe & Export Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="inline-flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl self-start">
            {(['24h', '7d', '30d', 'all'] as const).map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => setTimeframe(tf)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                  timeframe === tf
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:text-slate-950 hover:bg-slate-50'
                }`}
              >
                {tf === '24h' ? '24 Hours' : tf === '7d' ? '7 Days' : tf === '30d' ? '30 Days' : 'All Time'}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={copySummaryToClipboard}
              className="px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg transition cursor-pointer inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0"
            >
              <Copy className="w-3.5 h-3.5 text-slate-500" />
              <span>Copy Summary</span>
            </button>

            <button
              type="button"
              onClick={exportClicksCSV}
              className="px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg transition cursor-pointer inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5 text-emerald-600" />
              <span>Clicks CSV</span>
            </button>

            <button
              type="button"
              onClick={exportPlannerCSV}
              className="px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg transition cursor-pointer inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5 text-blue-600" />
              <span>Planner CSV</span>
            </button>

            <button
              type="button"
              onClick={exportTrafficCSV}
              className="px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg transition cursor-pointer inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              <span>Traffic CSV</span>
            </button>
          </div>
        </div>

        {/* 4-Column KPI Strip */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" id="kpi-metrics-grid">
          <div className="bg-white border border-slate-200 p-5 rounded-xl">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Outbound Partner Clicks</span>
              <MousePointer className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="mt-2.5 text-2xl font-display font-bold font-mono tabular-nums text-slate-950">
              {totalClicks}
            </div>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              {uniqueDestinationsCount} unique destinations active
            </p>
          </div>

          <div className="bg-white border border-slate-200 p-5 rounded-xl">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>AI Planner Runs</span>
              <Cpu className="w-4 h-4 text-blue-600" />
            </div>
            <div className="mt-2.5 text-2xl font-display font-bold font-mono tabular-nums text-slate-950">
              {totalPlannerRuns}
            </div>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              {plannerSuccessRate !== null ? `${plannerSuccessRate}% success rate` : 'No AI runs recorded yet'}
            </p>
          </div>

          <div className="bg-white border border-slate-200 p-5 rounded-xl">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Consented Visits</span>
              <Users className="w-4 h-4 text-slate-500" />
            </div>
            <div className="mt-2.5 text-2xl font-display font-bold font-mono tabular-nums text-slate-950">
              {totalTraffic}
            </div>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              {clickRate.toFixed(1)}% click-to-visit ratio
            </p>
          </div>

          <div className="bg-white border border-slate-200 p-5 rounded-xl">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Avg AI Response Time</span>
              <Clock className="w-4 h-4 text-amber-600" />
            </div>
            <div className="mt-2.5 text-2xl font-display font-bold font-mono tabular-nums text-slate-950">
              {avgLatencyMs > 0 ? `${(avgLatencyMs / 1000).toFixed(1)}s` : '—'}
            </div>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              {plannerErrorCount} errors · {plannerRateLimitedCount} rate-limited
            </p>
          </div>
        </section>

        {/* Activity Timeline Chart */}
        <section className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-display font-bold text-slate-950">
                Activity Over Time
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {timeframe === '24h'
                  ? '2-hour buckets across the last 24 hours'
                  : timeframe === '7d'
                  ? 'Daily volume over the last 7 days'
                  : 'Daily volume over the last 14 days'}
              </p>
            </div>

            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-blue-600" />
                AI Runs
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600" />
                Outbound Clicks
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-slate-300" />
                Visits
              </span>
            </div>
          </div>

          {!hasAnyChartData ? (
            <div className="h-44 flex flex-col items-center justify-center text-center text-xs text-slate-500 space-y-1">
              <Activity className="w-5 h-5 text-slate-400" />
              <p>No activity recorded inside this time window yet.</p>
            </div>
          ) : (
            <div className="pt-5">
              <div className="relative h-44 flex items-end gap-1.5 sm:gap-2.5">
                {activitySeries.map((bucket, idx) => {
                  const plannerH = Math.max(bucket.planner > 0 ? 6 : 0, (bucket.planner / maxBucketVal) * 100);
                  const clicksH = Math.max(bucket.clicks > 0 ? 6 : 0, (bucket.clicks / maxBucketVal) * 100);
                  const trafficH = Math.max(bucket.traffic > 0 ? 6 : 0, (bucket.traffic / maxBucketVal) * 100);
                  const isHovered = hoveredBucketIndex === idx;

                  return (
                    <div
                      key={bucket.key}
                      onMouseEnter={() => setHoveredBucketIndex(idx)}
                      onMouseLeave={() => setHoveredBucketIndex(null)}
                      className="flex-1 h-full flex flex-col justify-end items-center group relative"
                    >
                      {isHovered && (
                        <div className="absolute -top-2 -translate-y-full z-20 bg-slate-900 text-white text-xs rounded-lg px-2.5 py-1.5 whitespace-nowrap pointer-events-none font-mono tabular-nums">
                          <div className="font-sans font-semibold mb-0.5">{bucket.label}</div>
                          <div>AI: {bucket.planner} · Clicks: {bucket.clicks} · Visits: {bucket.traffic}</div>
                        </div>
                      )}

                      <div className="w-full h-36 flex items-end justify-center gap-0.5 px-0.5 rounded-t transition-colors group-hover:bg-slate-50">
                        <div
                          className="flex-1 max-w-[10px] bg-blue-600 rounded-t-xs transition-all duration-300"
                          style={{ height: `${plannerH}%` }}
                        />
                        <div
                          className="flex-1 max-w-[10px] bg-emerald-600 rounded-t-xs transition-all duration-300"
                          style={{ height: `${clicksH}%` }}
                        />
                        <div
                          className="flex-1 max-w-[10px] bg-slate-300 rounded-t-xs transition-all duration-300"
                          style={{ height: `${trafficH}%` }}
                        />
                      </div>

                      <span className="mt-2 text-[11px] font-mono tabular-nums text-slate-500 truncate max-w-full">
                        {bucket.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Planner Demand & Partner Performance */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* AI Planner Demand & Reliability */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-sm font-display font-bold text-slate-950">
                Planner Demand &amp; AI Health
              </h2>
              <span className="text-xs text-slate-500 tabular-nums">
                {totalPlannerRuns} total calls
              </span>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-semibold text-slate-600">Top Requested Destinations</h3>
              {topRequestedDestinations.length === 0 ? (
                <p className="text-xs text-slate-500 py-2">
                  No specific city searches recorded in this window yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {topRequestedDestinations.map((dest) => (
                    <div key={dest.name} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-800 truncate">{dest.name}</span>
                        <span className="font-mono tabular-nums text-slate-500">{dest.count} runs</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-600 rounded-full" style={{ width: `${dest.pct}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {budgetBreakdown.length > 0 && (
              <div className="pt-4 border-t border-slate-100 space-y-2">
                <h3 className="text-xs font-semibold text-slate-600">Budget Tier Mix</h3>
                <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-slate-700 tabular-nums">
                  {budgetBreakdown.map((b) => (
                    <span key={b.label}>
                      <strong className="font-semibold">{b.label}</strong> · {b.pct.toFixed(0)}% ({b.count})
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-slate-100">
              <h3 className="text-xs font-semibold text-slate-600 mb-2">Endpoint Reliability</h3>
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-slate-500 border-b border-slate-100">
                    <th className="py-2 text-left font-medium">Endpoint</th>
                    <th className="py-2 text-right font-medium">Calls</th>
                    <th className="py-2 text-right font-medium">Errors</th>
                    <th className="py-2 text-right font-medium">Avg Latency</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {endpointHealth.map((ep) => (
                    <tr key={ep.action}>
                      <td className="py-2 font-medium text-slate-800">{ep.label}</td>
                      <td className="py-2 text-right font-mono text-slate-700">{ep.total}</td>
                      <td
                        className={`py-2 text-right font-mono ${
                          ep.errors > 0 ? 'text-red-600 font-semibold' : 'text-slate-500'
                        }`}
                      >
                        {ep.errors}
                      </td>
                      <td className="py-2 text-right font-mono text-slate-500">
                        {ep.avgMs > 0 ? `${ep.avgMs} ms` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Partner Network & Category Breakdown */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-sm font-display font-bold text-slate-950">
                Partner Link Clicks
              </h2>
              <span className="text-xs text-slate-500">
                Click row to filter logs
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-slate-500 border-b border-slate-100">
                    <th className="py-2 text-left font-medium">Partner</th>
                    <th className="py-2 text-left font-medium w-36 hidden sm:table-cell">Distribution</th>
                    <th className="py-2 text-right font-medium">Clicks</th>
                    <th className="py-2 text-right font-medium">Share</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {programPerformanceList.map((prog) => {
                    const isSelected = partnerFilter === prog.brand;
                    return (
                      <tr
                        key={prog.brand}
                        onClick={() => handlePartnerRowClick(prog.brand)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-2.5 font-semibold text-slate-800">{prog.brand}</td>
                        <td className="py-2.5 hidden sm:table-cell">
                          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-emerald-600 rounded-full"
                              style={{ width: `${prog.share}%` }}
                            />
                          </div>
                        </td>
                        <td className="py-2.5 text-right font-mono text-slate-800">{prog.clicks}</td>
                        <td className="py-2.5 text-right font-mono text-slate-500">{prog.share.toFixed(1)}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="pt-4 border-t border-slate-100 space-y-2.5">
              <h3 className="text-xs font-semibold text-slate-600">Clicks by Travel Category</h3>
              {travelTypeBreakdown.length === 0 ? (
                <p className="text-xs text-slate-500">No outbound clicks recorded in this window.</p>
              ) : (
                <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-slate-700 tabular-nums">
                  {travelTypeBreakdown.map((item) => (
                    <span key={item.label}>
                      <strong className="font-semibold">{item.label}</strong> · {item.count} ({item.share.toFixed(0)}%)
                    </span>
                  ))}
                </div>
              )}
              <p className="text-xs text-slate-500">
                Confirmed bookings and payouts are reconciled in Travelpayouts.
              </p>
            </div>
          </section>
        </div>

        {/* Audience Breakdown: Channels, Devices, Geography */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-sm font-display font-bold text-slate-950">Entry Channels</h2>
              <Globe className="w-4 h-4 text-slate-400" />
            </div>

            {sortedSources.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No consented visits logged yet.</p>
            ) : (
              <div className="space-y-3">
                {sortedSources.map((item) => (
                  <div key={item.source} className="space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="font-medium text-slate-800 truncate">{item.source}</span>
                      <span className="font-mono tabular-nums text-slate-500">
                        {item.count} ({item.percentage.toFixed(0)}%)
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-blue-600 rounded-full" style={{ width: `${item.percentage}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-sm font-display font-bold text-slate-950">Device Mix</h2>
              <Laptop className="w-4 h-4 text-slate-400" />
            </div>

            {deviceList.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No device metrics recorded yet.</p>
            ) : (
              <div className="space-y-4">
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden flex">
                  {deviceList.map((item) => {
                    const color = DEVICE_COLORS[item.device]?.bar || 'bg-slate-400';
                    return (
                      <div
                        key={item.device}
                        className={`${color} h-full`}
                        style={{ width: `${item.percentage}%` }}
                        title={`${item.device}: ${item.percentage.toFixed(1)}%`}
                      />
                    );
                  })}
                </div>

                <div className="grid grid-cols-[repeat(auto-fit,minmax(92px,1fr))] gap-2.5">
                  {deviceList.map((item) => {
                    const dot = DEVICE_COLORS[item.device]?.dot || 'bg-slate-400';
                    return (
                      <div key={item.device} className="p-2.5 bg-slate-50 rounded-lg space-y-1">
                        <div className="flex items-center gap-1.5 text-xs text-slate-600 font-medium">
                          <span className={`w-2 h-2 rounded-full ${dot}`} />
                          <span>{item.device}</span>
                        </div>
                        <div className="flex items-center gap-1.5 font-mono tabular-nums text-sm font-bold text-slate-900">
                          {item.device === 'Desktop' && <Laptop className="w-3.5 h-3.5 text-slate-500" />}
                          {item.device === 'Mobile' && <Smartphone className="w-3.5 h-3.5 text-slate-500" />}
                          {item.device === 'Tablet' && <Tablet className="w-3.5 h-3.5 text-slate-500" />}
                          <span>{item.percentage.toFixed(0)}%</span>
                        </div>
                        <div className="text-xs font-mono tabular-nums text-slate-500">
                          {item.count} visits
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-sm font-display font-bold text-slate-950">Top Visitor Locations</h2>
              <MapPin className="w-4 h-4 text-slate-400" />
            </div>

            {sortedLocations.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No visitor location history yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {sortedLocations.map((loc, idx) => (
                  <div
                    key={`${loc.city}-${loc.code}-${idx}`}
                    className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-base leading-none shrink-0">{getFlagEmoji(loc.code)}</span>
                      <div className="min-w-0">
                        <span className="font-semibold text-slate-800 block truncate">{loc.city}</span>
                        <span className="text-slate-500 block truncate">{loc.country}</span>
                      </div>
                    </div>
                    <span className="font-mono tabular-nums font-semibold text-slate-700 shrink-0">
                      {loc.count} visits
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* High-Density Searchable Event Log Table */}
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-slate-50/50">
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg self-start overflow-x-auto max-w-full">
              <button
                id="btn-admin-tab-clicks"
                type="button"
                onClick={() => setActiveTab('clicks')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
                  activeTab === 'clicks'
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                Outbound Clicks ({filteredClicks.length})
              </button>

              <button
                id="btn-admin-tab-planner"
                type="button"
                onClick={() => setActiveTab('planner')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
                  activeTab === 'planner'
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                AI Planner Runs ({filteredPlannerEvents.length})
              </button>

              <button
                id="btn-admin-tab-traffic"
                type="button"
                onClick={() => setActiveTab('traffic')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
                  activeTab === 'traffic'
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                Consented Visits ({filteredTraffic.length})
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search destination, city, partner..."
                  aria-label="Search event logs"
                  className="pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 w-56 sm:w-64"
                />
              </div>

              {activeTab === 'clicks' && (
                <>
                  <select
                    value={partnerFilter}
                    onChange={(e) => setPartnerFilter(e.target.value)}
                    aria-label="Filter by partner"
                    className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="all">All Partners</option>
                    <option value="Booking.com">Booking.com</option>
                    <option value="Viator">Viator</option>
                    <option value="Tripadvisor">Tripadvisor</option>
                    <option value="Google Flights">Google Flights</option>
                    <option value="Yelp">Yelp</option>
                  </select>
                  <select
                    value={travelTypeFilter}
                    onChange={(e) => setTravelTypeFilter(e.target.value)}
                    aria-label="Filter by category"
                    className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="all">All Categories</option>
                    <option value="hotel">Hotel</option>
                    <option value="flight">Flight</option>
                    <option value="guide">Guide</option>
                    <option value="activity">Activity</option>
                  </select>
                </>
              )}

              {activeTab === 'planner' && (
                <>
                  <select
                    value={plannerActionFilter}
                    onChange={(e) => setPlannerActionFilter(e.target.value)}
                    aria-label="Filter by endpoint action"
                    className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="all">All Endpoints</option>
                    <option value="find_destinations">Find Destinations</option>
                    <option value="generate_itinerary">Generate Itinerary</option>
                    <option value="remix_day">Remix Day</option>
                  </select>
                  <select
                    value={plannerStatusFilter}
                    onChange={(e) => setPlannerStatusFilter(e.target.value)}
                    aria-label="Filter by run status"
                    className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="all">All Statuses</option>
                    <option value="success">Success</option>
                    <option value="error">Error</option>
                    <option value="rate_limited">Rate Limited</option>
                  </select>
                </>
              )}

              {activeTab === 'traffic' && (
                <select
                  value={deviceFilter}
                  onChange={(e) => setDeviceFilter(e.target.value)}
                  aria-label="Filter by device"
                  className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="all">All Devices</option>
                  <option value="Desktop">Desktop</option>
                  <option value="Mobile">Mobile</option>
                  <option value="Tablet">Tablet</option>
                </select>
              )}
            </div>
          </div>

          <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
            {loading && !hasLoadedOnce ? (
              <div className="p-4 space-y-2.5">
                {[0, 1, 2, 3].map((row) => (
                  <div key={row} className="h-10 bg-slate-100 rounded-lg animate-pulse" />
                ))}
              </div>
            ) : activeTab === 'clicks' ? (
              filteredClicks.length === 0 ? (
                <div className="py-12 px-4 text-center space-y-2">
                  <p className="text-sm font-medium text-slate-700">No matching outbound clicks</p>
                  <p className="text-xs text-slate-500">
                    Outbound Booking.com, Viator, Tripadvisor, and Google Flights clicks appear here.
                  </p>
                  {(partnerFilter !== 'all' || travelTypeFilter !== 'all' || searchQuery) && (
                    <button
                      type="button"
                      onClick={() => {
                        setPartnerFilter('all');
                        setTravelTypeFilter('all');
                        setSearchQuery('');
                      }}
                      className="mt-2 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium cursor-pointer"
                    >
                      Clear Filters
                    </button>
                  )}
                </div>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 sticky top-0">
                    <tr>
                      <th className="py-2.5 px-4 font-medium">Partner</th>
                      <th className="py-2.5 px-4 font-medium">Category</th>
                      <th className="py-2.5 px-4 font-medium">Destination</th>
                      <th className="py-2.5 px-4 font-medium hidden md:table-cell">Sub ID</th>
                      <th className="py-2.5 px-4 font-medium text-right">Date &amp; Time</th>
                      <th className="py-2.5 px-4 font-medium text-right">Target</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredClicks.map((click) => (
                      <tr key={click.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-2.5 px-4 font-semibold text-slate-900 whitespace-nowrap">
                          {click.brand}
                        </td>
                        <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">
                          {formatTravelType(click.travelType)}
                        </td>
                        <td className="py-2.5 px-4 font-medium text-slate-800 whitespace-nowrap">
                          {click.destinationCity}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-slate-500 truncate max-w-[220px] hidden md:table-cell">
                          {click.subId}
                        </td>
                        <td className="py-2.5 px-4 font-mono tabular-nums text-slate-500 text-right whitespace-nowrap">
                          {formatDateTime(click.timestamp)}
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap">
                          <a
                            href={click.dest}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-700 font-medium"
                            title="Open target URL"
                          >
                            <span>Open</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )
            ) : activeTab === 'planner' ? (
              filteredPlannerEvents.length === 0 ? (
                <div className="py-12 px-4 text-center space-y-2">
                  <p className="text-sm font-medium text-slate-700">No AI planner runs logged yet</p>
                  <p className="text-xs text-slate-500">
                    Destination searches, itinerary generations, and day remixes will appear here automatically.
                  </p>
                </div>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 sticky top-0">
                    <tr>
                      <th className="py-2.5 px-4 font-medium">Endpoint</th>
                      <th className="py-2.5 px-4 font-medium">Destination</th>
                      <th className="py-2.5 px-4 font-medium hidden sm:table-cell">Profile</th>
                      <th className="py-2.5 px-4 font-medium">Status</th>
                      <th className="py-2.5 px-4 font-medium text-right">Latency</th>
                      <th className="py-2.5 px-4 font-medium text-right">Date &amp; Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {filteredPlannerEvents.map((ev) => (
                      <tr key={ev.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-2.5 px-4 font-semibold text-slate-900 whitespace-nowrap">
                          {formatActionLabel(ev.action)}
                        </td>
                        <td className="py-2.5 px-4 text-slate-800 font-medium whitespace-nowrap">
                          {ev.destination}
                        </td>
                        <td className="py-2.5 px-4 text-slate-500 whitespace-nowrap hidden sm:table-cell">
                          {ev.origin} · {ev.budgetCategory} · {ev.companions} · {ev.durationDays}d
                        </td>
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          <span
                            className={`font-medium ${
                              ev.status === 'success'
                                ? 'text-emerald-700'
                                : ev.status === 'rate_limited'
                                ? 'text-amber-700'
                                : 'text-red-700'
                            }`}
                          >
                            {ev.status === 'success'
                              ? 'Success'
                              : ev.status === 'rate_limited'
                              ? 'Rate Limited'
                              : 'Error'}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono text-slate-600 whitespace-nowrap">
                          {ev.latencyMs} ms
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono text-slate-500 whitespace-nowrap">
                          {formatDateTime(ev.timestamp)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )
            ) : filteredTraffic.length === 0 ? (
              <div className="py-12 px-4 text-center space-y-2">
                <p className="text-sm font-medium text-slate-700">No consented visits logged yet</p>
                <p className="text-xs text-slate-500">
                  Visits are recorded only after a visitor accepts analytics consent.
                </p>
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 sticky top-0">
                  <tr>
                    <th className="py-2.5 px-4 font-medium">Location</th>
                    <th className="py-2.5 px-4 font-medium">Channel</th>
                    <th className="py-2.5 px-4 font-medium">Device</th>
                    <th className="py-2.5 px-4 font-medium hidden md:table-cell">Path</th>
                    <th className="py-2.5 px-4 font-medium text-right">Date &amp; Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {filteredTraffic.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-2.5 px-4 font-medium text-slate-900 whitespace-nowrap">
                        <span className="mr-1.5">{getFlagEmoji(log.countryCode)}</span>
                        {log.city || 'Unknown'}, {log.country || 'Unknown'}
                      </td>
                      <td className="py-2.5 px-4 text-slate-700 whitespace-nowrap">
                        {log.source || 'Direct'}
                      </td>
                      <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">
                        {log.device || 'Desktop'}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-slate-600 whitespace-nowrap hidden md:table-cell">
                        {log.path}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-slate-500 whitespace-nowrap">
                        {formatDateTime(log.timestamp)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>

        {/* Safe Log Maintenance Bar */}
        <section className="bg-white border border-slate-200 p-5 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-display font-bold text-slate-950">Analytics Data Maintenance</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Permanently remove stored traffic, click, and AI planner telemetry from Firestore.
            </p>
          </div>
          <button
            id="btn-admin-clear"
            type="button"
            onClick={() => setIsClearModalOpen(true)}
            disabled={actionLoading || loading}
            className="px-4 py-2 bg-white hover:bg-red-50 text-red-700 rounded-lg border border-red-200 transition disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer font-semibold text-xs whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Analytics Logs</span>
          </button>
        </section>
        </>
        )}
      </main>

      {/* In-App Confirmation Modal for Destructive Log Purge */}
      {isClearModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="clear-logs-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-red-50 rounded-lg text-red-600 shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 id="clear-logs-modal-title" className="text-base font-display font-bold text-slate-950">
                  Clear all Firestore analytics logs?
                </h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  This permanently deletes all records across <code className="font-mono">affiliate_clicks</code>,{' '}
                  <code className="font-mono">planner_events</code>, and <code className="font-mono">traffic_logs</code>{' '}
                  (currently viewing {totalClicks} clicks, {totalPlannerRuns} AI runs, and {totalTraffic} visits). Saved user
                  trips in <code className="font-mono">plans</code> will not be affected.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => setIsClearModalOpen(false)}
                className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                id="btn-admin-clear-confirm"
                type="button"
                disabled={actionLoading}
                onClick={handleConfirmClear}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {actionLoading ? 'Clearing Logs...' : 'Confirm Delete Logs'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

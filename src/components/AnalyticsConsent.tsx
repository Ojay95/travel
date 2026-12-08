'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  getAnalyticsConsent,
  loadGa4Script,
  setAnalyticsConsent,
} from '@/src/lib/analytics';

export default function AnalyticsConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const existing = getAnalyticsConsent();
    if (existing === 'granted') {
      loadGa4Script();
      setVisible(false);
    } else if (existing === null) {
      setVisible(true);
    }
  }, []);

  if (!visible) return null;

  return (
    <aside
      aria-label="Analytics cookie consent"
      className="fixed bottom-4 right-4 left-4 sm:left-auto sm:max-w-md z-50 bg-slate-900 text-slate-200 border border-slate-700 rounded-2xl shadow-2xl p-4 text-xs flex flex-col gap-3"
    >
      <p className="leading-relaxed text-slate-300">
        Aventtur uses optional Google Analytics cookies to understand feature usage. Analytics only loads if you accept.{' '}
        <Link href="/privacy" className="text-blue-400 hover:underline font-medium">
          Privacy Policy
        </Link>
      </p>
      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => {
            setAnalyticsConsent('denied');
            setVisible(false);
          }}
          className="px-3 py-1.5 rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-800 transition cursor-pointer font-semibold"
        >
          Decline
        </button>
        <button
          type="button"
          onClick={() => {
            setAnalyticsConsent('granted');
            setVisible(false);
          }}
          className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition cursor-pointer font-semibold"
        >
          Accept Analytics
        </button>
      </div>
    </aside>
  );
}

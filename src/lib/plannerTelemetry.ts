import { db } from './firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

export type PlannerAction = 'find_destinations' | 'generate_itinerary' | 'remix_day';
export type PlannerStatus = 'success' | 'error' | 'rate_limited';

export interface PlannerTelemetryInput {
  action: PlannerAction;
  status: PlannerStatus;
  destination?: unknown;
  origin?: unknown;
  budgetCategory?: unknown;
  companions?: unknown;
  durationDays?: unknown;
  latencyMs: number;
}

function clampNonEmpty(val: unknown, maxLen: number, fallback: string): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim().slice(0, maxLen);
  return trimmed.length > 0 ? trimmed : fallback;
}

/**
 * Records anonymized AI planner demand & endpoint reliability telemetry
 * without blocking API responses or storing user PII.
 */
export function recordPlannerTelemetry(input: PlannerTelemetryInput): void {
  try {
    const durationNum = Math.round(Number(input.durationDays));
    const safeDuration =
      Number.isFinite(durationNum) && durationNum >= 1 && durationNum <= 30
        ? durationNum
        : 5;

    const latencyNum = Math.round(Number(input.latencyMs));
    const safeLatency =
      Number.isFinite(latencyNum) && latencyNum >= 0
        ? Math.min(600000, latencyNum)
        : 0;

    const payload = {
      action: input.action,
      status: input.status,
      destination: clampNonEmpty(input.destination, 128, 'AI Discovery'),
      origin: clampNonEmpty(input.origin, 128, 'Unspecified'),
      budgetCategory: clampNonEmpty(input.budgetCategory, 32, 'Unspecified'),
      companions: clampNonEmpty(input.companions, 32, 'Unspecified'),
      durationDays: safeDuration,
      latencyMs: safeLatency,
      timestamp: serverTimestamp(),
    };

    const eventsRef = collection(db, 'planner_events');
    addDoc(eventsRef, payload).catch((err) => {
      console.warn('[Planner Telemetry] Non-blocking write skipped:', err);
    });
  } catch (err) {
    console.warn('[Planner Telemetry] Failed to queue event:', err);
  }
}

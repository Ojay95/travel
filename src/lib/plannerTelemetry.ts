import { createFirestoreDocumentWithServerTimestamp } from './firestoreRestServer';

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
 * Records anonymized AI planner demand & endpoint reliability telemetry via
 * stateless Firestore REST commit without blocking API responses or storing user PII.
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

    void createFirestoreDocumentWithServerTimestamp(
      'planner_events',
      {
        action: { stringValue: input.action },
        status: { stringValue: input.status },
        destination: { stringValue: clampNonEmpty(input.destination, 128, 'AI Discovery') },
        origin: { stringValue: clampNonEmpty(input.origin, 128, 'Unspecified') },
        budgetCategory: { stringValue: clampNonEmpty(input.budgetCategory, 32, 'Unspecified') },
        companions: { stringValue: clampNonEmpty(input.companions, 32, 'Unspecified') },
        durationDays: { integerValue: String(safeDuration) },
        latencyMs: { integerValue: String(safeLatency) },
      },
      'pln'
    );
  } catch (err) {
    console.warn('[Planner Telemetry] Failed to queue event:', err);
  }
}

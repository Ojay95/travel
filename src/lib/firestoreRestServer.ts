import crypto from 'node:crypto';
import firebaseConfig from '@/firebase-applet-config.json';

const PROJECT_ID = firebaseConfig.projectId;
const DATABASE_ID =
  (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId || '(default)';
const API_KEY = firebaseConfig.apiKey;

export type FirestoreRestValue =
  | { stringValue: string }
  | { integerValue: string }
  | { doubleValue: number }
  | { booleanValue: boolean };

/**
 * Creates a document via the stateless Firestore v1 REST `documents:commit` endpoint
 * with a server-evaluated `timestamp` (`REQUEST_TIME`), avoiding Node.js gRPC streams
 * (`GrpcConnection`) in Next.js API routes.
 */
export async function createFirestoreDocumentWithServerTimestamp(
  collectionId: string,
  fields: Record<string, FirestoreRestValue>,
  idPrefix = 'doc'
): Promise<boolean> {
  if (!PROJECT_ID || !API_KEY) {
    return false;
  }

  const safePrefix = idPrefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'doc';
  const docId = `${safePrefix}_${Date.now()}_${crypto.randomBytes(6).toString('hex')}`;
  const docPath = `projects/${PROJECT_ID}/databases/${DATABASE_ID}/documents/${collectionId}/${docId}`;
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    PROJECT_ID
  )}/databases/${encodeURIComponent(DATABASE_ID)}/documents:commit?key=${encodeURIComponent(API_KEY)}`;

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(4000),
      body: JSON.stringify({
        writes: [
          {
            update: {
              name: docPath,
              fields,
            },
            updateTransforms: [
              {
                fieldPath: 'timestamp',
                setToServerValue: 'REQUEST_TIME',
              },
            ],
            currentDocument: {
              exists: false,
            },
          },
        ],
      }),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      console.warn(
        `[Firestore REST] Write to ${collectionId} returned ${res.status}:`,
        text.slice(0, 300)
      );
      return false;
    }

    return true;
  } catch (err) {
    console.warn(`[Firestore REST] Write to ${collectionId} skipped:`, err);
    return false;
  }
}

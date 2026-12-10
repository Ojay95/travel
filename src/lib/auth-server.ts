import { NextRequest } from "next/server";
import firebaseConfig from "@/firebase-applet-config.json";

/**
 * Verify a Firebase ID Token passed in the Authorization header.
 * Returns the verified user's email if valid, or null if invalid or unauthenticated.
 */
export async function verifyUserToken(req: NextRequest): Promise<string | null> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }
  const token = authHeader.substring(7).trim();
  if (!token) {
    return null;
  }

  try {
    const firebaseApiKey = firebaseConfig.apiKey;
    const verifyRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${firebaseApiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken: token }),
      }
    );
    if (!verifyRes.ok) {
      console.warn("[Auth Server] Token validation request rejected by Google ID Toolkit");
      return null;
    }
    const data = await verifyRes.json();
    if (data.users && data.users.length > 0) {
      return data.users[0].email?.toLowerCase() || null;
    }
  } catch (err) {
    console.error("[Auth Server] Failed to verify token:", err);
  }
  return null;
}

const BOOTSTRAP_ADMIN_EMAILS = new Set([
  "iamojay89@gmail.com",
  "aventtur26@gmail.com",
]);

/**
 * Verify that the incoming request carries a valid Firebase ID token belonging
 * to a verified administrator (bootstrap admin email or /admins/{uid} record).
 */
export async function verifyAdminToken(
  req: NextRequest
): Promise<{ uid: string; email: string } | null> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }
  const token = authHeader.substring(7).trim();
  if (!token) {
    return null;
  }

  try {
    const firebaseApiKey = firebaseConfig.apiKey;
    const verifyRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${firebaseApiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken: token }),
      }
    );
    if (!verifyRes.ok) {
      return null;
    }
    const data = await verifyRes.json();
    const user = data?.users?.[0];
    if (!user || !user.emailVerified || !user.localId || !user.email) {
      return null;
    }

    const normalizedEmail = String(user.email).toLowerCase();
    if (BOOTSTRAP_ADMIN_EMAILS.has(normalizedEmail)) {
      return { uid: String(user.localId), email: normalizedEmail };
    }

    const dbId = (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId || "(default)";
    const adminDocUrl = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${encodeURIComponent(dbId)}/documents/admins/${encodeURIComponent(user.localId)}?key=${firebaseApiKey}`;
    const adminRes = await fetch(adminDocUrl, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (adminRes.ok) {
      return { uid: String(user.localId), email: normalizedEmail };
    }
  } catch (err) {
    console.error("[Auth Server] Admin verification error:", err);
  }

  return null;
}


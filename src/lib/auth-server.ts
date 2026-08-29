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

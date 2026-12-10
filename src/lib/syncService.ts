import { db } from './db';
import { auth } from './firebase';
import { saveUserPlan, deleteUserPlan } from './firestoreService';

let isSyncing = false;

/**
 * Synchronize any local IndexedDB plan changes belonging to the signed-in user that are pending upload.
 */
export async function syncPlans(): Promise<void> {
  // Guard if offline, already syncing, server-side, or not signed in
  if (typeof window === 'undefined' || !navigator.onLine || isSyncing) {
    return;
  }

  const currentUser = auth.currentUser;
  if (!currentUser) {
    return;
  }

  const isPasswordProvider = currentUser.providerData?.some(
    (provider) => provider.providerId === 'password'
  );
  if (isPasswordProvider && !currentUser.emailVerified) {
    return;
  }

  isSyncing = true;

  try {
    const pendingPlans = await db.plans
      .where('syncStatus')
      .anyOf(['pending-save', 'pending-delete'])
      .toArray();

    // Only sync plans owned by the authenticated Firebase user (skip local-only 'guest' plans)
    const userPendingPlans = pendingPlans.filter(
      (plan) => plan.userId && plan.userId !== 'guest' && plan.userId === currentUser.uid
    );

    if (userPendingPlans.length === 0) {
      return;
    }

    for (const plan of userPendingPlans) {
      try {
        if (plan.syncStatus === 'pending-save') {
          await saveUserPlan(currentUser.uid, currentUser.email || plan.userEmail || '', plan);
          await db.plans.update(plan.id, {
            syncStatus: 'synced',
            localUpdatedAt: Date.now(),
          });
        } else if (plan.syncStatus === 'pending-delete') {
          await deleteUserPlan(plan.id);
          await db.plans.delete(plan.id);
        }
      } catch (err) {
        console.error(`[SyncService] Failed to sync plan "${plan.title || plan.id}":`, err);
      }
    }
  } catch (err) {
    console.error('[SyncService] Error in background sync loop:', err);
  } finally {
    isSyncing = false;
  }
}

// Bind to online connectivity event automatically
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    syncPlans().catch(console.error);
  });
}

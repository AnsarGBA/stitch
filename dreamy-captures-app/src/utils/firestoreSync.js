/**
 * Firestore Sync Utility
 * Handles syncing all app data (profile, settings, studio branding, notifications)
 * between localStorage (offline/fast) and Firestore (cross-device sync).
 */
import { db, isFirebaseConfigured } from './firebase';
import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';

// The single studio doc ID — all studio settings live under one document
const STUDIO_DOC_ID = 'studio_main';

/**
 * Syncs studio settings (profile, logo, brand tone, etc.) to Firestore.
 * Scoped to the specific user UID.
 */
export async function syncSettingsToCloud(uid) {
  if (!isFirebaseConfigured || !db || !uid) return;

  try {
    const settingsData = {
      profile: JSON.parse(localStorage.getItem('dreamy_profile') || 'null'),
      email: localStorage.getItem('dreamy_email'),
      secretKey: localStorage.getItem('dreamy_secret_key'),
      studioLogo: localStorage.getItem('dreamy_studio_logo'),
      brandTone: localStorage.getItem('dreamy_brand_tone'),
      updatedAt: Date.now(),
    };

    // Remove null/undefined values
    Object.keys(settingsData).forEach(key => {
      if (settingsData[key] === null || settingsData[key] === undefined) {
        delete settingsData[key];
      }
    });

    await setDoc(doc(db, 'users', uid, 'settings', 'main'), settingsData, { merge: true });
    console.log('[Dreamy Sync] Settings pushed to cloud ✓');
  } catch (e) {
    console.warn('[Dreamy Sync] Settings cloud push failed:', e.message);
  }
}

/**
 * Pulls studio settings from Firestore and saves to localStorage.
 * Scoped to the specific user UID.
 */
export async function pullSettingsFromCloud(uid) {
  if (!isFirebaseConfigured || !db || !uid) return false;

  try {
    const snap = await getDoc(doc(db, 'users', uid, 'settings', 'main'));
    if (snap.exists()) {
      const data = snap.data();

      if (data.profile) localStorage.setItem('dreamy_profile', JSON.stringify(data.profile));
      if (data.email) localStorage.setItem('dreamy_email', data.email);
      if (data.secretKey) localStorage.setItem('dreamy_secret_key', data.secretKey);
      if (data.studioLogo) localStorage.setItem('dreamy_studio_logo', data.studioLogo);
      if (data.brandTone) localStorage.setItem('dreamy_brand_tone', data.brandTone);

      console.log('[Dreamy Sync] Settings pulled from cloud ✓');
      return true;
    } else {
      // Cloud is empty for this user. If we have local data, push it up.
      console.log('[Dreamy Sync] Cloud settings empty. Syncing local to cloud...');
      await syncSettingsToCloud(uid);
      return true;
    }
  } catch (e) {
    console.warn('[Dreamy Sync] Settings cloud pull failed:', e.message);
    return false;
  }
}

/**
 * Syncs notifications to Firestore. Scoped to UID.
 */
export async function syncNotificationsToCloud(uid, notifications) {
  if (!isFirebaseConfigured || !db || !uid) return;

  try {
    await setDoc(doc(db, 'users', uid, 'settings', 'notifications'), {
      items: notifications,
      updatedAt: Date.now(),
    });
  } catch (e) {
    console.warn('[Dreamy Sync] Notifications sync failed:', e.message);
  }
}

/**
 * Pulls notifications from Firestore. Scoped to UID.
 */
export async function pullNotificationsFromCloud(uid) {
  if (!isFirebaseConfigured || !db || !uid) return null;

  try {
    const snap = await getDoc(doc(db, 'users', uid, 'settings', 'notifications'));
    if (snap.exists()) {
      return snap.data().items || [];
    } else {
      // Cloud empty, check local
      const localNotifs = JSON.parse(localStorage.getItem('dreamy_notifications') || '[]');
      if (localNotifs.length > 0) {
        console.log('[Dreamy Sync] Cloud notifications empty. Syncing local to cloud...');
        await syncNotificationsToCloud(uid, localNotifs);
      }
      return localNotifs;
    }
  } catch (e) {
    console.warn('[Dreamy Sync] Notifications pull failed:', e.message);
    return null;
  }
}

/**
 * Listens for real-time settings changes from other devices.
 * Scoped to UID. Returns an unsubscribe function.
 */
export function listenForSettingsChanges(uid, onUpdate) {
  if (!isFirebaseConfigured || !db || !uid) return () => {};

  try {
    return onSnapshot(doc(db, 'users', uid, 'settings', 'main'), (snap) => {
      if (snap.exists()) {
        const data = snap.data();

        if (data.profile) localStorage.setItem('dreamy_profile', JSON.stringify(data.profile));
        if (data.email) localStorage.setItem('dreamy_email', data.email);
        if (data.secretKey) localStorage.setItem('dreamy_secret_key', data.secretKey);
        if (data.studioLogo) localStorage.setItem('dreamy_studio_logo', data.studioLogo);
        if (data.brandTone) localStorage.setItem('dreamy_brand_tone', data.brandTone);

        onUpdate && onUpdate(data);
      }
    }, (error) => {
      console.warn('[Dreamy Sync] Settings listener error:', error.message);
    });
  } catch (e) {
    console.warn('[Dreamy Sync] Settings listener setup failed:', e.message);
    return () => {};
  }
}

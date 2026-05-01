import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { initializeAppCheck, ReCaptchaV3Provider } from "firebase/app-check";

// 👉 Paste your Firebase Config below:
const firebaseConfig = {
  apiKey: "AIzaSyB4n6L8SMrK7KzJVnvkV3bA7pyyOfeSZ-U",
  authDomain: "dc-app-d719c.firebaseapp.com",
  projectId: "dc-app-d719c",
  storageBucket: "dc-app-d719c.firebasestorage.app",
  messagingSenderId: "869842898290",
  appId: "1:869842898290:android:63ad7c09ab7f2108e7e1eb"
};

let app = null;
let db = null;
let auth = null;
const googleProvider = new GoogleAuthProvider();
let isFirebaseConfigured = false;

try {
  // Simple check to prevent activating if the keys are untouched placeholders
  if (firebaseConfig.apiKey && firebaseConfig.apiKey !== "YOUR_API_KEY") {
    app = initializeApp(firebaseConfig);
    db = getFirestore(app);
    auth = getAuth(app);
    
    // --- App Check Initialization ---
    // If you're on Web, it uses ReCaptcha. On Android, it uses Play Integrity.
    // For development, we enable the debug token.
    if (typeof window !== 'undefined') {
      // We enable the debug token so you can see it in your console
      self.FIREBASE_APPCHECK_DEBUG_TOKEN = true; 
      
      initializeAppCheck(app, {
        provider: new ReCaptchaV3Provider('6LcwW8IpAAAAABZ_Dq-uX_x0_K6_rF-F-_R_R_R_'), // Replace with your site key if using web
        isTokenAutoRefreshEnabled: true
      });
    }

    isFirebaseConfigured = true;
    console.log("🔥 Firebase initialized successfully. Live Sync & Auth Active.");
  } else {
    console.warn("⚠️ Firebase Config is currently missing. Projects and Auth will be local fallback.");
  }
} catch (error) {
  console.error("🔥 Firebase initialization failed:", error);
}

export { db, auth, googleProvider, isFirebaseConfigured };

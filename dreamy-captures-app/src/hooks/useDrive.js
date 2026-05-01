import { useState, useEffect, useRef } from 'react';
import { getUserInfo } from '../utils/googleDrive';
import { Capacitor } from '@capacitor/core';
import { GoogleSignIn } from '@capawesome/capacitor-google-sign-in';

const GOOGLE_CLIENT_ID = "869842898290-04u0dnblhibplqmpa2pe0097kk0jh65d.apps.googleusercontent.com";

export const useDrive = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [user, setUser] = useState(null);
  const [accessToken, setAccessToken] = useState(null);
  const isNative = Capacitor.isNativePlatform();
  const [isGsiLoaded, setIsGsiLoaded] = useState(isNative); // Native is ready once App.jsx inits

  // Native Google Auth is now initialized in App.jsx to ensure single initialization

  // 2. Web-only script readiness
  useEffect(() => {
    if (isNative) return;

    const checkGsi = () => {
      if (window.google?.accounts?.oauth2) {
        setIsGsiLoaded(true);
        return true;
      }
      return false;
    };

    if (checkGsi()) return;

    const interval = setInterval(() => {
      if (checkGsi()) clearInterval(interval);
    }, 1000);

    const timeout = setTimeout(() => clearInterval(interval), 15000);

    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
    };
  }, [isNative]);

  const connectNativeDrive = async () => {
    try {
      console.log('[DriveAuth] Starting Native Sign-In with scopes...');
      const result = await GoogleSignIn.signIn({
        scopes: [
          'email', 
          'profile', 
          'https://www.googleapis.com/auth/drive.readonly',
          'https://www.googleapis.com/auth/drive.metadata.readonly'
        ]
      });
      console.log('[DriveAuth] Native Result:', result);
      
      // We check both nested and flat structure based on the raw debug data
      // Robust Access Token retrieval
      let token = result?.accessToken || result?.authentication?.accessToken;
      
      if (token === 'null' || token === 'undefined') token = null;
      
      if (!token) {
        const keys = Object.keys(result || {}).join(', ');
        console.error("[DriveAuth] Missing Token. Result keys:", keys);
        alert("DEBUG: Missing Token. Available keys: " + keys + "\nData: " + JSON.stringify(result));
        throw new Error("Login successful, but no Access Token received. Please ensure you have configured the Web Client ID correctly and checked 'View Google Drive files'.");
      }

      setAccessToken(token);
      setIsConnected(true);
      localStorage.setItem('dreamy_drive_token', token);
      
      // We use the data already provided by the native plugin to avoid extra network calls
      const userInfo = {
        name: result.displayName,
        email: result.email,
        picture: result.imageUrl
      };
      
      setUser(userInfo);
      localStorage.setItem('dreamy_drive_user', JSON.stringify(userInfo));
      
    } catch (err) {
      console.error('[DriveAuth] Native Error:', err);
      if (err.message.includes('12501')) {
        alert("Login cancelled by user.");
      } else {
        alert(`Native Google Login Failed: ${err.message}\n\nTIP: Ensure you have added your SHA-1 fingerprint to the Google Cloud Console.`);
      }
    }
  };

  const initClientAndConnect = () => {
    if (isNative) {
      connectNativeDrive();
      return;
    }

    const origin = window.location.origin;
    
    if (!window.google?.accounts?.oauth2) {
      const script = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
      if (script) {
        alert("Preparing Google Connection... The library is still loading.");
      } else {
        const s = document.createElement('script');
        s.src = 'https://accounts.google.com/gsi/client';
        s.async = true;
        s.defer = true;
        document.head.appendChild(s);
        alert("Initializing Google connection library... please wait.");
      }
      return;
    }
    
    try {
      if (!isGsiLoaded) {
        alert("Still initializing... please wait 2 seconds.");
        return;
      }

      if (!tokenClient.current) {
        tokenClient.current = window.google.accounts.oauth2.initTokenClient({
          client_id: GOOGLE_CLIENT_ID,
          scope: 'https://www.googleapis.com/auth/drive.readonly https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/userinfo.profile',
          callback: async (response) => {
            if (response.error !== undefined) {
              console.error(response.error);
              alert(`Google OAuth error: ${response.error}`);
              return;
            }
            
            const hasDriveScope = window.google.accounts.oauth2.hasGrantedAllScopes(
              response,
              'https://www.googleapis.com/auth/drive.readonly'
            );
            
            if (!hasDriveScope) {
              alert('Permission Denied: Must check "View Google Drive files".');
              return;
            }
            
            setAccessToken(response.access_token);
            setIsConnected(true);
            localStorage.setItem('dreamy_drive_token', response.access_token);
            const userInfo = await getUserInfo(response.access_token);
            setUser(userInfo);
            localStorage.setItem('dreamy_drive_user', JSON.stringify(userInfo));
          },
        });
      }
      tokenClient.current.requestAccessToken({ prompt: 'consent' });
    } catch (err) {
      console.error(err);
      alert('Initialization error: ' + err.message);
    }
  };

  useEffect(() => {
    const savedToken = localStorage.getItem('dreamy_drive_token');
    const savedUser = localStorage.getItem('dreamy_drive_user');
    
    if (savedToken && savedUser) {
      setAccessToken(savedToken);
      setUser(JSON.parse(savedUser));
      setIsConnected(true);
    }
  }, []);

  const connectDrive = () => {
    initClientAndConnect();
  };

  const disconnectDrive = async () => {
    const cleanup = () => {
      setIsConnected(false);
      setUser(null);
      setAccessToken(null);
      localStorage.removeItem('dreamy_drive_token');
      localStorage.removeItem('dreamy_drive_user');
    };

    if (isNative) {
      try {
        await GoogleSignIn.signOut();
      } catch (err) {
        console.warn('Native SignOut failed:', err);
      }
      cleanup();
    } else if (accessToken && window.google?.accounts?.oauth2) {
      try {
        window.google.accounts.oauth2.revoke(accessToken, cleanup);
      } catch (err) {
        cleanup();
      }
    } else {
      cleanup();
    }
  };

  return { isConnected, user, accessToken, connectDrive, disconnectDrive, isGsiLoaded };
};

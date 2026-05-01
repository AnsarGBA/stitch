import React, { useState, useEffect, useRef } from 'react';
import UnifiedLogin from './components/UnifiedLogin';
import AdminDashboard from './components/AdminDashboard';
import ClientSelection from './components/ClientSelection';
import SuccessScreen from './components/SuccessScreen';
import GalleriesPage from './components/GalleriesPage';
import { db, auth, isFirebaseConfigured, googleProvider } from './utils/firebase';
import { collection, onSnapshot, doc, setDoc, deleteDoc, getDoc } from 'firebase/firestore';
import { 
  signInWithEmailAndPassword, 
  onAuthStateChanged, 
  signOut,
  signInWithPopup,
  signInWithCredential,
  GoogleAuthProvider
} from 'firebase/auth';
import { GoogleSignIn } from '@capawesome/capacitor-google-sign-in';
import { pullSettingsFromCloud, syncSettingsToCloud, syncNotificationsToCloud, pullNotificationsFromCloud, listenForSettingsChanges } from './utils/firestoreSync';

function App() {
  const [view, setView] = useState('portal'); // portal, admin, client, success, client-galleries
  const [user, setUser] = useState(null); // Authenticated studio user
  const [projects, setProjects] = useState([]);
  const [activeProject, setActiveProject] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const firebaseLive = useRef(false); // tracks if Firestore sync is actually working
  const [syncStatus, setSyncStatus] = useState('offline'); // 'connected', 'denied', 'offline'
  const [profile, setProfile] = useState(() => {
    const saved = localStorage.getItem('dreamy_profile');
    return saved ? JSON.parse(saved) : null;
  });
  const [studioLogo, setStudioLogo] = useState(localStorage.getItem('dreamy_studio_logo'));
  const [brandTone, setBrandTone] = useState(localStorage.getItem('dreamy_brand_tone'));
  const GOOGLE_CLIENT_ID = "869842898290-04u0dnblhibplqmpa2pe0097kk0jh65d.apps.googleusercontent.com";

  // 0. Initialize Google Auth (Native Only)
  useEffect(() => {
    const initGoogle = async () => {
      const isNative = window.Capacitor && window.Capacitor.isNativePlatform();
      if (isNative) {
        try {
          console.log("[Dreamy] Initializing Google Sign-In with Web Client ID...");
          await GoogleSignIn.initialize({
            clientId: GOOGLE_CLIENT_ID,
            scopes: [
              'email', 
              'profile', 
              'https://www.googleapis.com/auth/drive.readonly',
              'https://www.googleapis.com/auth/drive.metadata.readonly'
            ]
          });
          console.log("[Dreamy] Google Sign-In initialization complete.");
        } catch (e) {
          console.error("[Dreamy] Google Sign-In initialization error:", e);
        }
      }
    };
    initGoogle();
  }, []);

  // 1. Auth Listener: Maintain user session and scope
  useEffect(() => {
    if (!isFirebaseConfigured || !auth) return;

    const unsubAuth = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser);
        // Load profile if it exists in local storage
        const savedProfile = localStorage.getItem('dreamy_profile');
        if (savedProfile) setProfile(JSON.parse(savedProfile));
        setStudioLogo(localStorage.getItem('dreamy_studio_logo'));
        setBrandTone(localStorage.getItem('dreamy_brand_tone'));
        setView('admin'); // Auto-login if session exists
      } else {
        setUser(null);
        if (view === 'admin') setView('portal');
      }
    });
    return () => unsubAuth();
  }, []);

  // 2. Load notifications (Local fallback)
  useEffect(() => {
    const saved = localStorage.getItem('dreamy_notifications');
    if (saved) setNotifications(JSON.parse(saved));
  }, []);

  // Helper: load projects from local storage
  const loadLocalProjects = () => {
    const savedProjects = localStorage.getItem('dreamy_projects');
    if (savedProjects) {
      let parsed = JSON.parse(savedProjects);
      // Migration: Ensure p1 has allowedEmails if it's the old version
      parsed = parsed.map(p => {
        if (p.id === 'p1' && !p.allowedEmails) {
          return { ...p, allowedEmails: ['client@example.com', 'bride@example.com', 'groom@example.com'] };
        }
        return p;
      });
      setProjects(parsed);
      localStorage.setItem('dreamy_projects', JSON.stringify(parsed));
    } else {
      const initialProjects = [
        {
          id: 'p1',
          name: "Aria & Ethan's Wedding",
          date: 'Oct 24, 2023',
          thumbnail: 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&q=80&w=800',
          status: 'In Selection',
          totalPhotos: 4,
          selected: 0,
          rejected: 0,
          pending: 4,
          clientCode: 'ARIA2023',
          allowedEmails: ['client@example.com', 'bride@example.com', 'groom@example.com'],
          photos: [
            { id: 'img1', url: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&q=80&w=800', status: 'pending' },
            { id: 'img2', url: 'https://images.unsplash.com/photo-1522673607200-164848d79c6f?auto=format&fit=crop&q=80&w=800', status: 'pending' },
            { id: 'img3', url: 'https://images.unsplash.com/photo-1532712938310-34cb3982ef74?auto=format&fit=crop&q=80&w=800', status: 'pending' },
            { id: 'img4', url: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&q=80&w=800', status: 'pending' },
          ]
        }
      ];
      setProjects(initialProjects);
      localStorage.setItem('dreamy_projects', JSON.stringify(initialProjects));
    }
  };

  // 3. User-Scoped Project Sync
  useEffect(() => {
    // If not logged in as admin, we can still show projects for clients via local storage
    if (!user) {
      loadLocalProjects();
      return;
    }

    if (isFirebaseConfigured && db) {
      try {
        const projectsRef = collection(db, 'users', user.uid, 'projects');
        const unsubscribe = onSnapshot(projectsRef, async (snapshot) => {
          firebaseLive.current = true;
          setSyncStatus('connected');
          const fireProjects = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
          
          // ROBUST MIGRATION: Merge Local into Cloud if it's missing
          const localProjectsRaw = localStorage.getItem('dreamy_projects');
          const localProjects = localProjectsRaw ? JSON.parse(localProjectsRaw) : [];
          
          let pushedNew = false;
          const mergedSet = [...fireProjects];

          for (const lp of localProjects) {
            const inCloud = fireProjects.some(fp => fp.id === lp.id);
            if (!inCloud) {
              // This project exists only on this device. Move it to the cloud for all devices.
              const projDocRef = doc(db, 'users', user.uid, 'projects', lp.id);
              await setDoc(projDocRef, lp);
              if (!mergedSet.find(p => p.id === lp.id)) mergedSet.push(lp);
              pushedNew = true;
              console.log(`[Dreamy] Auto-migrated project ${lp.name} to Cloud.`);
            }
          }

          // Sort projects by date or updatedAt if available
          mergedSet.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

          setProjects(mergedSet);
          localStorage.setItem('dreamy_projects', JSON.stringify(mergedSet));
          
          if (pushedNew) {
            syncSettingsToCloud(user.uid);
            console.log("[Dreamy] Multi-device sync synchronized successfully.");
          }
        }, (error) => {
          console.error(`[Dreamy] Firestore Error (${error.code}):`, error.message);
          if (error.code === 'permission-denied') {
             setSyncStatus('denied');
          } else {
             setSyncStatus('offline');
          }
          firebaseLive.current = false;
          loadLocalProjects();
        });
        return () => unsubscribe();
      } catch (e) {
        console.warn('[Dreamy] Sync connection failed. Local mode active.');
        firebaseLive.current = false;
        loadLocalProjects();
      }
    }
  }, [user]);

  const handleClientLogin = async (passkey, email) => {
    if (!passkey?.trim() || !email?.trim()) {
      alert("Registration Error: Email and Selection Passkey are required.");
      return;
    }

    // 1. Always look up the global 'codes' index to find the 'owner' (Studio UID)
    let discoveredStudioUid = null;
    let discoveredProject = null;

    if (isFirebaseConfigured && db) {
      try {
        console.log(`[Dreamy] Index lookup for code: ${passkey.trim()}`);
        const codeSnap = await getDoc(doc(db, 'codes', passkey.trim()));
        
        if (codeSnap.exists()) {
          const { studioUid, projectId } = codeSnap.data();
          discoveredStudioUid = studioUid;
          const projSnap = await getDoc(doc(db, 'users', studioUid, 'projects', projectId));
          
          if (projSnap.exists()) {
            discoveredProject = { id: projSnap.id, ...projSnap.data(), studioUid };
            console.log(`[Dreamy] Cloud discovery success: ${discoveredProject.name}`);
          }
        }
      } catch (e) {
        console.warn("[Dreamy] Cloud discovery error:", e.message);
      }
    }

    // 2. Fallback to local if discovery failed but we have it locally
    let project = discoveredProject || projects.find(p => p.clientCode === passkey.trim());

    if (project) {
      const allowedEmails = project.allowedEmails || [];
      const isAuthorized = allowedEmails.some(e => e.toLowerCase() === email.toLowerCase());
      
      if (isAuthorized) {
        // Essential: Attach studioUid if we found it during discovery
        const finalizedProject = discoveredStudioUid ? { ...project, studioUid: discoveredStudioUid } : project;
        setActiveProject(finalizedProject);
        
        // Save to local list so they don't have to discover every time
        const updatedProjects = projects.some(p => p.id === finalizedProject.id) 
           ? projects.map(p => p.id === finalizedProject.id ? finalizedProject : p)
           : [...projects, finalizedProject];
           
        setProjects(updatedProjects);
        localStorage.setItem('dreamy_projects', JSON.stringify(updatedProjects));
        
        setView('client');
      } else {
        alert(`Access Denied: The email "${email}" is not authorized for this selection passkey.`);
      }
    } else {
      alert('Authentication Failed: This selection passkey was not found in our registry or local storage.');
    }
  };

  const handleStudioLogin = async (email, key) => {
    if (!email?.trim() || !key?.trim()) {
      alert("Registration Error: Email and Passkey are required.");
      return;
    }

    if (isFirebaseConfigured && auth) {
      try {
        const userCred = await signInWithEmailAndPassword(auth, email.trim(), key.trim());
        const uid = userCred.user.uid;
        
        // Pull user-scoped settings & notifications
        await pullSettingsFromCloud(uid);
        const cloudNotifs = await pullNotificationsFromCloud(uid);
        if (cloudNotifs) {
          setNotifications(cloudNotifs);
          localStorage.setItem('dreamy_notifications', JSON.stringify(cloudNotifs));
        }
        
        // Refresh local profile state after login
        const savedProfile = localStorage.getItem('dreamy_profile');
        if (savedProfile) setProfile(JSON.parse(savedProfile));
        setStudioLogo(localStorage.getItem('dreamy_studio_logo'));
        setBrandTone(localStorage.getItem('dreamy_brand_tone'));

        setView('admin');
        return;
      } catch (error) {
        console.warn("Firebase Auth failed, trying local fallback:", error.message);
      }
    }

    // Local Fallback
    const masterProfile = JSON.parse(localStorage.getItem('dreamy_profile') || '{}');
    const masterEmail = masterProfile.email || localStorage.getItem('dreamy_email') || 'admin@dreamycaptures.com';
    const masterKey = localStorage.getItem('dreamy_secret_key') || 'DREAMY777';
    
    if (email.trim().toLowerCase() === masterEmail.toLowerCase() && key.trim() === masterKey) {
      setView('admin');
    } else {
      alert('Authentication failed: Incorrect studio email or passkey.');
    }
  };

  const handleLogout = async () => {
    if (auth) await signOut(auth);
    // Explicitly clear all session data to allow clean re-login
    localStorage.clear();
    setUser(null);
    setProjects([]);
    setNotifications([]);
    setActiveProject(null);
    firebaseLive.current = false;
    setView('portal');
    setTimeout(() => window.location.reload(), 100); // Full refresh to wipe memory state
  };

  const handleGoogleLogin = async () => {
    if (!isFirebaseConfigured || !auth) {
      alert("Cloud features are currently disabled. Please check your Firebase configuration.");
      return;
    }

    try {
      const isNative = window.Capacitor && window.Capacitor.isNativePlatform();
      let userCred;

      if (isNative) {
        // Native Google Sign-In using Capacitor
        const result = await GoogleSignIn.signIn();
        
        let idToken = result?.idToken || result?.authentication?.idToken;
        
        if (idToken === 'null' || idToken === 'undefined') idToken = null;
        
        if (idToken && idToken.trim().length > 10) {
          const credential = GoogleAuthProvider.credential(idToken);
          userCred = await signInWithCredential(auth, credential);
        } else {
          // If ID Token is missing, try to refresh or get from authentication object
          console.log("[Dreamy] ID Token missing, trying authentication object...");
          const authResult = await GoogleSignIn.getAuthorizationCode();
          // This is a fallback, but usually the idToken should be in the sign-in result.
          // If it's still missing, we might need to check the configuration.
          throw new Error(`Identity Token missing from Google. Please ensure your SHA-1 is correct and the Web Client ID is linked to your Android app in Firebase.`);
        }
      } else {
        // Web Google Sign-In using Firebase SDK
        userCred = await signInWithPopup(auth, googleProvider);
      }

      if (userCred) {
        const uid = userCred.user.uid;
        await pullSettingsFromCloud(uid);
        const cloudNotifs = await pullNotificationsFromCloud(uid);
        if (cloudNotifs) {
          setNotifications(cloudNotifs);
          localStorage.setItem('dreamy_notifications', JSON.stringify(cloudNotifs));
        }

        const savedProfile = localStorage.getItem('dreamy_profile');
        if (savedProfile) setProfile(JSON.parse(savedProfile));
        setStudioLogo(localStorage.getItem('dreamy_studio_logo'));
        setBrandTone(localStorage.getItem('dreamy_brand_tone'));

        setView('admin');
      }
    } catch (error) {
      console.error("Google Login Error:", error);
      alert("Google Sign-In failed: " + error.message);
    }
  };

  const handleCreateProject = async (newProject) => {
    const newProjects = [...projects, newProject];
    setProjects(newProjects);
    localStorage.setItem('dreamy_projects', JSON.stringify(newProjects));
    
    if (firebaseLive.current && user) {
      try {
        // Save to Studio's collection
        await setDoc(doc(db, 'users', user.uid, 'projects', newProject.id), newProject);
        
        // Register in Global Discovery (Codes)
        await setDoc(doc(db, 'codes', newProject.clientCode), {
          studioUid: user.uid,
          projectId: newProject.id,
          updatedAt: Date.now()
        });
      } catch (e) {
        console.warn('[Dreamy] Cloud save failed:', e.message);
      }
    }
  };

  const handleProjectUpdate = async (updatedProject) => {
    const newProjectData = {
      ...updatedProject,
      updatedAt: Date.now(),
      totalPhotos: updatedProject.photos.length,
      selected: updatedProject.photos.filter(ph => ph.status === 'selected').length,
      rejected: updatedProject.photos.filter(ph => ph.status === 'rejected').length,
      pending: updatedProject.photos.length - updatedProject.photos.filter(ph => ph.status === 'selected' || ph.status === 'rejected').length
    };
    
    // Update local state immediately for snappy UI
    const newProjects = projects.map(p => p.id === newProjectData.id ? newProjectData : p);
    setProjects(newProjects);
    localStorage.setItem('dreamy_projects', JSON.stringify(newProjects));

    if (activeProject?.id === newProjectData.id) {
      setActiveProject(newProjectData);
    }

    // Determine whose collection to update
    const targetUid = updatedProject.studioUid || user?.uid;

    if (isFirebaseConfigured && targetUid) {
      try {
        await setDoc(doc(db, 'users', targetUid, 'projects', newProjectData.id), newProjectData, { merge: true });
        
        // Also update discovery index in case clientCode changed
        if (newProjectData.clientCode) {
            await setDoc(doc(db, 'codes', newProjectData.clientCode), {
                studioUid: targetUid,
                projectId: newProjectData.id,
                updatedAt: Date.now()
            }, { merge: true });
        }
      } catch (e) {
        console.warn('[Dreamy] Cloud update failed:', e.message);
      }
    }
  };

  const handleDeleteProject = async (projectId) => {
    const updatedProjects = projects.filter(p => p.id !== projectId);
    setProjects(updatedProjects);
    localStorage.setItem('dreamy_projects', JSON.stringify(updatedProjects));

    if (firebaseLive.current && user) {
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'projects', projectId));
      } catch (e) {
        console.warn('[Dreamy] Cloud delete failed:', e.message);
      }
    }
    if (activeProject?.id === projectId) setActiveProject(null);
  };

  const handleFinish = (project, { selections, photos }) => {
    const updatedProject = {
      ...project,
      status: 'Selection Finalized',
      totalPhotos: photos.length,
      selected: selections.selected.length,
      rejected: selections.rejected.length,
      pending: photos.length - selections.selected.length - selections.rejected.length,
      photos: photos.map(photo => ({
        ...photo,
        status: selections.selected.includes(photo.id) ? 'selected' : 
               (selections.rejected.includes(photo.id) ? 'rejected' : 'pending')
      }))
    };
    
    handleProjectUpdate(updatedProject);

    const newNotification = {
      id: Date.now(),
      title: 'Selection Finalized',
      message: `${project.name} has been completed by the client.`,
      date: new Date().toLocaleTimeString(),
      unread: true,
      projectId: project.id
    };
    const updatedNotifications = [newNotification, ...notifications];
    setNotifications(updatedNotifications);
    localStorage.setItem('dreamy_notifications', JSON.stringify(updatedNotifications));
    if (user) syncNotificationsToCloud(user.uid, updatedNotifications);
    setView('success');
  };

  // Real-time settings sync
  useEffect(() => {
    if (view === 'admin' && firebaseLive.current && user) {
      const unsub = listenForSettingsChanges(user.uid, (data) => {
        console.log('[Dreamy] Remote settings updated');
        if (data.profile) {
           setProfile(data.profile);
        }
        if (data.studioLogo) {
           setStudioLogo(data.studioLogo);
        }
        if (data.brandTone) {
           setBrandTone(data.brandTone);
        }
      });
      return () => unsub();
    }
  }, [view, user]);

  // 4. Client Real-Time Sync
  useEffect(() => {
    if (view === 'client' && activeProject && isFirebaseConfigured && db) {
      // If we don't have studioUid (local project), we can't sync cloud-to-client
      // But discovery puts studioUid in the project object.
      const studioUid = activeProject.studioUid || (user ? user.uid : null);
      if (!studioUid) return;

      console.log(`[Dreamy] Client sync active for: ${activeProject.name} (Studio: ${studioUid})`);
      const unsub = onSnapshot(doc(db, 'users', studioUid, 'projects', activeProject.id), (snap) => {
        if (snap.exists()) {
           const updated = { id: snap.id, ...snap.data(), studioUid };
           setActiveProject(updated);
           
           // CRITICAL: Persist to local projects so it stays synced even after refresh
           setProjects(prev => {
             const newSet = prev.map(p => p.id === updated.id ? updated : p);
             localStorage.setItem('dreamy_projects', JSON.stringify(newSet));
             return newSet;
           });
        }
      }, (err) => {
         console.error("[Dreamy] Client Sync Error:", err.message);
      });
      return () => unsub();
    }
  }, [view, activeProject?.id, activeProject?.studioUid]);

  return (
    <div className="min-h-screen bg-background text-on-surface">
      {view === 'portal' && (
        <UnifiedLogin 
          onClientLogin={handleClientLogin}
          onStudioLogin={handleStudioLogin}
          onGoogleLogin={handleGoogleLogin}
        />
      )}
      {view === 'admin' && (
        <AdminDashboard 
          user={user}
          profile={profile}
          setProfile={setProfile}
          studioLogo={studioLogo}
          setStudioLogo={setStudioLogo}
          brandTone={brandTone}
          setBrandTone={setBrandTone}
          projects={projects} 
          setProjects={setProjects}
          onCreateProject={handleCreateProject}
          onDeleteProject={handleDeleteProject}
          notifications={notifications}
          setNotifications={(n) => {
            setNotifications(n);
            localStorage.setItem('dreamy_notifications', JSON.stringify(n));
            if (user) syncNotificationsToCloud(user.uid, n);
          }}
          onLogout={handleLogout}
          onBack={() => setView('portal')}
          syncStatus={syncStatus}
        />
      )}
      {view === 'client' && (
        <ClientSelection 
          project={activeProject} 
          onUpdate={handleProjectUpdate}
          onFinish={(finalData) => handleFinish(activeProject, finalData)}
          onBack={() => setView('portal')}
        />
      )}
      {view === 'success' && (
        <SuccessScreen 
          onExploreDone={(target) => {
            if (target === 'galleries') setView('client-galleries');
            else setView('portal');
          }} 
        />
      )}
      {view === 'client-galleries' && (
        <GalleriesPage 
          projects={[activeProject]} 
          initialProject={activeProject}
          onBack={() => setView('portal')} 
        />
      )}
    </div>
  );
}

export default App;

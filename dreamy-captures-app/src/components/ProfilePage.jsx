import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useDrive } from '../hooks/useDrive';
import { auth, isFirebaseConfigured } from '../utils/firebase';
import { syncSettingsToCloud } from '../utils/firestoreSync';
import { 
  updateEmail, 
  updatePassword, 
  sendEmailVerification, 
  sendPasswordResetEmail,
  verifyBeforeUpdateEmail 
} from 'firebase/auth';

const ProfilePage = ({ 
  onLogout, userProfile, onUpdateProfile, 
  role = 'admin', projects = [], user,
  studioLogoProp, setStudioLogoProp,
  brandToneProp, setBrandToneProp
}) => {
  const { isConnected, user: googleUser, connectDrive, disconnectDrive, isGsiLoaded } = useDrive();
  
  const activeProjects = projects.length;
  const totalMemories = projects.reduce((acc, p) => acc + (p.totalPhotos || 0), 0);
  const studioCredits = activeProjects > 0 ? ((totalMemories * 2.45) / 1000).toFixed(1) + 'k' : '0.0k';

  const [editedProfile, setEditedProfile] = useState(() => {
    const saved = localStorage.getItem('dreamy_profile');
    if (saved) return JSON.parse(saved);
    
    return userProfile || {
      name: 'Aria Montaigne',
      role: 'Lead Cinematic Storyteller',
      email: localStorage.getItem('dreamy_email') || 'admin@dreamycaptures.com',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=200'
    };
  });

  const [isEditing, setIsEditing] = useState(false);
  const [activeSetting, setActiveSetting] = useState(null);

  // Sync internal state if external profile prop changes (Cloud Sync)
  useEffect(() => {
    if (userProfile) {
      setEditedProfile(userProfile);
    }
    if (studioLogoProp !== undefined) {
      setStudioLogo(studioLogoProp);
    }
    if (brandToneProp !== undefined) {
      setBrandTone(brandToneProp);
    }
  }, [userProfile, studioLogoProp, brandToneProp]);
  
  const avatarInputRef = useRef(null);
  const logoInputRef = useRef(null);

  // Settings states
  const [twoFactor, setTwoFactor] = useState(true);
  const [notifStates, setNotifStates] = useState({
    'Client Activity': true,
    'System Updates': false,
    'Drive Sync Success': true
  });
  const [brandTone, setBrandTone] = useState(localStorage.getItem('dreamy_brand_tone') || 'Cinematic Luxury');
  const [studioLogo, setStudioLogo] = useState(localStorage.getItem('dreamy_studio_logo'));

  const handleSave = (updatedData = editedProfile) => {
    setIsEditing(false);
    setEditedProfile(updatedData);
    localStorage.setItem('dreamy_profile', JSON.stringify(updatedData));
    localStorage.setItem('dreamy_email', updatedData.email);
    onUpdateProfile && onUpdateProfile(updatedData);
    syncSettingsToCloud(user?.uid); // Sync to Firestore for cross-device
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result;
        const newProfile = { ...editedProfile, avatar: base64String };
        setEditedProfile(newProfile);
        handleSave(newProfile);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleLogoChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result;
        setStudioLogo(base64String);
        setStudioLogoProp && setStudioLogoProp(base64String);
        localStorage.setItem('dreamy_studio_logo', base64String);
        syncSettingsToCloud(user?.uid); // Sync logo to cloud
      };
      reader.readAsDataURL(file);
    }
  };



  const handleToggleNotif = (key) => {
    setNotifStates(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleLogoUpload = () => {
    logoInputRef.current?.click();
  };

  const handleToneChange = () => {
    const tone = prompt("Enter Brand Tone Narrative:", brandTone);
    if (tone) {
      setBrandTone(tone);
      setBrandToneProp && setBrandToneProp(tone);
      localStorage.setItem('dreamy_brand_tone', tone);
      syncSettingsToCloud(user?.uid); // Sync brand tone to cloud
    }
  };

  const handleResetPasskey = () => {
    if (confirm("Reset studio security passkey? You will be deauthorized immediately.")) {
      onLogout();
    }
  };

  const settingsOptions = [
    { id: 'security', label: 'Security & Auth', icon: 'security', description: 'Manage passwords and two-factor authentication.' },
    { id: 'branding', label: 'Studio Branding', icon: 'palette', description: 'Customize your workspace aesthetic and logos.' },
    { id: 'notifications', label: 'Notification Hub', icon: 'notifications', description: 'Configure real-time alerts and email preferences.' },
    { id: 'drives', label: 'Connected Drives', icon: 'cloud', description: 'Manage Google Drive and Dropbox integrations.' },
  ];

  return (
    <div className="max-w-4xl mx-auto px-6 md:px-12 py-24">
      {/* Hidden File Inputs for Local Uploads */}
      <input 
        type="file" 
        accept="image/*" 
        className="hidden" 
        ref={avatarInputRef} 
        onChange={handleAvatarChange} 
      />
      <input 
        type="file" 
        accept="image/*" 
        className="hidden" 
        ref={logoInputRef} 
        onChange={handleLogoChange} 
      />

      <header className="flex flex-col items-center text-center mb-16 relative">
        <div className="relative group mb-8">
          <div className="absolute inset-0 gold-gradient rounded-full blur-2xl opacity-20 group-hover:opacity-40 transition-opacity"></div>
          <img className="relative w-40 h-40 rounded-full border-4 border-white shadow-premium object-cover" src={editedProfile.avatar} alt={editedProfile.name} />
          <div 
            onClick={() => {
              if (role === 'admin') {
                avatarInputRef.current?.click();
              }
            }}
            className="absolute bottom-2 right-2 p-3 gold-gradient rounded-full shadow-lg cursor-pointer transform hover:scale-110 active:scale-95 transition-all"
          >
            <span className="material-symbols-outlined text-white text-base">
              add_a_photo
            </span>
          </div>
        </div>

        {isEditing ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full max-w-sm space-y-4">
            <input 
              className="w-full text-center font-headline text-3xl bg-transparent border-b border-primary/40 focus:border-primary outline-none py-1"
              value={editedProfile.name}
              onChange={(e) => setEditedProfile({...editedProfile, name: e.target.value})}
              autoFocus
            />
            <input 
              className="w-full text-center text-[10px] bg-transparent border-b border-outline-variant/40 focus:border-primary outline-none py-1 uppercase tracking-widest text-secondary font-bold mt-2"
              value={editedProfile.role}
              onChange={(e) => setEditedProfile({...editedProfile, role: e.target.value})}
            />
            <div className="flex justify-center gap-4 pt-4">
              <button 
                onClick={() => handleSave()} 
                className="px-6 py-2 gold-gradient text-white rounded-full text-[10px] font-bold uppercase tracking-widest shadow-md"
              >
                Save Profile
              </button>
              <button onClick={() => { setIsEditing(false); }} className="px-6 py-2 bg-surface-container text-secondary rounded-full text-[10px] font-bold uppercase tracking-widest border border-outline-variant/20">Cancel</button>
            </div>
          </motion.div>
        ) : (
          <>
            <h2 className="font-headline text-4xl text-on-surface mb-2 font-light italic flex items-center justify-center gap-3">
              {editedProfile.name}
              <button onClick={() => setIsEditing(true)} className="text-primary hover:scale-110 transition-transform">
                <span className="material-symbols-outlined text-xl">edit</span>
              </button>
            </h2>
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-secondary">{editedProfile.role}</span>
            <div className="flex flex-col items-center mt-4 space-y-1">
              <p className="text-xs text-on-surface/60">{editedProfile.email}</p>
            </div>
          </>
        )}
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
        {[
          { label: 'Active Projects', value: activeProjects },
          { label: 'Total Memories', value: totalMemories.toLocaleString() },
          { label: 'Studio Credits', value: studioCredits },
        ].map((stat, index) => (
          <motion.div 
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="glass-card p-8 rounded-3xl border border-outline-variant/10 text-center"
          >
            <span className="text-3xl font-headline text-on-surface block mb-2">{stat.value}</span>
            <span className="text-[10px] font-bold uppercase tracking-widest text-secondary">{stat.label}</span>
          </motion.div>
        ))}
      </div>

      {role === 'admin' && (
        <div className="space-y-6">
          <h3 className="font-headline text-2xl text-on-surface mb-6">Account Settings</h3>
          <div className="glass-card p-0 rounded-3xl border border-outline-variant/10 overflow-hidden">
            {settingsOptions.map((item, i) => (
              <div key={item.id}>
                <div 
                  onClick={() => setActiveSetting(activeSetting === item.id ? null : item.id)}
                  className="flex items-center justify-between p-6 hover:bg-surface-container transition-colors border-b border-outline-variant/10 last:border-0 cursor-pointer group"
                >
                  <div className="flex items-center gap-4">
                    <span className="material-symbols-outlined text-secondary text-xl group-hover:text-primary transition-colors">{item.icon}</span>
                    <div className="flex flex-col">
                      <span className="text-sm font-semibold text-on-surface-variant group-hover:text-primary transition-colors tracking-wide">{item.label}</span>
                      <span className="text-[10px] text-on-surface/40 font-medium">{item.description}</span>
                    </div>
                  </div>
                  <span className={`material-symbols-outlined text-outline transition-transform ${activeSetting === item.id ? 'rotate-90' : ''}`}>chevron_right</span>
                </div>

                <AnimatePresence>
                  {activeSetting === item.id && (
                    <motion.div 
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden bg-surface-container-low"
                    >
                      <div className="p-8 border-b border-outline-variant/10 space-y-6">
                        {item.id === 'security' && (
                          <div className="space-y-4">
                            <div className="bg-white/50 p-4 rounded-2xl border border-outline-variant/10">
                              <div className="flex justify-between items-center">
                                <span className="text-xs font-bold text-on-surface uppercase tracking-widest">Two-Factor Authentication</span>
                                <div 
                                  onClick={() => setTwoFactor(!twoFactor)}
                                  className={`w-10 h-6 rounded-full relative p-1 cursor-pointer transition-colors ${twoFactor ? 'bg-primary' : 'bg-outline-variant'}`}
                                >
                                  <div className={`w-4 h-4 bg-white rounded-full transition-transform ${twoFactor ? 'ml-auto' : 'ml-0'}`}></div>
                                </div>
                              </div>
                            </div>
                            
                            <div className="bg-white/50 p-4 rounded-2xl border border-outline-variant/10 space-y-4">
                              <span className="text-xs font-bold text-on-surface uppercase tracking-widest block">Credential Management</span>
                              <div className="space-y-3">
                                <button 
                                  onClick={async () => {
                                    const newEmail = prompt("Enter new studio email:", editedProfile.email);
                                    if (newEmail) {
                                      if (isFirebaseConfigured && auth?.currentUser) {
                                        try {
                                          await verifyBeforeUpdateEmail(auth.currentUser, newEmail);
                                          alert(`A verification link has been sent to ${newEmail}. Please confirm it to finalize the change.`);
                                        } catch (error) {
                                          alert(`Error: ${error.message}`);
                                        }
                                      } else {
                                        handleSave({ ...editedProfile, email: newEmail });
                                        alert("Email updated locally successfully!");
                                      }
                                    }
                                  }}
                                  className="w-full py-3 bg-surface-container text-on-surface text-[10px] font-bold uppercase tracking-widest rounded-xl hover:bg-surface-container-high transition-all flex items-center justify-center gap-2"
                                >
                                  <span className="material-symbols-outlined text-[14px]">mail</span>
                                  Change Studio Email (Verify via Link)
                                </button>
                                <button 
                                  onClick={async () => {
                                    const newPass = prompt("Enter new password:");
                                    if (newPass) {
                                      if (isFirebaseConfigured && auth?.currentUser) {
                                        try {
                                          await updatePassword(auth.currentUser, newPass);
                                          localStorage.setItem('dreamy_secret_key', newPass);
                                          syncSettingsToCloud(user?.uid);
                                          alert("Passkey updated in Cloud successfully!");
                                        } catch (error) {
                                          alert(`Security Error: ${error.message}. You may need to re-login to change credentials.`);
                                        }
                                      } else {
                                        localStorage.setItem('dreamy_secret_key', newPass);
                                        syncSettingsToCloud(user?.uid);
                                        alert("Passkey updated successfully!");
                                      }
                                    }
                                  }}
                                  className="w-full py-3 bg-surface-container text-on-surface text-[10px] font-bold uppercase tracking-widest rounded-xl hover:bg-surface-container-high transition-all flex items-center justify-center gap-2"
                                >
                                  <span className="material-symbols-outlined text-[14px]">lock_reset</span>
                                  Change Secret Key
                                </button>
                                {isFirebaseConfigured && (
                                  <button 
                                    onClick={async () => {
                                      if (auth?.currentUser?.email) {
                                        try {
                                          await sendPasswordResetEmail(auth, auth.currentUser.email);
                                          alert(`A reset link has been sent to ${auth.currentUser.email}`);
                                        } catch (error) {
                                          alert(`Error: ${error.message}`);
                                        }
                                      }
                                    }}
                                    className="w-full py-3 bg-surface-container text-on-surface text-[10px] font-bold uppercase tracking-widest rounded-xl hover:bg-surface-container-high transition-all flex items-center justify-center gap-2"
                                  >
                                    <span className="material-symbols-outlined text-[14px]">alternate_email</span>
                                    Send Password Reset Link
                                  </button>
                                )}
                                <button 
                                  onClick={handleResetPasskey}
                                  className="w-full py-3 bg-primary/10 text-primary text-[10px] font-bold uppercase tracking-widest rounded-xl hover:bg-primary/20 transition-all flex items-center justify-center gap-2"
                                >
                                  <span className="material-symbols-outlined text-[14px]">key</span>
                                  Reset Studio Passkey
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                        {item.id === 'branding' && (
                          <div className="grid grid-cols-2 gap-4">
                            <div className="flex flex-col gap-2">
                              <div 
                                onClick={handleLogoUpload}
                                className="p-4 rounded-2xl border-2 border-dashed border-outline-variant/30 text-center space-y-2 cursor-pointer hover:border-primary/40 group overflow-hidden h-full"
                              >
                                {studioLogo ? (
                                  <img src={studioLogo} className="h-8 mx-auto" alt="Logo" />
                                ) : (
                                  <span className="material-symbols-outlined text-secondary group-hover:scale-110 transition-transform">add_a_photo</span>
                                )}
                                <span className="block text-[9px] font-bold uppercase tracking-widest text-secondary truncate">{studioLogo ? 'Change Logo' : 'Upload Logo'}</span>
                              </div>
                              {studioLogo && (
                                <button 
                                  onClick={() => {
                                    if(confirm("Are you sure you want to delete the studio logo?")) {
                                      setStudioLogo(null);
                                      localStorage.removeItem('dreamy_studio_logo');
                                      syncSettingsToCloud(user?.uid);
                                    }
                                  }}
                                  className="py-1 text-[8px] font-bold uppercase tracking-widest text-error hover:underline"
                                >
                                  Delete Logo
                                </button>
                              )}
                            </div>
                            <div 
                              onClick={handleToneChange}
                              className="col-span-2 p-4 rounded-2xl border-2 border-dashed border-outline-variant/30 text-center space-y-2 cursor-pointer hover:border-primary/40 group"
                            >
                              <span className="material-symbols-outlined text-secondary group-hover:scale-110 transition-transform">water_drop</span>
                              <span className="block text-[9px] font-bold uppercase tracking-widest text-secondary truncate">{brandTone}</span>
                            </div>
                          </div>
                        )}
                        {item.id === 'notifications' && (
                          <div className="space-y-4">
                            {Object.entries(notifStates).map(([key, val]) => (
                              <div key={key} className="flex justify-between items-center">
                                <span className="text-[11px] font-semibold text-secondary tracking-wide">{key}</span>
                                <div 
                                  onClick={() => handleToggleNotif(key)}
                                  className={`w-10 h-6 rounded-full relative p-1 cursor-pointer transition-colors ${val ? 'bg-primary' : 'bg-outline-variant/30'}`}
                                >
                                  <div className={`w-4 h-4 bg-white rounded-full transition-transform ${val ? 'ml-auto' : 'ml-0'}`}></div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                        {item.id === 'drives' && (
                          <div className="space-y-4">
                            <div className="bg-white/50 p-4 rounded-2xl border border-outline-variant/10 space-y-3">
                              <div className="flex justify-between items-center">
                                <span className="text-[10px] font-bold text-on-surface uppercase tracking-widest">Google Framework Status</span>
                                <div className="flex items-center gap-2">
                                  <div className={`w-2 h-2 rounded-full ${isGsiLoaded ? 'bg-primary' : 'bg-[#eab308] animate-pulse'}`}></div>
                                  <span className={`text-[9px] font-bold uppercase tracking-widest ${isGsiLoaded ? 'text-primary' : 'text-[#eab308]'}`}>
                                    {isGsiLoaded ? 'Operational' : 'Initializing...'}
                                  </span>
                                </div>
                              </div>
                              {!isGsiLoaded && (
                                <button 
                                  onClick={() => {
                                    alert("Reloading connection framework...");
                                    window.location.reload();
                                  }}
                                  className="w-full py-2 bg-warning/5 text-[#eab308] text-[8px] font-bold uppercase tracking-widest rounded-lg border border-[#eab308]/20 hover:bg-[#eab308]/10 transition-all"
                                >
                                  Force Reload Library
                                </button>
                              )}
                            </div>

                            <div className="flex items-center justify-between p-4 bg-white/50 rounded-2xl border border-outline-variant/10 hover:bg-white/80 transition-colors cursor-pointer group">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-lg bg-surface-container flex items-center justify-center">
                                  <img className="w-5 h-5 grayscale group-hover:grayscale-0 transition-all" src="https://upload.wikimedia.org/wikipedia/commons/1/12/Google_Drive_icon_%282020%29.svg" alt="Gdrive" />
                                </div>
                                <div className="flex flex-col">
                                  <span className="text-xs font-bold text-on-surface tracking-wide">Google Drive Sync</span>
                                  {isConnected && googleUser && (
                                    <span className="text-[10px] text-primary font-medium">{googleUser.email}</span>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center gap-3">
                                {isConnected ? (
                                  <button 
                                    onClick={(e) => { e.stopPropagation(); disconnectDrive(); }}
                                    className="text-[9px] font-bold text-error uppercase tracking-widest hover:underline"
                                  >
                                    Unlink
                                  </button>
                                ) : (
                                  <button 
                                    onClick={(e) => { e.stopPropagation(); connectDrive(); }}
                                    className="text-[9px] font-bold text-primary uppercase tracking-widest hover:underline"
                                  >
                                    Link
                                  </button>
                                )}
                                {isConnected && (
                                  <span className="text-[9px] font-black uppercase tracking-widest text-[#735c00] animate-pulse">Live</span>
                                )}
                              </div>
                            </div>
                            <p className="text-[9px] text-on-surface/40 italic px-2">
                              {isConnected 
                                ? "Assets are indexed from your master drive folder to the curation dashboard."
                                : "Link your Google Studio account to start indexing master assets."}
                            </p>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </div>
        </div>
      )}
      
      <button 
        onClick={onLogout}
        className="w-full mt-12 py-5 rounded-[1.5rem] bg-error/5 border border-error/10 text-error font-bold uppercase tracking-[0.2em] text-[10px] hover:bg-error hover:text-white transition-all shadow-sm"
      >
        Deauthorize Session
      </button>
    </div>
  );
};

export default ProfilePage;

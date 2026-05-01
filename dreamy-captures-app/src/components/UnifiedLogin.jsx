import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { syncSettingsToCloud } from '../utils/firestoreSync';

const UnifiedLogin = ({ onStudioLogin, onClientLogin, onGoogleLogin }) => {
  const [role, setRole] = useState('client'); // 'client' or 'studio'
  const [clientCode, setClientCode] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [studioEmail, setStudioEmail] = useState('');
  const [studioKey, setStudioKey] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [forgotState, setForgotState] = useState('none'); // none, phone, otp, reset
  const [mobileNum, setMobileNum] = useState('');
  const [otp, setOtp] = useState('');
  const [newPass, setNewPass] = useState('');

  const handleClientSubmit = (e) => {
    e.preventDefault();
    const code = clientCode.trim();
    const email = clientEmail.trim();

    if (!code || !email) {
      alert("Please enter both your email and selection passkey.");
      return;
    }

    setIsLoading(true);
    // Add small delay for aesthetic effect
    setTimeout(() => {
      onClientLogin(code, email);
      setIsLoading(false);
    }, 800);
  };

  const handleStudioSubmit = (e) => {
    e.preventDefault();
    const email = studioEmail.trim();
    const key = studioKey.trim();

    if (!email || !key) {
      alert("Please enter both your studio email and master passkey.");
      return;
    }

    setIsLoading(true);
    setTimeout(() => {
      onStudioLogin(email, key);
      setIsLoading(false);
    }, 800);
  };

  const handleForgotSubmit = (e) => {
    e.preventDefault();
    if (forgotState === 'phone') {
      if (mobileNum.length > 5) {
        setIsLoading(true);
        setTimeout(() => {
          setIsLoading(false);
          setForgotState('otp');
          alert(`Simulated SMS sent to ${mobileNum} \n\n(Use OTP: 1234)`);
        }, 600);
      } else {
        alert("Please enter a valid mobile number.");
      }
    } else if (forgotState === 'otp') {
      if (otp === '1234') {
        setForgotState('reset');
      } else {
        alert("Incorrect OTP code. Please try again.");
      }
    } else if (forgotState === 'reset') {
      if (newPass.length >= 6) {
        localStorage.setItem('dreamy_secret_key', newPass);
        syncSettingsToCloud(); // Sync new password to cloud
        alert("Password updated successfully. You can now log in.");
        setForgotState('none');
        setStudioKey(newPass);
      } else {
        alert("Password must be at least 6 characters.");
      }
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center p-6 overflow-hidden">
      {/* Background patterns */}
      <div className="absolute top-0 left-0 w-full h-full bg-ivory -z-10 opacity-30">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-gold-glitter/10 blur-[120px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-primary/10 blur-[120px]"></div>
      </div>

      <motion.header 
        initial={{ y: -50, opacity: 0 }} 
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8 }}
        className="text-center mb-12"
      >
        <span className="font-label text-xs uppercase tracking-[0.4em] text-secondary mb-3 block">Digital Archive Suite</span>
        <h1 className="font-headline text-4xl md:text-6xl font-light tracking-[0.15em] text-primary mb-4 italic">
          Dreamy Captures
        </h1>
        <div className="w-16 h-[1px] bg-primary/20 mx-auto"></div>
      </motion.header>

      <motion.div 
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="glass-card w-full max-w-md rounded-[2.5rem] shadow-premium border border-outline-variant/10 overflow-hidden"
      >
        {/* Role Toggle */}
        <div className="p-2 bg-surface-container-low flex gap-1 rounded-[2.5rem] m-6 border border-outline-variant/5">
          <button 
            type="button"
            onClick={() => setRole('client')}
            className={`flex-1 py-4 rounded-[2rem] text-[10px] font-bold uppercase tracking-[0.2em] transition-all duration-500 relative ${role === 'client' ? 'text-white' : 'text-on-surface/40 hover:text-on-surface'}`}
          >
            {role === 'client' && (
              <motion.div layoutId="toggleBg" className="absolute inset-0 gold-gradient rounded-[2rem] shadow-lg" />
            )}
            <span className="relative z-10">Client Portal</span>
          </button>
          <button 
            type="button"
            onClick={() => setRole('studio')}
            className={`flex-1 py-4 rounded-[2rem] text-[10px] font-bold uppercase tracking-[0.2em] transition-all duration-500 relative ${role === 'studio' ? 'text-white' : 'text-on-surface/40 hover:text-on-surface'}`}
          >
            {role === 'studio' && (
              <motion.div layoutId="toggleBg" className="absolute inset-0 gold-gradient rounded-[2rem] shadow-lg" />
            )}
            <span className="relative z-10">Studio Access</span>
          </button>
        </div>

        <div className="px-8 pb-10">
          <AnimatePresence mode="wait">
            {role === 'client' ? (
              <motion.form 
                key="client"
                initial={{ x: -20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: 20, opacity: 0 }}
                transition={{ duration: 0.4 }}
                onSubmit={handleClientSubmit} 
                className="space-y-6"
              >
                <div className="text-center mb-8">
                  <p className="font-body text-xs text-secondary/60 italic">Enter your unique selection passkey to explore your private gallery.</p>
                </div>
                <div className="space-y-5">
                  <div className="group">
                    <label className="font-label text-[9px] uppercase tracking-widest text-secondary font-black px-1">Email Address</label>
                    <div className="relative pt-1">
                      <input 
                        required
                        type="email" 
                        value={clientEmail}
                        onChange={(e) => setClientEmail(e.target.value)}
                        className="w-full py-4 bg-transparent border-b border-outline-variant/30 focus:border-primary transition-colors font-body text-sm outline-none px-1"
                        placeholder="your@email.com"
                      />
                    </div>
                  </div>
                  <div className="group">
                    <label className="font-label text-[9px] uppercase tracking-widest text-secondary font-black px-1">Selection Passkey</label>
                    <div className="relative pt-1">
                      <input 
                        required
                        type="text" 
                        value={clientCode}
                        onChange={(e) => setClientCode(e.target.value.toUpperCase())}
                        className="w-full text-center py-5 bg-surface-container-low/30 rounded-2xl border border-outline-variant/10 focus:border-primary transition-all font-body text-2xl tracking-[0.5em] uppercase outline-none"
                        placeholder="••••••••"
                      />
                    </div>
                  </div>
                </div>
                <button 
                  disabled={isLoading}
                  className="btn-premium gold-gradient text-white w-full py-5 text-[10px] font-black uppercase tracking-[0.3em] shadow-xl mt-6 disabled:opacity-50 transition-all flex items-center justify-center gap-3"
                >
                  {isLoading ? (
                    <span className="material-symbols-outlined animate-spin">refresh</span>
                  ) : (
                    <>
                      <span>Login</span>
                      <span className="material-symbols-outlined text-sm">auto_awesome</span>
                    </>
                  )}
                </button>
              </motion.form>
            ) : (
              <motion.form 
                key="studio"
                initial={{ x: 20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: -20, opacity: 0 }}
                transition={{ duration: 0.4 }}
                onSubmit={handleStudioSubmit} 
                className="space-y-6"
              >
                {forgotState === 'none' ? (
                  <>
                    <div className="text-center mb-12">
                      <h2 className="font-headline text-2xl font-black tracking-tighter text-on-surface mb-2">STUDIO COMMAND</h2>
                      <p className="font-body text-[10px] text-secondary/60 italic px-8">One identity. Total synchronization. Sign in with your registered studio Gmail.</p>
                    </div>

                    <button 
                      type="button"
                      disabled={isLoading}
                      onClick={onGoogleLogin}
                      className="w-full py-6 rounded-2xl bg-on-surface text-white flex items-center justify-center gap-4 hover:scale-[1.02] active:scale-95 transition-all shadow-premium"
                    >
                      <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="h-6 w-6" alt="Google" />
                      <span className="text-[11px] font-black uppercase tracking-[0.3em]">Choose an Account</span>
                    </button>
                  </>
                ) : (
                  <div className="space-y-6">
                    <div className="text-center mb-6">
                      <h3 className="font-headline text-xl text-primary mb-2">
                        {forgotState === 'phone' && 'Account Recovery'}
                        {forgotState === 'otp' && 'Verify Mobile'}
                        {forgotState === 'reset' && 'New Secure Passkey'}
                      </h3>
                      <p className="font-body text-xs text-secondary/60 italic">
                        {forgotState === 'phone' && 'Enter your verified studio mobile number.'}
                        {forgotState === 'otp' && `Enter the 4-digit OTP sent to ${mobileNum}`}
                        {forgotState === 'reset' && 'Create your new master authentication passkey.'}
                      </p>
                    </div>
                    
                    {forgotState === 'phone' && (
                      <div className="group">
                        <label className="font-label text-[9px] uppercase tracking-widest text-secondary font-black px-1">Mobile Number</label>
                        <input 
                          required
                          type="tel" 
                          value={mobileNum}
                          onChange={(e) => setMobileNum(e.target.value)}
                          className="w-full py-4 bg-transparent border-b border-outline-variant/30 focus:border-primary transition-colors font-body text-sm outline-none px-1"
                          placeholder="+1 (555) 000-0000"
                        />
                      </div>
                    )}

                    {forgotState === 'otp' && (
                      <div className="group">
                        <label className="font-label text-[9px] uppercase tracking-widest text-secondary font-black px-1">One-Time Passcode</label>
                        <input 
                          required
                          type="text" 
                          value={otp}
                          onChange={(e) => setOtp(e.target.value)}
                          className="w-full text-center py-4 bg-transparent border-b border-outline-variant/30 focus:border-primary transition-colors font-body text-2xl tracking-[1em] outline-none"
                          maxLength="4"
                          placeholder="••••"
                        />
                      </div>
                    )}

                    {forgotState === 'reset' && (
                      <div className="group">
                        <label className="font-label text-[9px] uppercase tracking-widest text-secondary font-black px-1">New Passkey</label>
                        <input 
                          required
                          type="password" 
                          value={newPass}
                          onChange={(e) => setNewPass(e.target.value)}
                          className="w-full py-4 bg-transparent border-b border-outline-variant/30 focus:border-primary transition-colors font-body text-sm outline-none px-1 tracking-[0.5em]"
                          placeholder="••••••••"
                        />
                      </div>
                    )}

                    <div className="flex gap-4 pt-4">
                      <button 
                        type="button"
                        onClick={() => setForgotState('none')}
                        className="flex-1 py-4 text-xs font-bold uppercase tracking-widest text-secondary border border-outline-variant/20 rounded-xl hover:bg-surface-container transition-colors"
                      >
                        Cancel
                      </button>
                      <button 
                        disabled={isLoading}
                        onClick={handleForgotSubmit}
                        className="flex-1 py-4 text-xs font-bold uppercase tracking-widest text-white gold-gradient rounded-xl shadow-lg disabled:opacity-50"
                      >
                        {isLoading ? 'Sending...' : 'Continue'}
                      </button>
                    </div>
                  </div>
                )}
              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      <footer className="mt-16 text-center">
        <p className="font-label text-[9px] uppercase tracking-[0.4em] text-secondary/30">© 2024 Dreamy Captures. Private Collection.</p>
      </footer>
    </div>
  );
};

export default UnifiedLogin;

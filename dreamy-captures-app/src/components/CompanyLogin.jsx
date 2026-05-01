import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const CompanyLogin = ({ onLogin, onBack }) => {
  const [email, setEmail] = useState(() => localStorage.getItem('dreamy_email') || '');
  const [password, setPassword] = useState('');
  const [isEmailLocked, setIsEmailLocked] = useState(!!localStorage.getItem('dreamy_email'));
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const storedEmail = localStorage.getItem('dreamy_email') || 'admin@dreamycaptures.com';
    const storedPass = localStorage.getItem('dreamy_pass') || 'admin123';
    
    if (email === storedEmail && password === storedPass) {
      localStorage.setItem('dreamy_email', email); // Persistence
      onLogin();
    } else {
      setError('Invalid credentials');
      setTimeout(() => setError(''), 3000);
    }
  };

  return (
    <div className="min-h-screen relative flex items-center justify-center p-6 bg-[#fcfcfc] overflow-hidden">
      <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&q=80&w=2000')] bg-cover bg-center opacity-5 grayscale"></div>
      
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative w-full max-w-sm glass-card p-8 md:p-12 rounded-[2.5rem] border border-outline-variant/20 shadow-premium text-center"
      >
        <button 
          onClick={onBack}
          className="absolute top-6 left-6 w-10 h-10 rounded-full border border-outline-variant/20 flex items-center justify-center text-secondary/40 hover:text-primary hover:border-primary/30 hover:bg-primary/5 transition-all"
        >
          <span className="material-symbols-outlined">arrow_back</span>
        </button>

        <div className="mb-10">
          <h1 className="font-headline font-bold tracking-[0.3em] text-primary text-2xl mb-2">DREAMY CAPTURES</h1>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-secondary italic">
            Studio Command Center
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2 text-left">
            <div className="flex justify-between items-center px-4">
              <label className="font-label text-xs uppercase tracking-widest text-secondary font-bold">Studio Email</label>
              {isEmailLocked && (
                <button 
                  type="button"
                  onClick={() => setIsEmailLocked(false)}
                  className="text-[9px] font-bold text-primary uppercase tracking-widest hover:underline"
                >
                  Change
                </button>
              )}
            </div>
            <input 
              required 
              type="email" 
              value={email}
              readOnly={isEmailLocked}
              onChange={(e) => setEmail(e.target.value)}
              className={`w-full py-4 bg-surface-container-low border-b border-outline-variant/40 focus:border-primary focus:ring-0 rounded-t-xl transition-all font-body text-sm outline-none px-4 ${isEmailLocked ? 'opacity-50 cursor-not-allowed' : ''}`}
              placeholder="admin@dreamycaptures.com"
            />
          </div>
          <div className="space-y-2 text-left">
            <label className="font-label text-xs uppercase tracking-widest text-secondary font-bold px-4">Secret Key</label>
            <input 
              required type="password" value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full py-4 bg-surface-container-low border-b border-outline-variant/40 focus:border-primary focus:ring-0 rounded-t-xl transition-all font-body text-sm outline-none px-4"
              placeholder="••••••••"
              autoFocus={isEmailLocked}
            />
          </div>

          {error && <p className="text-error text-[10px] font-bold uppercase tracking-widest animate-pulse">{error}</p>}

          <button 
            type="submit"
            className="w-full btn-premium gold-gradient text-white py-5 shadow-lg mt-4 text-[11px]"
          >
            Authorize Access
          </button>
        </form>
      </motion.div>
    </div>
  );
};

export default CompanyLogin;

import React, { useState } from 'react';
import { motion } from 'framer-motion';

const Splash = ({ onAdminClick, onClientLogin }) => {
  const [role, setRole] = useState(null); // 'admin' or 'client'
  const [code, setCode] = useState('');
  const [email, setEmail] = useState('');

  const handleClientSubmit = (e) => {
    e.preventDefault();
    onClientLogin(code.toUpperCase(), email);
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
        transition={{ duration: 1 }}
        className="text-center mb-16"
      >
        <span className="font-label text-xs uppercase tracking-[0.4em] text-secondary mb-4 block">Ethereal Curation Suite</span>
        <h1 className="font-headline text-5xl md:text-7xl font-light tracking-[0.2em] text-primary mb-4 italic">
          Dreamy Captures
        </h1>
        <div className="w-24 h-[1px] bg-primary-container mx-auto"></div>
      </motion.header>

      {!role ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 max-w-4xl w-full">
          <motion.button 
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => onAdminClick()}
            className="group glass-card p-8 md:p-12 rounded-3xl flex flex-col items-center justify-center text-center shadow-premium hover:border-primary/30 transition-all border border-outline-variant/10"
          >
            <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-surface-container-low flex items-center justify-center mb-6 group-hover:bg-primary/5 transition-colors">
              <span className="material-symbols-outlined text-3xl md:text-4xl text-primary">camera_alt</span>
            </div>
            <h2 className="font-headline text-xl md:text-2xl text-on-surface mb-2 font-light">The Studio</h2>
            <p className="font-body text-[9px] md:text-[10px] text-secondary/60 uppercase tracking-widest font-bold">Admin/Photographer Access</p>
          </motion.button>

          <motion.button 
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setRole('client')}
            className="group glass-card p-8 md:p-12 rounded-3xl flex flex-col items-center justify-center text-center shadow-premium hover:border-primary/30 transition-all border border-outline-variant/10"
          >
            <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-surface-container-low flex items-center justify-center mb-6 group-hover:bg-primary/5 transition-colors">
              <span className="material-symbols-outlined text-3xl md:text-4xl text-primary">auto_awesome</span>
            </div>
            <h2 className="font-headline text-xl md:text-2xl text-on-surface mb-2 font-light">The Gallery</h2>
            <p className="font-body text-[9px] md:text-[10px] text-secondary/60 uppercase tracking-widest font-bold">Client Selection Gateway</p>
          </motion.button>
        </div>
      ) : role === 'client' && (
        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="glass-card p-8 md:p-12 rounded-3xl w-full max-w-md shadow-premium border border-outline-variant/10 text-center"
        >
          <button 
            onClick={() => setRole(null)}
            className="absolute top-6 left-6 text-secondary/40 hover:text-primary transition-colors"
          >
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
          <h2 className="font-headline text-3xl text-on-surface mb-4 font-light italic">Client Portal</h2>
          <p className="font-body text-sm text-secondary mb-8 font-light italic tracking-wide">Enter your details to continue your curation.</p>
          <form onSubmit={handleClientSubmit} className="space-y-6">
            <div className="space-y-1 text-left">
              <label className="font-label text-[10px] uppercase tracking-widest text-secondary font-bold px-4">Email Address</label>
              <input 
                required
                type="email" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)}
                className="w-full py-4 bg-surface-container-low border-b border-outline-variant/40 focus:border-primary focus:ring-0 rounded-t-xl transition-all font-body text-sm outline-none px-4"
                placeholder="client@example.com"
              />
            </div>
            <div className="space-y-1 text-left">
              <label className="font-label text-[10px] uppercase tracking-widest text-secondary font-bold px-4">Selection Code</label>
              <input 
                required
                type="text" 
                value={code} 
                onChange={(e) => setCode(e.target.value)}
                className="w-full text-center py-4 bg-surface-container-low border-b border-outline-variant/40 focus:border-primary focus:ring-0 rounded-t-xl transition-all font-body text-2xl tracking-[0.4em] uppercase outline-none"
                placeholder="••••••••"
              />
            </div>
            <button className="btn-premium gold-gradient text-white w-full py-4 text-[11px] shadow-lg mt-4">
              Access Private Gallery
            </button>
          </form>
        </motion.div>
      )}

      <footer className="mt-24 text-center">
        <p className="font-label text-[10px] uppercase tracking-[0.3em] text-secondary/40">© 2024 Dreamy Captures Photography. All Rights Reserved.</p>
      </footer>
    </div>
  );
};

export default Splash;

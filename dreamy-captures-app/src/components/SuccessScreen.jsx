import React from 'react';
import { motion } from 'framer-motion';

const SuccessScreen = ({ onExploreDone }) => {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center">
      <motion.div 
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', damping: 12, stiffness: 100 }}
        className="w-32 h-32 rounded-full gold-gradient flex items-center justify-center text-white mb-12 shadow-[0px_40px_80px_rgba(115,92,0,0.3)] shadow-premium"
      >
        <span className="material-symbols-outlined text-6xl" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
      </motion.div>

      <motion.h1 
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="font-headline text-4xl md:text-6xl text-on-surface font-light mb-6 font-light italic"
      >
        Selection Complete
      </motion.h1>
      
      <motion.p 
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="font-body text-secondary max-w-md mx-auto mb-16 font-light italic tracking-wide"
      >
        Thank you for choosing your favorite moments. Dreamy Captures Studio has been notified and will proceed with your final album curation.
      </motion.p>

      <div className="flex flex-col sm:flex-row gap-4 justify-center">
        <motion.button 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4 }}
          onClick={() => onExploreDone('galleries')}
          className="btn-premium gold-gradient text-white px-12 py-4 shadow-lg hover:shadow-primary/30"
        >
          View My Gallery
        </motion.button>
        <motion.button 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.5 }}
          onClick={() => onExploreDone('home')}
          className="px-12 py-4 rounded-full border border-outline-variant/30 text-secondary font-bold uppercase tracking-widest hover:bg-surface-container transition-all"
        >
          Return to Home
        </motion.button>
      </div>
    </div>
  );
};

export default SuccessScreen;

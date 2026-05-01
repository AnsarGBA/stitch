import React from 'react';
import { motion } from 'framer-motion';

const AnalyticsPage = ({ projects }) => {
  const totalAssets = projects.reduce((acc, p) => acc + p.totalPhotos, 0);
  const totalSelected = projects.reduce((acc, p) => acc + p.selected, 0);
  const totalRejected = projects.reduce((acc, p) => acc + p.rejected, 0);
  const totalPending = projects.reduce((acc, p) => acc + p.pending, 0);

  const stats = [
    { label: 'Total Assets', value: totalAssets, icon: 'photo_library', color: 'primary' },
    { label: 'Client Selected', value: totalSelected, icon: 'favorite', color: '#735c00' },
    { label: 'Curation Rate', value: `${Math.round((totalSelected / (totalSelected + totalRejected || 1)) * 100)}%`, icon: 'analytics', color: 'secondary' },
    { label: 'Pending Curation', value: totalPending, icon: 'pending_actions', color: 'on-surface/40' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-6 md:px-12 py-12">
      <header className="mb-12">
        <h2 className="font-headline text-4xl lg:text-5xl text-on-surface font-light">Studio Analytics</h2>
        <p className="text-secondary mt-2 font-light tracking-wide italic">Measuring the pulse of luxury storytelling.</p>
      </header>

      {/* Hero Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 mb-16">
        {stats.map((stat, index) => (
          <motion.div 
            key={stat.label}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.1 }}
            className="glass-card p-8 rounded-3xl border border-outline-variant/10 shadow-premium flex flex-col items-center text-center group hover:bg-white/40 transition-all"
          >
            <div className="w-12 h-12 rounded-full bg-surface-container flex items-center justify-center mb-4 transition-transform group-hover:scale-110">
              <span className="material-symbols-outlined text-2xl" style={{ color: stat.color === 'primary' ? 'var(--md-sys-color-primary)' : stat.color }}>
                {stat.icon}
              </span>
            </div>
            <span className="text-3xl font-headline text-on-surface mb-2">{stat.value}</span>
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-secondary">{stat.label}</span>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        {/* Progress Charts (Simulated) */}
        <div className="lg:col-span-2 glass-card p-10 rounded-3xl border border-outline-variant/10 shadow-premium">
          <div className="flex justify-between items-center mb-8">
            <h3 className="font-headline text-2xl text-on-surface">Selection Velocity</h3>
            <div className="flex gap-2">
              <span className="px-3 py-1 rounded-full bg-primary/10 text-[9px] font-bold text-primary uppercase">Weekly</span>
            </div>
          </div>
          <div className="h-64 flex items-end justify-between gap-4">
            {[65, 45, 85, 30, 90, 75, 40].map((h, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-4">
                <motion.div 
                  initial={{ height: 0 }}
                  animate={{ height: `${h}%` }}
                  transition={{ duration: 1, delay: i * 0.1 }}
                  className="w-full gold-gradient rounded-t-lg opacity-40 hover:opacity-100 transition-opacity"
                ></motion.div>
                <span className="text-[9px] font-bold text-secondary uppercase">Day {i + 1}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Engagement Insights */}
        <div className="glass-card p-10 rounded-3xl border border-outline-variant/10 shadow-premium flex flex-col">
          <h3 className="font-headline text-2xl text-on-surface mb-8">Asset Insights</h3>
          <div className="space-y-8">
            <div>
              <div className="flex justify-between text-[10px] uppercase font-bold tracking-widest text-secondary mb-2">
                <span>Total Selection Rate</span>
                <span>{Math.round(((totalSelected + totalRejected) / (totalAssets || 1)) * 100)}%</span>
              </div>
              <div className="h-1.5 w-full bg-surface-container rounded-full overflow-hidden">
                <div className="h-full bg-primary" style={{ width: `${((totalSelected + totalRejected) / (totalAssets || 1)) * 100}%` }}></div>
              </div>
            </div>
            
            <div className="mt-auto grid grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/10">
                <span className="text-[9px] font-bold uppercase tracking-widest text-secondary block mb-1">Peak Time</span>
                <span className="text-sm font-headline text-on-surface">08:42 PM</span>
              </div>
              <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/10">
                <span className="text-[9px] font-bold uppercase tracking-widest text-secondary block mb-1">Avg Session</span>
                <span className="text-sm font-headline text-on-surface">24m 12s</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsPage;

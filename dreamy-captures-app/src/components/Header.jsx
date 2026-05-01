import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const Header = ({ user, title = "DREAMY CAPTURES", showMenu = true, isConnected = false, onMenuClick, activeView = 'dashboard', onNavigate, notifications = [], onMarkRead, role = 'admin', syncStatus = 'offline', studioLogo: studioLogoProp, userProfile }) => {
  const unreadCount = notifications.filter(n => n.unread).length;
  const studioLogo = studioLogoProp || localStorage.getItem('dreamy_studio_logo');
  const appIcon = localStorage.getItem('dreamy_app_icon');
  const profile = userProfile || JSON.parse(localStorage.getItem('dreamy_profile') || '{}');
  const avatar = profile?.avatar || null;

  return (
    <header className="fixed top-0 w-full z-50 border-b border-outline-variant/20 bg-background/70 backdrop-blur-xl shadow-premium flex justify-between items-center px-6 h-16">
      <div className="flex items-center gap-4">
        {showMenu && (
          <button onClick={onMenuClick} className="text-primary transition-all active:scale-95 flex items-center justify-center">
            {studioLogo ? (
              <img src={studioLogo} className="h-8 w-auto object-contain hover:scale-105 transition-transform" alt="Studio Logo" />
            ) : (
              <span className="material-symbols-outlined text-2xl">home</span>
            )}
          </button>
        )}
        <div className="flex items-center gap-3">
          <h1 className="font-headline font-bold tracking-widest text-primary text-sm sm:text-base">
            {title}
          </h1>
        </div>
      </div>
      <div className="hidden md:flex items-center space-x-8 font-headline font-light tracking-[0.2em] uppercase text-xs">
        {role === 'admin' && (
          <button 
            onClick={() => onNavigate && onNavigate('dashboard')}
            className={`transition-colors duration-300 ${activeView === 'dashboard' ? 'text-primary border-b border-primary' : 'text-on-surface/60 hover:text-primary'}`}
          >
            Dashboard
          </button>
        )}
        <button 
          onClick={() => onNavigate && onNavigate('galleries')}
          className={`transition-colors duration-300 ${activeView === 'galleries' ? 'text-primary border-b border-primary' : 'text-on-surface/60 hover:text-primary'}`}
        >
          Galleries
        </button>
        {role === 'admin' && (
          <button 
            onClick={() => onNavigate && onNavigate('analytics')}
            className={`transition-colors duration-300 ${activeView === 'analytics' ? 'text-primary border-b border-primary' : 'text-on-surface/60 hover:text-primary'}`}
          >
            Analytics
          </button>
        )}
      </div>
      <div className="flex items-center gap-4">
        {isConnected ? (
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface-container-low border border-outline-variant/20 text-[10px] font-semibold uppercase tracking-wider text-secondary">
            <span className="material-symbols-outlined text-sm">cloud_done</span>
            <span>Google Drive Connected</span>
          </div>
        ) : (
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface-container border border-outline-variant/20 text-[10px] font-semibold uppercase tracking-wider text-on-surface/40">
            <span className="material-symbols-outlined text-sm">cloud_off</span>
            <span>Drive Disconnected</span>
          </div>
        )}
        {role === 'admin' && (
          <div className="flex items-center gap-2 px-2 py-1 rounded-lg bg-white/5 border border-white/10 group relative">
            <span 
              className={`material-symbols-outlined text-[18px] transition-all ${
                syncStatus === 'connected' ? 'text-success animate-pulse' : 
                syncStatus === 'denied' ? 'text-error' : 
                'text-on-surface/30'
              }`}
            >
              {syncStatus === 'connected' ? 'cloud_done' : syncStatus === 'denied' ? 'cloud_off' : 'cloud'}
            </span>
            <div className="absolute top-10 right-0 w-48 p-2 glass-card rounded-xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none text-[8px] uppercase tracking-widest font-bold text-center z-[60]">
               {syncStatus === 'connected' ? 'Cloud Sync Active' : 
                syncStatus === 'denied' ? 'Firestore Access Denied - Check Rules' : 
                'Syncing to Cloud...'}
            </div>
          </div>
        )}
        {role === 'admin' && (
          <div className="relative group">
            <span className="material-symbols-outlined text-primary cursor-pointer hover:scale-110 transition-transform">notifications</span>
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-primary text-[8px] font-bold text-white flex items-center justify-center animate-pulse">
                {unreadCount}
              </span>
            )}
            {unreadCount > 0 && (
              <div className="absolute top-10 right-0 w-80 glass-card p-4 rounded-2xl border border-outline-variant/10 shadow-premium opacity-0 group-hover:opacity-100 transition-all pointer-events-none group-hover:pointer-events-auto">
                <div className="max-h-96 overflow-y-auto overflow-x-hidden">
                  <AnimatePresence>
                    {notifications.filter(n => n.unread).slice(0, 5).map(n => (
                      <div key={n.id} className="relative mb-2 last:mb-0">
                        {/* Swipe Action Indicator (Underlay) */}
                        <div className="absolute inset-0 bg-success rounded-xl flex items-center justify-between px-6">
                          <span className="material-symbols-outlined text-white">check_circle</span>
                          <span className="material-symbols-outlined text-white">check_circle</span>
                        </div>
                        
                        <motion.div 
                          drag="x"
                          dragConstraints={{ left: 0, right: 0 }}
                          onDragEnd={(event, info) => {
                            if (Math.abs(info.offset.x) > 80) {
                              onMarkRead && onMarkRead(n.id);
                            }
                          }}
                          className="relative p-3 bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-xl transition-colors group/item cursor-grab active:cursor-grabbing"
                        >
                          <div className="flex justify-between items-start">
                            <span className="block text-[10px] font-bold text-secondary uppercase tracking-widest">{n.title}</span>
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                onMarkRead && onMarkRead(n.id);
                              }}
                              className="opacity-0 group-hover/item:opacity-100 text-primary hover:scale-110 transition-all"
                            >
                              <span className="material-symbols-outlined text-[16px]">check_circle</span>
                            </button>
                          </div>
                          <p className="text-[11px] text-on-surface line-clamp-2 mt-1">{n.message}</p>
                          <span className="text-[9px] text-on-surface/40 mt-2 block">{n.date}</span>
                        </motion.div>
                      </div>
                    ))}
                  </AnimatePresence>
                </div>
              </div>
            )}
          </div>
        )}
        <div 
          onClick={() => onNavigate && onNavigate('profile')}
          className="relative w-8 h-8 rounded-full overflow-hidden border border-primary/20 cursor-pointer hover:scale-110 active:scale-95 transition-all"
        >
          {avatar ? (
            <img src={avatar} className="w-full h-full object-cover" alt="Profile" />
          ) : (
            <span className={`material-symbols-outlined flex items-center justify-center h-full transition-colors ${activeView === 'profile' ? 'text-primary' : 'text-primary'}`}>
              account_circle
            </span>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;

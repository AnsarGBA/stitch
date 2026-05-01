import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence, useMotionValue, useTransform } from 'framer-motion';
import Header from './Header';
import PhotoGrid from './PhotoGrid';
import ZoomModal from './ZoomModal';
import ProfilePage from './ProfilePage';
import GalleriesPage from './GalleriesPage';

const PhotoCard = ({ photo, onSelect, onReject }) => {
  const x = useMotionValue(0);
  const opacity = useTransform(x, [-100, 0, 100], [0.5, 1, 0.5]);
  const rotate = useTransform(x, [-150, 0, 150], [-15, 0, 15]);
  const selectOpacity = useTransform(x, [50, 100], [0, 1]);
  const rejectOpacity = useTransform(x, [-100, -50], [1, 0]);

  const handleDragEnd = (event, info) => {
    if (info.offset.x > 80) {
      onSelect();
    } else if (info.offset.x < -80) {
      onReject();
    }
  };

  return (
    <motion.div
      style={{ x, opacity, rotate }}
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      onDragEnd={handleDragEnd}
      className="absolute w-full h-full rounded-2xl overflow-hidden bg-surface-container shadow-premium cursor-grab active:cursor-grabbing"
    >
      <img 
        src={photo.url} 
        alt="Wedding moment" 
        className="w-full h-full object-cover pointer-events-none"
      />
      
      {/* Swipe Indicators */}
      <motion.div 
        style={{ opacity: selectOpacity }}
        className="absolute top-8 right-8 gold-gradient text-white px-6 py-2 rounded-full font-label text-xs uppercase tracking-[0.2em] font-bold shadow-lg flex items-center gap-2 pointer-events-none"
      >
        <span className="material-symbols-outlined text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>favorite</span>
        Selected
      </motion.div>
      
      <motion.div 
        style={{ opacity: rejectOpacity }}
        className="absolute top-8 left-8 bg-error text-white px-6 py-2 rounded-full font-label text-xs uppercase tracking-[0.2em] font-bold shadow-lg flex items-center gap-2 pointer-events-none"
      >
        <span className="material-symbols-outlined text-sm">close</span>
        Rejected
      </motion.div>

      {/* Floating Vellum Info */}
      <div className="absolute bottom-6 left-6 vellum-overlay px-4 py-2 rounded-lg border border-outline-variant/10">
        <span className="font-label text-xs uppercase tracking-[0.2em] text-primary font-bold italic">Moment #{photo.id}</span>
      </div>
    </motion.div>
  );
};

const ClientSelection = ({ project, onFinish, onBack, onUpdate }) => {
  const [selections, setSelections] = useState({
    selected: project.photos.filter(p => p.status === 'selected').map(p => p.id),
    rejected: project.photos.filter(p => p.status === 'rejected').map(p => p.id)
  });
  
  const [index, setIndex] = useState(() => {
    const firstPending = project.photos.findIndex(p => !p.status || p.status === 'pending');
    return firstPending !== -1 ? firstPending : 0;
  });

  const [history, setHistory] = useState([]);
  const [viewMode, setViewMode] = useState('swipe'); // 'swipe' or 'grid'
  const [clientView, setClientView] = useState('selection'); // 'selection', 'profile', 'galleries'
  const [isZoomOpen, setIsZoomOpen] = useState(false);
  const [photos, setPhotos] = useState(project.photos);

  useEffect(() => {
    setPhotos(project.photos);
    setSelections({
      selected: project.photos.filter(p => p.status === 'selected').map(p => p.id),
      rejected: project.photos.filter(p => p.status === 'rejected').map(p => p.id)
    });
  }, [project.photos]);

  const handleDecision = useCallback((status) => {
    if (index >= photos.length) return;
    
    const photo = photos[index];
    const newSelections = {
      ...selections,
      [status === 'selected' ? 'selected' : 'rejected']: [...selections[status === 'selected' ? 'selected' : 'rejected'], photo.id]
    };
    
    setSelections(newSelections);
    setHistory([...history, { index, status }]);
    
    // Notify parent to save progress
    onUpdate && onUpdate({
      ...project,
      photos: photos.map((p, i) => i === index ? { ...p, status } : p)
    });

    if (index < photos.length - 1) {
      setIndex(prev => prev + 1);
    } else {
      onFinish({ selections: newSelections, photos });
    }
  }, [index, photos, history, selections, onFinish, onUpdate, project]);

  const handleUndo = () => {
    if (history.length === 0) return;
    const lastAction = history[history.length - 1];
    setHistory(history.slice(0, -1));
    setIndex(lastAction.index);
    
    const newSelections = {
      ...selections,
      [lastAction.status]: selections[lastAction.status].filter(id => id !== photos[lastAction.index].id)
    };
    setSelections(newSelections);
    
    onUpdate && onUpdate({
      ...project,
      photos: photos.map((p, i) => i === lastAction.index ? { ...p, status: 'pending' } : p)
    });
  };

  const toggleSelectGrid = (photoId) => {
    const photo = photos.find(p => p.id === photoId);
    if (!photo) return;
    const isCurrentlySelected = selections.selected.includes(photoId);
    const newStatus = isCurrentlySelected ? 'pending' : 'selected';

    const newSelections = {
      selected: isCurrentlySelected ? selections.selected.filter(id => id !== photoId) : [...selections.selected, photoId],
      rejected: selections.rejected.filter(id => id !== photoId)
    };
    
    setSelections(newSelections);
    onUpdate && onUpdate({
      ...project,
      photos: photos.map(p => p.id === photoId ? { ...p, status: newStatus } : p)
    });
  };

  const handleUpdateStatus = (photoId, newStatus) => {
    const newSelections = {
      selected: newStatus === 'selected' 
        ? [...selections.selected.filter(id => id !== photoId), photoId]
        : selections.selected.filter(id => id !== photoId),
      rejected: newStatus === 'rejected'
        ? [...selections.rejected.filter(id => id !== photoId), photoId]
        : selections.rejected.filter(id => id !== photoId)
    };
    
    setSelections(newSelections);
    onUpdate && onUpdate({
      ...project,
      photos: photos.map(p => p.id === photoId ? { ...p, status: newStatus } : p)
    });
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (viewMode !== 'swipe' || isZoomOpen) return;
      if (e.key === 'ArrowRight') handleDecision('selected');
      if (e.key === 'ArrowLeft') handleDecision('rejected');
      if (e.key === 'z' || e.key === ' ') setIsZoomOpen(true);
      if (e.key === 'u') handleUndo();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleDecision, viewMode, isZoomOpen]);

  const currentPhoto = photos[index];
  const progress = ((index + 1) / photos.length) * 100;

  return (
    <div className="min-h-screen bg-surface pt-24 pb-32">
      <Header 
        title={clientView === 'review' ? `REVIEW | ${project.name.toUpperCase()}` : `SELECTION | ${project.name.toUpperCase()}`} 
        onMenuClick={clientView === 'review' ? () => setClientView('selection') : onBack} 
        role="client" 
        activeView={clientView === 'profile' ? 'profile' : (clientView === 'galleries' ? 'galleries' : 'dashboard')}
        onNavigate={(v) => setClientView(v === 'profile' ? 'profile' : (v === 'galleries' ? 'galleries' : 'selection'))}
      />
      
      {/* Top Progress Bar */}
      {clientView === 'selection' && (
        <div className="fixed top-0 left-0 w-full h-1 bg-surface-container-low z-[60]">
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            className="h-full gold-gradient shadow-[0px_0px_10px_rgba(115,92,0,0.3)] transition-all duration-300"
          ></motion.div>
        </div>
      )}

      {clientView === 'selection' ? (
        <main className="max-w-7xl mx-auto px-4 flex flex-col items-center">
        <div className="flex justify-center gap-4 mb-2">
          <button 
            onClick={() => setViewMode('swipe')}
            className={`px-6 py-2 rounded-full font-label text-[10px] uppercase tracking-widest transition-all ${viewMode === 'swipe' ? 'gold-gradient text-white shadow-lg' : 'bg-surface-container-low text-secondary'}`}
          >
            Curator View
          </button>
          <button 
            onClick={() => setViewMode('grid')}
            className={`px-6 py-2 rounded-full font-label text-[10px] uppercase tracking-widest transition-all ${viewMode === 'grid' ? 'gold-gradient text-white shadow-lg' : 'bg-surface-container-low text-secondary'}`}
          >
            Grid Overview
          </button>
        </div>

        {viewMode === 'swipe' ? (
          <>
            <header className="text-center mb-10">
              <h1 className="font-headline text-3xl md:text-5xl text-on-surface font-light italic mb-2">Select your favorite moments</h1>
              <p className="font-label text-xs uppercase tracking-[0.4em] text-secondary/60">Curating your eternal story</p>
            </header>

            <div className="relative w-full max-w-md aspect-[3/4] md:h-[600px] flex items-center justify-center">
              {index < photos.length - 1 && (
                <div className="absolute w-[95%] h-[95%] rounded-2xl overflow-hidden bg-surface-container-low shadow-sm translate-y-4 scale-[0.98] -z-10 opacity-50">
                  <img src={photos[index+1].url} className="w-full h-full object-cover blur-sm" alt="Next moment" />
                </div>
              )}

              <AnimatePresence mode="wait">
                <PhotoCard 
                  key={currentPhoto.id}
                  photo={currentPhoto}
                  onSelect={() => handleDecision('selected')}
                  onReject={() => handleDecision('rejected')}
                />
              </AnimatePresence>
              
              <button 
                onClick={() => setIsZoomOpen(true)}
                className="absolute top-6 right-6 vellum-overlay w-12 h-12 rounded-full flex items-center justify-center text-primary shadow-lg hover:scale-110 active:scale-95 z-40"
              >
                <span className="material-symbols-outlined">zoom_in</span>
              </button>

              <div className="absolute -left-20 top-1/2 -translate-y-1/2 hidden lg:flex flex-col items-center opacity-20 hover:opacity-40 transition-opacity">
                <div 
                  onClick={() => handleDecision('rejected')} 
                  className="w-16 h-16 rounded-full border border-error flex items-center justify-center text-error mb-2 cursor-pointer transition-transform active:scale-90"
                >
                  <span className="material-symbols-outlined text-3xl">close</span>
                </div>
                <span className="font-label text-[10px] uppercase tracking-widest text-error">Reject</span>
              </div>
              <div className="absolute -right-20 top-1/2 -translate-y-1/2 hidden lg:flex flex-col items-center opacity-20 hover:opacity-40 transition-opacity">
                <div 
                  onClick={() => handleDecision('selected')} 
                  className="w-16 h-16 rounded-full gold-gradient flex items-center justify-center text-white mb-2 shadow-lg cursor-pointer transition-transform active:scale-90"
                >
                  <span className="material-symbols-outlined text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>favorite</span>
                </div>
                <span className="font-label text-[10px] uppercase tracking-widest text-primary">Select</span>
              </div>
            </div>
            
            {/* Quick Actions Under Card */}
            <div className="flex justify-center items-center gap-12 mt-8 md:hidden">
              <button 
                onClick={() => handleDecision('rejected')}
                className="w-16 h-16 rounded-full bg-error/10 text-error flex items-center justify-center shadow-premium active:scale-90 transition-all border border-error/10"
              >
                <span className="material-symbols-outlined text-3xl">close</span>
              </button>
              <button 
                onClick={handleUndo}
                className="w-12 h-12 rounded-full bg-surface-container-low text-secondary flex items-center justify-center shadow-premium active:scale-90 transition-all"
              >
                <span className="material-symbols-outlined">undo</span>
              </button>
              <button 
                onClick={() => handleDecision('selected')}
                className="w-16 h-16 rounded-full gold-gradient text-white flex items-center justify-center shadow-premium active:scale-90 transition-all"
              >
                <span className="material-symbols-outlined text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>favorite</span>
              </button>
            </div>
          </>
        ) : (
          <PhotoGrid 
            photos={photos} 
            selections={selections} 
            onToggleSelect={toggleSelectGrid} 
          />
        )}

        {/* Counter Chips */}
        <div className="mt-12 flex flex-wrap justify-center gap-4 w-full">
          <div className="bg-surface-container-low px-6 py-3 rounded-full flex items-center gap-3 border border-outline-variant/10">
            <span className="font-label text-[10px] uppercase tracking-widest text-secondary/60">Total</span>
            <span className="font-body font-bold text-on-surface">{photos.length}</span>
          </div>
          <div className="bg-primary-container/10 px-6 py-3 rounded-full flex items-center gap-3 border border-primary-container/20 shadow-premium">
            <span className="material-symbols-outlined text-primary text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>favorite</span>
            <span className="font-label text-[10px] uppercase tracking-widest text-primary font-bold">Selected</span>
            <span className="font-body font-bold text-primary">{selections.selected.length}</span>
          </div>
          <div className="bg-surface-container px-6 py-3 rounded-full flex items-center gap-3 border border-outline-variant/10">
            <span className="font-label text-[10px] uppercase tracking-widest text-on-surface-variant">Rejected</span>
            <span className="font-body font-bold text-on-surface-variant">{selections.rejected.length}</span>
          </div>
          <div className="bg-surface-container-lowest px-6 py-3 rounded-full flex items-center gap-3 border border-outline-variant/15 shadow-premium">
            <span className="font-label text-[10px] uppercase tracking-widest text-secondary/60">Pending</span>
            <span className="font-body font-bold text-secondary">{photos.length - selections.selected.length - selections.rejected.length}</span>
          </div>
        </div>

        <div className="mt-12 flex flex-col md:flex-row gap-4 items-center">
          <button 
            onClick={() => setClientView('review')}
            className="btn-premium gold-gradient text-white px-12 py-4 shadow-lg hover:shadow-primary/30 order-1 md:order-2"
          >
            Review & Finalize Selection
          </button>
          <button 
            onClick={onBack}
            className="px-8 py-4 rounded-full font-label text-[10px] uppercase tracking-widest text-secondary hover:bg-surface-container transition-colors order-2 md:order-1"
          >
            Save & Exit
          </button>
        </div>
      </main>
      ) : clientView === 'review' ? (
        <main className="max-w-7xl mx-auto px-4 pb-20">
          <header className="text-center mb-12">
            <h1 className="font-headline text-3xl md:text-5xl text-on-surface font-light italic mb-2">Final Review</h1>
            <p className="font-label text-xs uppercase tracking-[0.4em] text-secondary/60">One last look before the magic begins</p>
          </header>

          <div className="space-y-16">
            {/* Selected Section */}
            <section>
              <div className="flex items-center gap-4 mb-8">
                <div className="h-px flex-1 bg-outline-variant/20"></div>
                <h2 className="font-label text-[10px] uppercase tracking-[0.4em] text-primary font-bold">Your Selection ({selections.selected.length})</h2>
                <div className="h-px flex-1 bg-outline-variant/20"></div>
              </div>
              
              {selections.selected.length > 0 ? (
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
                  {photos.filter(p => selections.selected.includes(p.id)).map(photo => (
                    <div key={photo.id} className="relative group aspect-square rounded-xl overflow-hidden shadow-premium">
                      <img src={photo.url} alt="Selected" className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                        <button 
                          onClick={() => handleUpdateStatus(photo.id, 'rejected')}
                          className="w-10 h-10 rounded-full bg-error text-white flex items-center justify-center shadow-lg hover:scale-110 active:scale-95 transition-all"
                          title="Reject"
                        >
                          <span className="material-symbols-outlined text-sm">close</span>
                        </button>
                      </div>
                      <div className="absolute top-2 right-2 w-6 h-6 rounded-full gold-gradient flex items-center justify-center text-white shadow-md">
                        <span className="material-symbols-outlined text-[10px]" style={{ fontVariationSettings: "'FILL' 1" }}>favorite</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 vellum-overlay rounded-2xl border border-dashed border-outline-variant/30">
                  <p className="font-body text-secondary italic">No moments selected yet</p>
                </div>
              )}
            </section>

            {/* Rejected Section */}
            <section>
              <div className="flex items-center gap-4 mb-8">
                <div className="h-px flex-1 bg-outline-variant/20"></div>
                <h2 className="font-label text-[10px] uppercase tracking-[0.4em] text-on-surface-variant font-bold">Rejected Moments ({selections.rejected.length})</h2>
                <div className="h-px flex-1 bg-outline-variant/20"></div>
              </div>
              
              {selections.rejected.length > 0 ? (
                <div className="grid grid-cols-3 md:grid-cols-6 lg:grid-cols-8 gap-3 opacity-80">
                  {photos.filter(p => selections.rejected.includes(p.id)).map(photo => (
                    <div key={photo.id} className="relative group aspect-square rounded-lg overflow-hidden grayscale hover:grayscale-0 transition-all">
                      <img src={photo.url} alt="Rejected" className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <button 
                          onClick={() => handleUpdateStatus(photo.id, 'selected')}
                          className="w-8 h-8 rounded-full gold-gradient text-white flex items-center justify-center shadow-lg hover:scale-110 active:scale-95 transition-all"
                          title="Restore Selection"
                        >
                          <span className="material-symbols-outlined text-[10px]" style={{ fontVariationSettings: "'FILL' 1" }}>favorite</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="font-body text-secondary/40 text-xs italic uppercase tracking-widest">No moments rejected</p>
                </div>
              )}
            </section>
          </div>

          <div className="fixed bottom-0 left-0 w-full p-6 vellum-overlay border-t border-outline-variant/10 flex justify-center gap-4 z-50">
            <button 
              onClick={() => setClientView('selection')}
              className="px-8 py-4 rounded-full font-label text-[10px] uppercase tracking-widest text-secondary hover:bg-surface-container transition-colors"
            >
              Back to Selection
            </button>
            <button 
              onClick={() => onFinish({ selections, photos })}
              className="btn-premium gold-gradient text-white px-12 py-4 shadow-lg hover:shadow-primary/30"
              disabled={selections.selected.length === 0}
            >
              Confirm & Finalize Submission
            </button>
          </div>
        </main>
      ) : clientView === 'profile' ? (
        <ProfilePage 
          onLogout={onBack} 
          role="client"
          userProfile={{
            name: 'Aria & Ethan Montaigne',
            role: 'Client / Wedding Memories',
            email: 'aria.ethan@gmail.com',
            avatar: project.thumbnail,
            stats: [
              { label: 'Moments Selected', value: selections.selected.length },
              { label: 'Total Library', value: project.totalPhotos },
              { label: 'Event Date', value: project.date },
            ]
          }}
        />
      ) : (
        <GalleriesPage projects={[project]} />
      )}

      <ZoomModal 
        photos={photos} 
        currentIndex={index} 
        isOpen={isZoomOpen} 
        onClose={() => setIsZoomOpen(false)} 
        onNext={() => {
          if (index < photos.length - 1) setIndex(prev => prev + 1);
        }}
        onPrev={() => {
          if (index > 0) setIndex(prev => prev - 1);
        }}
      />
    </div>
  );
};

export default ClientSelection;

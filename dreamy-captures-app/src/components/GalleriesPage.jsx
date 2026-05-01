import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ZoomModal from './ZoomModal';

const GalleriesPage = ({ projects, onBack, initialProject = null }) => {
  const [selectedProject, setSelectedProject] = useState(initialProject);
  const [zoomIndex, setZoomIndex] = useState(-1);

  const handleProjectClick = (project) => {
    setSelectedProject(project);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBack = () => {
    if (selectedProject && !initialProject) {
      setSelectedProject(null);
    } else if (onBack) {
      onBack();
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 md:px-12 py-12 min-h-screen">
      <AnimatePresence mode="wait">
        {!selectedProject ? (
          <motion.div 
            key="list"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <header className="mb-12">
              <h2 className="font-headline text-4xl lg:text-5xl text-on-surface font-light">Project Galleries</h2>
              <p className="text-secondary mt-2 font-light tracking-wide italic">Exploring the archives of timeless moments.</p>
            </header>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
              {projects.map((project, index) => (
                <motion.div 
                  key={project.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.1 }}
                  onClick={() => handleProjectClick(project)}
                  className="group relative flex flex-col bg-surface-container-lowest rounded-3xl overflow-hidden shadow-premium border border-outline-variant/15 transition-all duration-300 hover:shadow-[0px_20px_40px_rgba(0,0,0,0.1)] cursor-pointer h-96"
                >
                  <img 
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" 
                    src={project.thumbnail} 
                    alt={project.name} 
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-80 group-hover:opacity-60 transition-opacity"></div>
                  <div className="absolute bottom-6 left-6 right-6 flex flex-col">
                    <span className="text-[9px] font-bold tracking-[0.2em] uppercase text-white/60 mb-2">
                      {project.date}
                    </span>
                    <h3 className="font-headline text-xl text-white mb-4 line-clamp-2">{project.name}</h3>
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/10">
                        <span className="text-[10px] uppercase font-bold tracking-widest text-white">{project.totalPhotos} Assets</span>
                      </div>
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center bg-white/20 text-white group-hover:bg-primary transition-all`}>
                        <span className="material-symbols-outlined text-sm">arrow_forward</span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        ) : (
          <motion.div 
            key="detail"
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -50 }}
            className="space-y-12"
          >
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-outline-variant/10 pb-8">
              <div className="flex items-center gap-6">
                <button 
                  onClick={handleBack}
                  className="w-12 h-12 rounded-full border border-outline-variant/20 flex items-center justify-center text-secondary hover:bg-surface-container transition-colors group"
                >
                  <span className="material-symbols-outlined group-hover:-translate-x-1 transition-transform">arrow_back</span>
                </button>
                <div>
                  <h2 className="font-headline text-3xl text-on-surface">{selectedProject.name}</h2>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-secondary mt-1">{selectedProject.date} &bull; {selectedProject.totalPhotos} Captures</p>
                </div>
              </div>
            </header>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {selectedProject.photos.map((photo, i) => (
                <motion.div 
                  key={photo.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.05 }}
                  onClick={() => setZoomIndex(i)}
                  className="aspect-square rounded-2xl overflow-hidden cursor-zoom-in group shadow-sm border border-outline-variant/10 relative"
                >
                  <img src={photo.url} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" alt="Moment" />
                  <div className="absolute inset-0 bg-black/5 group-hover:bg-transparent transition-colors"></div>
                  
                  {/* Status Badge */}
                  {photo.status && photo.status !== 'pending' && (
                    <div className={`absolute top-3 right-3 px-2 py-1 rounded-lg backdrop-blur-md border border-white/20 text-[8px] font-black uppercase tracking-widest shadow-lg ${photo.status === 'selected' ? 'bg-primary/80 text-white' : 'bg-error/80 text-white'}`}>
                      {photo.status === 'selected' ? 'Selected' : 'Rejected'}
                    </div>
                  )}

                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <span className="material-symbols-outlined text-white text-3xl drop-shadow-lg">zoom_in</span>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <ZoomModal 
        photos={selectedProject?.photos || []} 
        currentIndex={zoomIndex} 
        isOpen={zoomIndex !== -1} 
        onClose={() => setZoomIndex(-1)}
        onNext={() => setZoomIndex(prev => (prev + 1) % selectedProject.photos.length)}
        onPrev={() => setZoomIndex(prev => (prev - 1 + selectedProject.photos.length) % selectedProject.photos.length)}
      />
    </div>
  );
};

export default GalleriesPage;

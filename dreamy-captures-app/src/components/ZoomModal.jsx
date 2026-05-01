import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const ZoomModal = ({ photos = [], currentIndex = 0, isOpen, onClose, onNext, onPrev }) => {
  const photo = photos[currentIndex];
  if (!photo) return null;

  const handleDragEnd = (event, info) => {
    if (info.offset.x < -100) {
      onNext && onNext();
    } else if (info.offset.x > 100) {
      onPrev && onPrev();
    }
  };

  React.useEffect(() => {
    const handleKeyDown = (e) => {
      if (!isOpen) return;
      if (e.key === 'ArrowRight') onNext && onNext();
      if (e.key === 'ArrowLeft') onPrev && onPrev();
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onNext, onPrev, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-0 md:p-4 overflow-hidden">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/95 backdrop-blur-xl cursor-zoom-out"
          ></motion.div>

          <div className="relative w-full max-w-5xl h-full flex items-center justify-center overflow-hidden">
            <AnimatePresence initial={false} mode="wait">
              <motion.div 
                key={photo.id}
                initial={{ x: 300, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: -300, opacity: 0 }}
                transition={{ 
                  x: { type: "spring", stiffness: 300, damping: 30 },
                  opacity: { duration: 0.2 }
                }}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                onDragEnd={handleDragEnd}
                className="absolute inset-0 flex items-center justify-center p-4 touch-none"
              >
                <img 
                  src={photo.url} 
                  alt="High Res" 
                  className="max-w-full max-h-full object-contain pointer-events-none select-none drop-shadow-2xl rounded-lg"
                />
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="absolute bottom-10 left-1/2 -translate-x-1/2 vellum-overlay px-6 py-2 rounded-full border border-white/10 shadow-lg text-primary text-xs font-bold tracking-widest uppercase z-[220]">
            {currentIndex + 1} / {photos.length}
          </div>

          <button 
            onClick={onClose}
            className="absolute top-6 right-6 w-12 h-12 rounded-full vellum-overlay flex items-center justify-center text-primary shadow-lg hover:scale-110 transition-transform active:scale-95 z-[220]"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>
      )}
    </AnimatePresence>
  );
};

export default ZoomModal;

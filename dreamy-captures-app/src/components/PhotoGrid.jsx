import React from 'react';
import { motion } from 'framer-motion';

const PhotoGrid = ({ photos, selections, onToggleSelect }) => {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 w-full">
      {photos.map((photo, index) => {
        const isSelected = selections.selected.includes(photo.id);
        const isRejected = selections.rejected.includes(photo.id);

        return (
          <motion.div 
            key={photo.id}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.05 }}
            className="relative aspect-square rounded-xl overflow-hidden group cursor-pointer shadow-premium"
            onClick={() => onToggleSelect(photo.id)}
          >
            <img src={photo.url} alt="Gallery" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
            
            <div className={`absolute inset-0 transition-opacity duration-300 ${isSelected ? 'bg-primary/20 opacity-100' : 'bg-black/0 opacity-0 group-hover:opacity-100 group-hover:bg-black/20'}`}></div>

            <div className="absolute top-2 right-2 flex gap-2">
              {isSelected && (
                <div className="w-8 h-8 rounded-full gold-gradient flex items-center justify-center text-white shadow-lg">
                  <span className="material-symbols-outlined text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>favorite</span>
                </div>
              )}
              {isRejected && (
                <div className="w-8 h-8 rounded-full bg-error flex items-center justify-center text-white shadow-lg">
                  <span className="material-symbols-outlined text-sm">close</span>
                </div>
              )}
            </div>

            <div className="absolute bottom-2 left-2 vellum-overlay px-2 py-1 rounded text-[8px] uppercase tracking-widest text-primary font-bold">
              #{photo.id}
            </div>
          </motion.div>
        );
      })}
    </div>
  );
};

export default PhotoGrid;

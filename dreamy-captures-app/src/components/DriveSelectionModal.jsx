import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { listDriveFiles } from '../utils/googleDrive';

const DriveSelectionModal = ({ isOpen, onClose, onImport, accessToken }) => {
  const [currentFolder, setCurrentFolder] = useState({ id: 'root', name: 'Google Drive' });
  const [folderHistory, setFolderHistory] = useState([]);
  const [driveItems, setDriveItems] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedItems, setSelectedItems] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isOpen) {
      fetchFiles(currentFolder.id);
    }
  }, [isOpen, currentFolder.id]);

  const fetchFiles = async (folderId) => {
    setIsLoading(true);
    setError(null);
    console.log('[DriveModal] fetchFiles called, accessToken:', accessToken ? 'present (' + accessToken.substring(0, 10) + '...)' : 'MISSING');
    
    if (!accessToken) {
      setError('No access token. Please disconnect from Dashboard and reconnect Google Drive.');
      setIsLoading(false);
      return;
    }
    
    try {
      const files = await listDriveFiles(folderId, accessToken);
      console.log('[DriveModal] Files loaded:', files.length);
      setDriveItems(files);
    } catch (err) {
      console.error('[DriveModal] Error fetching drive files:', err);
      // We stringify the exact error properties to be 100% sure what the issue is.
      const errorStr = err?.message || err?.toString() || JSON.stringify(err);
      setError(`Error: ${errorStr}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggle = (id) => {
    const item = driveItems.find(i => i.id === id);
    if (item.type === 'folder') {
      // Navigate into folder
      setFolderHistory(prev => [...prev, currentFolder]);
      setCurrentFolder({ id: item.id, name: item.name });
    } else {
      // Toggle selection
      setSelectedItems(prev => 
        prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
      );
    }
  };

  const handleSelectAll = () => {
    const fileIds = driveItems.filter(item => item.type !== 'folder').map(item => item.id);
    if (fileIds.length === 0) return;
    
    const allSelected = fileIds.every(id => selectedItems.includes(id));
    
    if (allSelected) {
      // Deselect all
      setSelectedItems(prev => prev.filter(id => !fileIds.includes(id)));
    } else {
      // Select all
      setSelectedItems(prev => {
        const newSelection = new Set(prev);
        fileIds.forEach(id => newSelection.add(id));
        return Array.from(newSelection);
      });
    }
  };

  const navigateBack = () => {
    if (folderHistory.length > 0) {
      const prevFolder = folderHistory[folderHistory.length - 1];
      setFolderHistory(prev => prev.slice(0, -1));
      setCurrentFolder(prevFolder);
    }
  };

  const handleImport = () => {
    const itemsToImport = selectedItems.map(id => driveItems.find(item => item.id === id)).filter(Boolean);
    onImport(itemsToImport);
    setSelectedItems([]);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-on-surface/30 backdrop-blur-xl"
          ></motion.div>
          <motion.div 
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            className="relative glass-card p-0 rounded-3xl w-full max-w-4xl shadow-[0px_40px_80px_rgba(115,92,0,0.2)] overflow-hidden flex flex-col h-[600px] border border-white/20"
          >
            {/* Header */}
            <div className="bg-surface-container-low p-6 border-b border-outline-variant/20 flex justify-between items-center">
              <div className="flex items-center gap-4">
                {folderHistory.length > 0 && (
                  <button onClick={navigateBack} className="w-8 h-8 rounded-full hover:bg-surface-container flex items-center justify-center text-primary">
                    <span className="material-symbols-outlined">arrow_back</span>
                  </button>
                )}
                <div>
                  <h2 className="font-headline text-2xl text-primary font-light italic">Drive Browser</h2>
                  <div className="flex gap-2 mt-1 items-center">
                    <span className="text-[10px] uppercase font-bold tracking-widest text-secondary/60">
                      {folderHistory.map(f => f.name).join(' / ')} {folderHistory.length > 0 ? '/' : ''} {currentFolder.name}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-4">
                {driveItems.filter(i => i.type !== 'folder').length > 0 && (
                  <button 
                    onClick={handleSelectAll} 
                    className="px-4 py-2 bg-surface-container rounded-full text-[10px] text-primary font-bold uppercase tracking-widest hover:bg-primary/10 transition-all border border-outline-variant/30 flex items-center gap-1.5 shadow-sm"
                  >
                    <span className="material-symbols-outlined text-[14px]">
                      {driveItems.filter(i => i.type !== 'folder').every(id => selectedItems.includes(id.id)) ? 'deselect' : 'select_all'}
                    </span>
                    {driveItems.filter(i => i.type !== 'folder').every(id => selectedItems.includes(id.id)) ? 'Deselect All' : 'Select All'}
                  </button>
                )}
                <button onClick={onClose} className="w-10 h-10 rounded-full hover:bg-surface-container transition-colors flex items-center justify-center text-primary">
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>
            </div>

            {/* Browser Body */}
            <div className="flex-grow overflow-y-auto p-8">
              {isLoading ? (
                <div className="h-full flex flex-col items-center justify-center space-y-4">
                  <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
                  <p className="text-sm font-body text-secondary italic">Syncing with Google Drive...</p>
                </div>
              ) : error ? (
                <div className="h-full flex flex-col items-center justify-center text-center space-y-4">
                  <span className="material-symbols-outlined text-4xl text-error">error</span>
                  <div className="space-y-1">
                    <p className="text-secondary max-w-xs">{error}</p>
                    <p className="text-[8px] text-secondary/40 font-mono tracking-tighter">Debug Trace: TOKEN_{accessToken?.substring(0, 8)}...</p>
                  </div>
                  <button onClick={() => fetchFiles(currentFolder.id)} className="text-primary font-bold uppercase text-[10px] tracking-widest hover:underline">Retry Connection</button>
                </div>
              ) : driveItems.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center space-y-2">
                  <span className="material-symbols-outlined text-4xl text-outline-variant">folder_open</span>
                  <p className="text-secondary font-body italic">This folder is empty</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                  {driveItems.map((item) => (
                    <div 
                      key={item.id} 
                      onClick={() => handleToggle(item.id)}
                      className={`group relative flex flex-col items-center p-4 rounded-2xl border transition-all cursor-pointer ${selectedItems.includes(item.id) ? 'bg-primary/5 border-primary shadow-sm' : 'border-outline-variant/10 hover:border-primary/20 hover:bg-white/40'}`}
                    >
                      {item.type === 'folder' ? (
                        <div className="w-20 h-20 bg-primary-fixed/20 rounded-xl flex items-center justify-center mb-4 transition-transform group-hover:scale-110 shadow-sm border border-primary/10">
                          <span className="material-symbols-outlined text-4xl text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>folder</span>
                        </div>
                      ) : (
                        <div className="w-20 h-20 rounded-xl overflow-hidden mb-4 shadow-sm border border-outline-variant/10 transition-transform group-hover:scale-110">
                          {item.thumbnail ? (
                            <img src={item.thumbnail} alt={item.name} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full bg-surface-container flex items-center justify-center text-outline">
                              <span className="material-symbols-outlined">image</span>
                            </div>
                          )}
                          <div className="absolute top-2 right-2 flex items-center justify-center">
                            <div className={`w-5 h-5 rounded-full border border-white flex items-center justify-center transition-all ${selectedItems.includes(item.id) ? 'bg-primary shadow-md' : 'bg-white/40 backdrop-blur-sm shadow-sm'}`}>
                              {selectedItems.includes(item.id) && <span className="material-symbols-outlined text-[10px] text-white">check</span>}
                            </div>
                          </div>
                        </div>
                      )}
                      <span className="text-[11px] font-label font-semibold text-on-surface-variant truncate w-full text-center tracking-wide">{item.name}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="bg-surface-container-low p-6 border-t border-outline-variant/20 flex justify-between items-center bg-white/40 backdrop-blur-sm">
              <span className="text-[10px] uppercase font-bold tracking-[0.2em] text-secondary">
                {selectedItems.length} High-Res assets selected
              </span>
              <button 
                onClick={handleImport}
                disabled={selectedItems.length === 0}
                className="btn-premium gold-gradient text-white px-10 py-3 text-[10px] disabled:opacity-50 transition-all hover:scale-105 active:scale-95 shadow-lg"
              >
                Direct Sync with Project
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default DriveSelectionModal;

import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import DriveSelectionModal from './DriveSelectionModal';

const CreateProjectModal = ({ isOpen, onClose, onSave, isConnected = false, accessToken, projects = [] }) => {
  const [isDrivePickerOpen, setIsDrivePickerOpen] = useState(false);
  const [importedCount, setImportedCount] = useState(0);
  const [localFileCount, setLocalFileCount] = useState(0);
  const [localFiles, setLocalFiles] = useState([]);
  const [importedDriveFiles, setImportedDriveFiles] = useState([]);
  const fileInputRef = useRef(null);
  const [formData, setFormData] = useState({
    name: '',
    date: '',
    code: '',
    totalPhotos: 0
  });

  const [allowedEmails, setAllowedEmails] = useState([]);
  const [currentEmail, setCurrentEmail] = useState('');

  // Uniqueness validation
  const isPasskeyUsed = formData.code.length > 0 && projects.some(p => p.clientCode === formData.code);
  const isEmailUsedByOther = (email) => projects.some(p => p.allowedEmails && p.allowedEmails.includes(email.toLowerCase()));

  const handleAddEmail = (e) => {
    e.preventDefault();
    const email = currentEmail.trim().toLowerCase();
    if (!email) return;
    
    // Basic email validation
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      alert("Please enter a valid email address.");
      return;
    }

    if (allowedEmails.includes(email)) {
      alert("This email is already added to the current project.");
      return;
    }

    if (isEmailUsedByOther(email)) {
      alert(`The email ${email} is already registered to another project. Please use a unique email.`);
      return;
    }

    if (allowedEmails.length >= 5) {
      alert("You can add a maximum of 5 authorized emails.");
      return;
    }

    setAllowedEmails([...allowedEmails, email]);
    setCurrentEmail('');
  };

  const removeEmail = (email) => {
    setAllowedEmails(allowedEmails.filter(e => e !== email));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (allowedEmails.length === 0) {
      alert("Please provide at least one authorized client email.");
      return;
    }

    const uploadedPhotos = localFiles.map((file, i) => {
      const fileUrl = URL.createObjectURL(file);
      return {
        id: `local-${Math.random().toString(36).substr(2, 9)}-${i}`,
        url: fileUrl,
        originalUrl: fileUrl,
        name: file.name,
        status: 'pending'
      };
    });
    
    const combinedPhotos = [...uploadedPhotos, ...importedDriveFiles];

    onSave({
      ...formData,
      clientCode: formData.code,
      allowedEmails: allowedEmails,
      totalPhotos: combinedPhotos.length,
      id: 'p' + Math.random().toString(36).substr(2, 9),
      thumbnail: combinedPhotos.length > 0 ? combinedPhotos[0].url : 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&q=80&w=800',
      status: 'Uploading',
      selected: 0,
      rejected: 0,
      pending: combinedPhotos.length,
      photos: combinedPhotos
    });
    
    setLocalFiles([]);
    setImportedDriveFiles([]);
    setLocalFileCount(0);
    setImportedCount(0);
    setAllowedEmails([]);
    setCurrentEmail('');
    setFormData({name: '', date: '', code: '', totalPhotos: 0});
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-on-surface/20 backdrop-blur-md"
          ></motion.div>
          <motion.div 
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            className="relative glass-card p-10 rounded-3xl w-full max-w-xl shadow-premium border border-outline-variant/15 max-h-[90vh] overflow-y-auto"
          >
            <h2 className="font-headline text-3xl text-on-surface mb-8 font-light italic">Initialize New Project</h2>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <label className="font-label text-xs uppercase tracking-widest text-secondary font-bold">Client Event Name</label>
                <input 
                  required
                  type="text" 
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="w-full py-4 bg-surface-container-low border-b border-outline-variant/40 focus:border-primary focus:ring-0 rounded-t-xl transition-all font-body text-sm outline-none px-4"
                  placeholder="e.g. Aria & Ethan's Wedding"
                />
              </div>
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="font-label text-xs uppercase tracking-widest text-secondary font-bold">Event Date</label>
                  <input 
                    required
                    type="date" 
                    value={formData.date}
                    onChange={(e) => setFormData({...formData, date: e.target.value})}
                    className="w-full py-4 bg-surface-container-low border-b border-outline-variant/40 focus:border-primary focus:ring-0 rounded-t-xl transition-all font-body text-sm outline-none px-4"
                  />
                </div>
                <div className="space-y-2">
                  <label className={`font-label text-xs uppercase tracking-widest font-bold transition-colors ${isPasskeyUsed ? 'text-error animate-pulse' : 'text-secondary'}`}>
                    Selection Passkey
                  </label>
                  <div className="relative">
                    <input 
                      required
                      type="text" 
                      value={formData.code}
                      onChange={(e) => setFormData({...formData, code: e.target.value.toUpperCase()})}
                      className={`w-full py-4 bg-surface-container-low border-b focus:ring-0 rounded-t-xl transition-all font-body text-sm outline-none px-4 uppercase tracking-[0.2em] ${isPasskeyUsed ? 'border-error text-error placeholder:text-error/30' : 'border-outline-variant/40 focus:border-primary'}`}
                      placeholder="ARIA2023"
                    />
                    {isPasskeyUsed && (
                      <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 text-error">
                        <span className="material-symbols-outlined text-sm">warning</span>
                        <span className="text-[8px] font-black uppercase tracking-tighter">Already Used</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <label className="font-label text-xs uppercase tracking-widest text-secondary font-bold px-4">Authorized Client Emails</label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <input 
                      type="email"
                      value={currentEmail}
                      onChange={(e) => setCurrentEmail(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleAddEmail(e)}
                      className={`w-full py-4 bg-surface-container-low border-b focus:ring-0 rounded-t-xl transition-all font-body text-sm outline-none px-4 ${isEmailUsedByOther(currentEmail) ? 'border-error text-error' : 'border-outline-variant/40 focus:border-primary'}`}
                      placeholder="client@example.com"
                    />
                    {isEmailUsedByOther(currentEmail) && (
                      <div className="absolute right-3 top-1/2 -translate-y-1/2 text-error">
                        <span className="material-symbols-outlined text-xs">block</span>
                      </div>
                    )}
                  </div>
                  <button 
                    type="button"
                    onClick={handleAddEmail}
                    disabled={!currentEmail || allowedEmails.length >= 5 || isEmailUsedByOther(currentEmail)}
                    className={`px-6 rounded-xl transition-all flex items-center justify-center ${!currentEmail || allowedEmails.length >= 5 || isEmailUsedByOther(currentEmail) ? 'bg-surface-container text-secondary/30' : 'gold-gradient text-white shadow-md hover:scale-105 active:scale-95'}`}
                  >
                    <span className="material-symbols-outlined text-base">add</span>
                  </button>
                </div>
                {isEmailUsedByOther(currentEmail) && (
                   <p className="text-[8px] text-error font-black uppercase tracking-widest px-4">This email is already registered to another project. Use unique email.</p>
                )}
                
                {/* Email List Rendering */}
                <div className="flex flex-wrap gap-2 px-2">
                  <AnimatePresence>
                    {allowedEmails.map(email => (
                      <motion.div 
                        key={email}
                        initial={{ scale: 0.8, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.8, opacity: 0 }}
                        className="flex items-center gap-2 bg-primary/5 border border-primary/20 px-3 py-1.5 rounded-full"
                      >
                        <span className="text-[10px] font-bold text-primary truncate max-w-[150px]">{email}</span>
                        <button 
                          type="button"
                          onClick={() => removeEmail(email)}
                          className="hover:text-error transition-colors"
                        >
                          <span className="material-symbols-outlined text-xs">close</span>
                        </button>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                  {allowedEmails.length === 0 && (
                    <p className="text-[9px] text-secondary/40 italic">No authorized emails added yet (max 5).</p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <label className="font-label text-xs uppercase tracking-widest text-secondary font-bold px-4">Live Asset Count</label>
                <div className="w-full py-4 bg-surface-container-low border-b border-outline-variant/20 rounded-t-xl px-4 flex items-center justify-between">
                  <span className="text-sm font-body text-secondary italic">Assets to be indexed:</span>
                  <span className="font-body font-bold text-primary tracking-widest bg-primary/5 px-4 py-1 rounded-full border border-primary/20">
                    {localFileCount + importedCount} Items
                  </span>
                </div>
              </div>
              
              <div className="space-y-4">
                <label className="font-label text-xs uppercase tracking-widest text-secondary font-bold">Import Assets</label>
                <div className="grid grid-cols-2 gap-4">
                  <div 
                    onClick={() => fileInputRef.current.click()}
                    className={`flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-2xl transition-all cursor-pointer ${localFileCount > 0 ? 'border-primary/40 bg-primary/5 hover:bg-primary/10' : 'border-outline-variant/30 hover:border-primary/20 bg-white/20'}`}
                  >
                    <span className={`material-symbols-outlined text-2xl mb-2 ${localFileCount > 0 ? 'text-primary' : 'text-secondary'}`} style={localFileCount > 0 ? { fontVariationSettings: "'FILL' 1" } : {}}>upload_file</span>
                    <span className={`text-[10px] font-bold uppercase tracking-widest ${localFileCount > 0 ? 'text-primary' : 'text-secondary'}`}>{localFileCount > 0 ? `${localFileCount} Photos Ready` : 'Local Disk'}</span>
                  </div>
                  <div 
                    onClick={() => isConnected && setIsDrivePickerOpen(true)}
                    className={`flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-2xl transition-all cursor-pointer ${isConnected ? 'border-primary/40 bg-primary/5 hover:bg-primary/10' : 'border-outline-variant/20 bg-surface-container-low opacity-50 cursor-not-allowed'}`}
                  >
                    <span className="material-symbols-outlined text-2xl text-primary mb-2" style={isConnected ? { fontVariationSettings: "'FILL' 1" } : {}}>cloud_upload</span>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-primary">{importedCount > 0 ? `${importedCount} Items Ready` : 'Google Drive'}</span>
                  </div>
                </div>
                {!isConnected && (
                  <p className="text-[9px] text-on-surface/40 italic flex items-center gap-1">
                    <span className="material-symbols-outlined text-xs">info</span>
                    Connect Google Drive in dashboard to import high-res assets.
                  </p>
                )}
              </div>

              <div className="pt-6 flex gap-4">
                <button 
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-4 border border-outline-variant/30 rounded-full font-label text-[10px] uppercase tracking-widest text-secondary hover:bg-surface-container transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="btn-premium gold-gradient text-white flex-1 py-4 shadow-lg"
                >
                  Create & Link Gallery
                </button>
              </div>
            </form>
          </motion.div>
          <DriveSelectionModal 
            isOpen={isDrivePickerOpen} 
            onClose={() => setIsDrivePickerOpen(false)}
            accessToken={accessToken}
            onImport={(items) => {
              setImportedCount(items.length);
              // Map drive items to photo objects
              const drivePhotos = items.map(item => ({
                id: `drive-${item.id}`,
                url: item.thumbnail || 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&q=80&w=800',
                originalUrl: item.url || item.thumbnail,
                name: item.name,
                status: 'pending'
              }));
              setImportedDriveFiles(drivePhotos);
              setFormData(prev => ({...prev, totalPhotos: (localFileCount + items.length)}));
              setIsDrivePickerOpen(false);
            }}
          />
          <input 
            type="file" 
            ref={fileInputRef} 
            multiple 
            accept="image/*" 
            className="hidden" 
            onChange={(e) => {
              const files = Array.from(e.target.files);
              setLocalFiles(files);
              const count = files.length;
              setLocalFileCount(count);
              setFormData(prev => ({...prev, totalPhotos: (count + importedCount)}));
            }}
          />
        </div>
      )}
    </AnimatePresence>
  );
};

export default CreateProjectModal;

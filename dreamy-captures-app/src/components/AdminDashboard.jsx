import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Header from './Header';
import CreateProjectModal from './CreateProjectModal';
import DriveSelectionModal from './DriveSelectionModal';
import { useDrive } from '../hooks/useDrive';
import AnalyticsPage from './AnalyticsPage';
import GalleriesPage from './GalleriesPage';
import ProfilePage from './ProfilePage';
import { bundlePhotosToZip } from '../utils/exportUtils';

const AdminDashboard = ({ 
  user, profile, setProfile, 
  studioLogo, setStudioLogo, 
  brandTone, setBrandTone,
  projects, setProjects, 
  onCreateProject, onDeleteProject, 
  onBack, notifications = [], 
  setNotifications, onLogout 
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [downloadingProject, setDownloadingProject] = useState(null);
  const [adminView, setAdminView] = useState('dashboard'); // dashboard, galleries, analytics
  const [selectedProject, setSelectedProject] = useState(null);
  const [isAddPhotosOpen, setIsAddPhotosOpen] = useState(false);
  const [exportProgress, setExportProgress] = useState({ current: 0, total: 0 });
  const { isConnected, accessToken, connectDrive, disconnectDrive, isGsiLoaded } = useDrive();

  const handleDeleteProject = (e, projectId) => {
    e.stopPropagation();
    if (window.confirm('Are you sure you want to delete this project? This action cannot be undone.')) {
      onDeleteProject(projectId);
      if (selectedProject?.id === projectId) setSelectedProject(null);
    }
  };

  const filteredProjects = projects.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleDownload = async (e, project) => {
    e.stopPropagation(); // Avoid triggering card click
    
    const isNative = window.Capacitor && window.Capacitor.getPlatform() !== 'web';
    let Filesystem, Share, Directory, Encoding;
    if (isNative) {
      try {
        const fsMod = await import('@capacitor/filesystem');
        const shMod = await import('@capacitor/share');
        Filesystem = fsMod.Filesystem;
        Directory = fsMod.Directory;
        Encoding = fsMod.Encoding;
        Share = shMod.Share;
      } catch (e) {
        console.warn('Capacitor modules not found, falling back to web');
      }
    }

    if (project.pending > 0) {
      alert(`Download restricted. The client still has ${project.pending} photos pending selection.`);
      return;
    }

    const selectedPhotos = project.photos.filter(p => p.status === 'selected' || p.selected);
    if (selectedPhotos.length === 0) {
      alert('No photos selected for download.');
      return;
    }

    setDownloadingProject(project);
    setExportProgress({ current: 0, total: selectedPhotos.length });

    try {
      // 1. Generate the Selection Report content
      const rejected = project.photos.filter(p => p.status === 'rejected');
      const reportHeader = `========================================\nDREAMY CAPTURES | SELECTION REPORT\n========================================\n\n`;
      const projectDetails = `Project: ${project.name}\nDate: ${project.date}\nClient Code: ${project.clientCode}\n\n`;
      const tallySummary = `--- TALLY SUMMARY ---\nTotal Assets: ${project.totalPhotos}\nSelected: ${selectedPhotos.length}\nRejected: ${rejected.length}\n\n`;
      const selectionList = `--- SELECTED ASSET IDs ---\n${selectedPhotos.length > 0 ? selectedPhotos.map(p => p.id).join('\n') : '(None)'}\n\n`;
      const content = reportHeader + projectDetails + tallySummary + selectionList;
      
      // 2. Bundle Photos into ZIP
      const zipBlob = await bundlePhotosToZip(selectedPhotos, project.name, content, (current, total) => {
        setExportProgress({ current, total });
      });

      const fileName = `${project.name.replace(/\s+/g, '_')}_Master_Export.zip`;

      if (isNative && Filesystem) {
        // For mobile, convert blob to base64 and write to filesystem
        const reader = new FileReader();
        reader.onloadend = async () => {
          const base64data = reader.result.split(',')[1];
          try {
            const result = await Filesystem.writeFile({
              path: fileName,
              data: base64data,
              directory: Directory.Documents,
            });
            
            await Share.share({
              title: 'Dreamy Captures Export',
              text: `Selection bundle for ${project.name}`,
              url: result.uri,
              dialogTitle: 'Save Photo Bundle',
            });
          } catch (error) {
            console.error('Mobile download error:', error);
            alert('Mobile storage error: ' + error.message);
          }
          setTimeout(() => setDownloadingProject(null), 1000);
        };
        reader.readAsDataURL(zipBlob);
      } else {
        // For web, trigger download
        const url = URL.createObjectURL(zipBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(url), 100);
        setTimeout(() => setDownloadingProject(null), 1000);
      }
    } catch (error) {
      console.error('Export failed:', error);
      alert('Failed to generate export bundle. Please try again.');
      setDownloadingProject(null);
    }
  };

  const handleUpdateProjectPhotos = (newDriveItems) => {
    if (!selectedProject) return;

    const newPhotos = newDriveItems.map(item => ({
      id: item.id,
      url: item.url || item.thumbnail, // Fallback to thumbnail if high-res not immediately fetched
      status: 'pending'
    }));

    // Merge without duplicates
    const existingIds = new Set(selectedProject.photos.map(p => p.id));
    const uniqueNewPhotos = newPhotos.filter(p => !existingIds.has(p.id));

    if (uniqueNewPhotos.length === 0) {
      alert("All selected photos already exist in this project.");
      setIsAddPhotosOpen(false);
      return;
    }

    const updatedPhotos = [...selectedProject.photos, ...uniqueNewPhotos];
    const updatedProject = {
      ...selectedProject,
      photos: updatedPhotos,
      totalPhotos: updatedPhotos.length,
      selected: updatedPhotos.filter(ph => ph.status === 'selected').length,
      rejected: updatedPhotos.filter(ph => ph.status === 'rejected').length,
      pending: updatedPhotos.length - updatedPhotos.filter(ph => ph.status === 'selected' || ph.status === 'rejected').length
    };

    const updatedProjects = projects.map(p => p.id === selectedProject.id ? updatedProject : p);
    setProjects(updatedProjects);
    localStorage.setItem('dreamy_projects', JSON.stringify(updatedProjects));
    setSelectedProject(updatedProject);
    setIsAddPhotosOpen(false);
    alert(`Successfully added ${uniqueNewPhotos.length} new photos to the project.`);
  };

  const handleMarkRead = (id) => {
    const updated = notifications.map(n => 
      n.id === id ? { ...n, unread: false } : n
    );
    setNotifications(updated);
  };

  const fileInputRef = useRef(null);

  const handleLocalUpload = (e) => {
    if (!selectedProject) return;
    const files = Array.from(e.target.files);
    
    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const newPhoto = {
          id: `local-${Date.now()}-${Math.random()}`,
          url: event.target.result,
          status: 'pending'
        };
        
        const updatedPhotos = [...selectedProject.photos, newPhoto];
        const updatedProject = {
          ...selectedProject,
          photos: updatedPhotos,
          totalPhotos: updatedPhotos.length,
          selected: updatedPhotos.filter(ph => ph.status === 'selected').length,
          rejected: updatedPhotos.filter(ph => ph.status === 'rejected').length,
          pending: updatedPhotos.length - updatedPhotos.filter(ph => ph.status === 'selected' || ph.status === 'rejected').length
        };
        
        const updatedProjects = projects.map(p => p.id === selectedProject.id ? updatedProject : p);
        setProjects(updatedProjects);
        localStorage.setItem('dreamy_projects', JSON.stringify(updatedProjects));
        setSelectedProject(updatedProject);
      };
      reader.readAsDataURL(file);
    });
  };

  return (
    <div className="min-h-screen bg-background pt-20 pb-32 md:pt-24">
      <Header 
        user={user}
        title={selectedProject ? selectedProject.name : (adminView === 'dashboard' ? "STUDIO COMMAND" : adminView.toUpperCase())}
        activeView={adminView}
        onNavigate={(view) => {
          setAdminView(view);
          setSelectedProject(null);
        }}
        onMenuClick={() => selectedProject ? setSelectedProject(null) : onBack()} 
        isConnected={isConnected} 
        notifications={notifications}
        onMarkRead={handleMarkRead}
        studioLogo={studioLogo}
        userProfile={profile}
      />
      
      <input 
        type="file" 
        multiple 
        accept="image/*" 
        className="hidden" 
        ref={fileInputRef}
        onChange={handleLocalUpload}
      />
      
      {adminView === 'dashboard' && (
        <main className="px-4 md:px-12 max-w-7xl mx-auto mb-12">
          {!selectedProject ? (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8 md:mb-12">
                <div>
                  <h2 className="font-headline text-3xl md:text-5xl text-on-surface font-light">Project Dashboard</h2>
                  <p className="text-secondary mt-1 md:mt-2 font-light tracking-wide italic text-sm md:text-base">Curating moments into timeless legacies.</p>
                </div>
                <div className="flex flex-col md:flex-row gap-4 md:gap-6">
                  {isConnected ? (
                    <button 
                      onClick={() => {
                        if (window.confirm('Are you sure you want to unlink your Google Drive?')) {
                          disconnectDrive();
                        }
                      }}
                      className="flex items-center justify-center gap-2 px-6 py-3 bg-primary/10 border border-primary/20 rounded-full font-label text-[10px] uppercase tracking-widest text-primary hover:bg-error/10 hover:border-error/20 hover:text-error transition-all group"
                      title="Click to unlink Drive"
                    >
                      <span className="material-symbols-outlined text-base group-hover:hidden" style={{ fontVariationSettings: "'FILL' 1" }}>cloud_done</span>
                      <span className="material-symbols-outlined text-base hidden group-hover:block">cloud_off</span>
                      <span className="group-hover:hidden">Studio Drive Linked</span>
                      <span className="hidden group-hover:inline">Unlink Drive</span>
                    </button>
                  ) : (
                    <button 
                      onClick={connectDrive}
                      className="flex items-center justify-center gap-2 px-6 py-3 bg-surface-container border border-outline-variant/30 rounded-full font-label text-[10px] uppercase tracking-widest text-primary hover:bg-surface-container-high transition-all"
                    >
                      <span className="material-symbols-outlined text-base">cloud_upload</span>
                      Connect Google Drive
                    </button>
                  )}
                  <div className="relative w-full md:w-80">
                    <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-outline text-lg">search</span>
                    <input 
                      className="w-full pl-12 pr-4 py-3 bg-surface-container-low border-b border-outline-variant/40 focus:border-primary focus:ring-0 rounded-t-xl transition-all font-body text-sm tracking-wide outline-none" 
                      placeholder="Search projects..." 
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                </div>
              </header>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
                {filteredProjects.map((project, index) => (
                  <motion.div 
                    key={project.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    onClick={() => setSelectedProject(project)}
                    className={`group relative flex flex-col bg-surface-container-lowest rounded-2xl overflow-hidden shadow-premium border border-outline-variant/15 transition-all duration-500 hover:-translate-y-2 cursor-pointer ${index % 3 === 1 ? 'md:mt-8' : index % 3 === 2 ? 'lg:mt-4' : ''}`}
                  >
                    <div className="h-56 md:h-64 overflow-hidden relative">
                      <img 
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" 
                        src={project.thumbnail} 
                        alt={project.name} 
                      />
                      <div className="vellum-overlay absolute bottom-4 right-4 px-3 py-1.5 rounded-lg border border-outline-variant/10 backdrop-blur-md">
                        <span className="text-[9px] font-bold tracking-[0.2em] uppercase text-primary">{project.status}</span>
                      </div>
                      <button 
                        onClick={(e) => handleDeleteProject(e, project.id)}
                        className="absolute top-4 left-4 w-8 h-8 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-white/60 hover:text-error hover:bg-error/10 hover:border-error/20 transition-all opacity-0 group-hover:opacity-100"
                        title="Delete Project"
                      >
                        <span className="material-symbols-outlined text-sm">delete</span>
                      </button>
                    </div>
                    <div className="p-5 md:p-6 flex-grow flex flex-col">
                      <div className="flex justify-between items-start mb-3">
                        <h3 className="font-headline text-xl md:text-2xl text-on-surface line-clamp-1">{project.name}</h3>
                        <div 
                          onClick={(e) => handleDownload(e, project)}
                          className="gold-gradient p-2 rounded-full shadow-lg cursor-pointer transform active:scale-95 transition-all hover:scale-110 shrink-0"
                        >
                          <span className="material-symbols-outlined text-white text-lg md:text-xl">download</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 text-xs text-on-surface-variant mb-5 font-light">
                        <div className="flex items-center gap-1">
                          <span className="material-symbols-outlined text-sm">calendar_today</span>
                          <span>{project.date}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="material-symbols-outlined text-sm">photo_library</span>
                          <span>{project.totalPhotos} Assets</span>
                        </div>
                      </div>
                      <div className="mt-auto">
                        <div className="flex justify-between text-[9px] font-bold tracking-widest uppercase mb-2 text-secondary">
                          <span>Progress</span>
                          <span>{project.totalPhotos > 0 ? Math.round(((project.selected + project.rejected) / project.totalPhotos) * 100) : 0}%</span>
                        </div>
                        <div className="h-1 w-full bg-surface-container rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-primary" 
                            style={{ width: `${project.totalPhotos > 0 ? ((project.selected + project.rejected) / project.totalPhotos) * 100 : 0}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}

                <div 
                  onClick={() => setIsModalOpen(true)}
                  className="group flex flex-col items-center justify-center p-8 bg-surface-container-low border-2 border-dashed border-outline-variant/40 rounded-2xl h-[400px] md:h-[450px] transition-all hover:bg-surface-container hover:border-primary/40 cursor-pointer"
                >
                  <div className="w-14 h-14 md:w-16 md:h-16 rounded-full bg-white flex items-center justify-center shadow-sm mb-4 transition-transform group-hover:scale-110">
                    <span className="material-symbols-outlined text-2xl md:text-3xl text-primary">add</span>
                  </div>
                  <span className="font-headline text-lg md:text-xl text-on-surface-variant text-center">Create New Project</span>
                  <span className="text-[10px] uppercase tracking-[0.2em] text-outline mt-2 font-bold text-center">Initialize Client Gallery</span>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-8 md:space-y-12">
              <header className="flex items-center gap-4 md:gap-6">
                <button 
                  onClick={() => setSelectedProject(null)}
                  className="w-10 h-10 md:w-12 md:h-12 rounded-full border border-outline-variant/20 flex items-center justify-center text-primary hover:bg-surface-container transition-all"
                >
                  <span className="material-symbols-outlined">arrow_back</span>
                </button>
                <div>
                  <h2 className="font-headline text-2xl md:text-4xl text-on-surface">{selectedProject.name}</h2>
                  <div className="flex flex-wrap gap-x-4 gap-y-2 mt-2 items-center text-[10px] font-bold uppercase tracking-widest text-secondary">
                    <span>{selectedProject.date}</span>
                    <span className="hidden md:inline">&bull;</span>
                    <span>{selectedProject.totalPhotos} Assets</span>
                    <span className="hidden md:inline">&bull;</span>
                    <span className="text-primary">{selectedProject.status}</span>
                  </div>
                </div>
              </header>

              <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                <div className="lg:col-span-3 space-y-8">
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 md:gap-4">
                    {selectedProject.photos && selectedProject.photos.length > 0 ? (
                      selectedProject.photos.map((photo, i) => (
                        <motion.div 
                          key={photo.id}
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: i * 0.03 }}
                          className="aspect-square rounded-xl overflow-hidden shadow-sm border border-outline-variant/10 relative group"
                        >
                          <img src={photo.url} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" alt="Moment" />
                          <div className={`absolute top-2 right-2 px-2 py-0.5 rounded text-[8px] font-bold uppercase tracking-widest backdrop-blur-md ${photo.status === 'selected' ? 'bg-primary/80 text-white' : (photo.status === 'rejected' ? 'bg-error/80 text-white' : 'bg-black/20 text-white/60')}`}>
                            {photo.status || 'pending'}
                          </div>
                        </motion.div>
                      ))
                    ) : (
                      <div className="col-span-full py-20 flex flex-col items-center justify-center bg-surface-container-low rounded-2xl border-2 border-dashed border-outline-variant/20 italic text-secondary/60">
                        <span className="material-symbols-outlined text-4xl mb-2">image_not_supported</span>
                        <p>No photos uploaded yet.</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* PROJECT SIDEBAR */}
                <div className="space-y-6">
                  {/* Sticky Upload Controls */}
                  <div className="md:sticky md:top-24 bg-background/80 backdrop-blur-xl p-4 rounded-3xl border-2 border-primary/20 shadow-premium z-20 space-y-3">
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary text-center block">Import Assets</span>
                    <div className="flex gap-3">
                      <motion.div 
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => setIsAddPhotosOpen(true)}
                        className="flex-1 py-4 rounded-2xl bg-primary/5 border border-primary/20 flex flex-col items-center justify-center gap-1 cursor-pointer hover:bg-primary/10 transition-all group"
                      >
                        <span className="material-symbols-outlined text-primary group-hover:scale-110 transition-all font-light text-xl">cloud_sync</span>
                        <span className="text-[9px] font-bold uppercase tracking-widest text-primary">From Drive</span>
                      </motion.div>
                      <motion.div 
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => fileInputRef.current?.click()}
                        className="flex-1 py-4 rounded-2xl bg-primary/5 border border-primary/20 flex flex-col items-center justify-center gap-1 cursor-pointer hover:bg-primary/10 transition-all group"
                      >
                        <span className="material-symbols-outlined text-primary group-hover:scale-110 transition-all font-light text-xl">add_to_photos</span>
                        <span className="text-[9px] font-bold uppercase tracking-widest text-primary">From Device</span>
                      </motion.div>
                    </div>
                  </div>

                  <div className="glass-card p-6 rounded-2xl border border-outline-variant/10 shadow-premium">
                    <h4 className="font-headline text-lg text-on-surface mb-4 italic">Project Overview</h4>
                    <div className="space-y-4">
                      <div className="flex justify-between items-center pb-3 border-b border-outline-variant/10">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-secondary">Client Code</span>
                        <span className="font-body text-sm font-bold text-primary tracking-[0.2em]">{selectedProject.clientCode}</span>
                      </div>
                      <div className="flex justify-between items-center pb-3 border-b border-outline-variant/10">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-secondary">Total Assets</span>
                        <span className="font-body text-sm font-bold text-on-surface">{selectedProject.totalPhotos}</span>
                      </div>
                      <div className="flex justify-between items-center pb-3 border-b border-outline-variant/10">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-secondary">Selected</span>
                        <span className="font-body text-sm font-bold text-primary">{selectedProject.selected}</span>
                      </div>
                      <div className="flex justify-between items-center pb-4">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-secondary text-error">Rejected</span>
                        <span className="font-body text-sm font-bold text-error">{selectedProject.rejected}</span>
                      </div>
                      
                      {/* NEW: Authorized Emails Section */}
                      <div className="pt-2 pb-4 border-t border-outline-variant/10">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-secondary block mb-3">Authorized Access</span>
                        <div className="space-y-2">
                          {selectedProject.allowedEmails && selectedProject.allowedEmails.length > 0 ? (
                            selectedProject.allowedEmails.map(email => (
                              <div key={email} className="flex items-center gap-2 bg-surface-container-low px-3 py-2 rounded-xl border border-outline-variant/5">
                                <span className="material-symbols-outlined text-[12px] text-primary">verified_user</span>
                                <span className="text-[10px] font-medium text-on-surface truncate">{email}</span>
                              </div>
                            ))
                          ) : (
                            <span className="text-[9px] text-secondary/40 italic px-1">No emails authorized</span>
                          )}
                        </div>
                      </div>

                      <div className="pt-2">
                        {selectedProject.pending > 0 && (
                          <div className="flex items-center gap-2 mb-3 px-4 py-2 bg-error/5 rounded-lg border border-error/10">
                            <span className="material-symbols-outlined text-error text-xs">info</span>
                            <span className="text-[10px] text-error font-bold uppercase tracking-widest italic">Complete Tally to Unlock</span>
                          </div>
                        )}
                        <button 
                          onClick={(e) => handleDownload(e, selectedProject)}
                          disabled={selectedProject.pending > 0}
                          className={`w-full py-4 rounded-xl font-label text-[10px] uppercase tracking-widest shadow-lg flex items-center justify-center gap-2 transition-all ${selectedProject.pending > 0 ? 'bg-surface-container text-secondary/30 cursor-not-allowed' : 'gold-gradient text-white hover:scale-[1.02] active:scale-[0.98]'}`}
                        >
                          <span className="material-symbols-outlined text-sm">{selectedProject.pending > 0 ? 'lock_clock' : 'download_done'}</span>
                          {selectedProject.pending > 0 ? `Awaiting ${selectedProject.pending} Decisions` : 'Download Final Selection'}
                        </button>
                      </div>
                      <button 
                        onClick={(e) => handleDeleteProject(e, selectedProject.id)}
                        className="w-full mt-2 py-3 rounded-xl font-label text-[9px] uppercase tracking-widest text-secondary/40 hover:text-error hover:bg-error/5 transition-all flex items-center justify-center gap-2 border border-transparent hover:border-error/10"
                      >
                        <span className="material-symbols-outlined text-xs">delete_sweep</span>
                        Archive & Delete Project
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </main>
      )}

      {adminView === 'galleries' && <GalleriesPage projects={projects} />}
      {adminView === 'analytics' && <AnalyticsPage projects={projects} />}
      {adminView === 'profile' && (
        <ProfilePage 
          onLogout={onLogout} 
          user={user} 
          projects={projects} 
          userProfile={profile} 
          onUpdateProfile={setProfile}
          studioLogoProp={studioLogo}
          setStudioLogoProp={setStudioLogo}
          brandToneProp={brandTone}
          setBrandToneProp={setBrandTone}
        />
      )}

      <button 
        onClick={() => setIsModalOpen(true)}
        className="fixed bottom-24 right-6 md:bottom-8 md:right-8 z-50 w-14 h-14 md:w-16 md:h-16 rounded-full gold-gradient text-white shadow-premium flex items-center justify-center transition-transform hover:scale-110 active:scale-90"
      >
        <span className="material-symbols-outlined text-2xl md:text-3xl">add</span>
      </button>

      <CreateProjectModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        isConnected={isConnected}
        accessToken={accessToken}
        projects={projects}
        onSave={(newProject) => {
          if (onCreateProject) {
            onCreateProject(newProject);
          } else {
            setProjects([...projects, newProject]);
            localStorage.setItem('dreamy_projects', JSON.stringify([...projects, newProject]));
          }
        }}
      />

      <DriveSelectionModal 
        isOpen={isAddPhotosOpen}
        onClose={() => setIsAddPhotosOpen(false)}
        accessToken={accessToken}
        onImport={handleUpdateProjectPhotos}
      />

      <nav className="md:hidden fixed bottom-6 left-6 right-6 flex justify-around items-center h-16 px-4 bg-background/80 backdrop-blur-2xl rounded-full border border-outline-variant/20 shadow-premium z-50">
        <div 
          onClick={() => setAdminView('dashboard')}
          className={`flex flex-col items-center justify-center transition-transform cursor-pointer ${adminView === 'dashboard' ? 'text-primary scale-110' : 'text-on-surface/40 hover:text-primary'}`}
        >
          <span className="material-symbols-outlined text-xl" style={adminView === 'dashboard' ? { fontVariationSettings: "'FILL' 1" } : {}}>home</span>
          <span className="font-label text-[8px] font-semibold uppercase tracking-widest mt-1">Home</span>
        </div>
        <div 
          onClick={() => setAdminView('galleries')}
          className={`flex flex-col items-center justify-center transition-all cursor-pointer ${adminView === 'galleries' ? 'text-primary' : 'text-on-surface/40 hover:text-primary'}`}
        >
          <span className="material-symbols-outlined text-xl" style={adminView === 'galleries' ? { fontVariationSettings: "'FILL' 1" } : {}}>photo_library</span>
          <span className="font-label text-[8px] font-semibold uppercase tracking-widest mt-1">Galleries</span>
        </div>
        <div 
          onClick={() => setAdminView('analytics')}
          className={`flex flex-col items-center justify-center transition-all cursor-pointer ${adminView === 'analytics' ? 'text-primary' : 'text-on-surface/40 hover:text-primary'}`}
        >
          <span className="material-symbols-outlined text-xl" style={adminView === 'analytics' ? { fontVariationSettings: "'FILL' 1" } : {}}>analytics</span>
          <span className="font-label text-[8px] font-semibold uppercase tracking-widest mt-1">Analytics</span>
        </div>
        <div 
          onClick={() => setAdminView('profile')}
          className={`flex flex-col items-center justify-center transition-all cursor-pointer ${adminView === 'profile' ? 'text-primary' : 'text-on-surface/40 hover:text-primary'}`}
        >
          <span className="material-symbols-outlined text-xl" style={adminView === 'profile' ? { fontVariationSettings: "'FILL' 1" } : {}}>person</span>
          <span className="font-label text-[8px] font-semibold uppercase tracking-widest mt-1">Profile</span>
        </div>
      </nav>

      {/* Download Progress Overlay */}
      <AnimatePresence>
        {downloadingProject && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-on-surface/40 backdrop-blur-md"
            ></motion.div>
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative glass-card p-12 rounded-3xl w-full max-w-md shadow-premium border border-outline-variant/15 text-center"
            >
              <div className="relative w-24 h-24 mx-auto mb-8">
                <svg className="w-full h-full transform -rotate-90">
                  <circle
                    cx="48"
                    cy="48"
                    r="40"
                    stroke="currentColor"
                    strokeWidth="4"
                    fill="transparent"
                    className="text-primary/10"
                  />
                  <motion.circle
                    cx="48"
                    cy="48"
                    r="40"
                    stroke="currentColor"
                    strokeWidth="4"
                    fill="transparent"
                    strokeDasharray="251.2"
                    initial={{ strokeDashoffset: 251.2 }}
                    animate={{ strokeDashoffset: 0 }}
                    transition={{ duration: 2, ease: "easeInOut" }}
                    className="text-primary"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="material-symbols-outlined text-4xl text-primary animate-bounce">download</span>
                </div>
              </div>
              <h3 className="font-headline text-2xl text-on-surface mb-2 font-light italic">Bundling Master Files</h3>
              <p className="font-body text-[10px] uppercase tracking-[0.2em] text-secondary font-bold">
                Developing & Exporting {exportProgress.current} / {exportProgress.total} Assets
              </p>
              <div className="mt-8 h-1.5 w-full bg-surface-container rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${(exportProgress.current / exportProgress.total) * 100}%` }}
                  transition={{ type: "spring", stiffness: 50, damping: 20 }}
                  className="h-full gold-gradient shadow-[0_0_10px_rgba(212,175,55,0.4)]"
                ></motion.div>
              </div>
              <p className="mt-4 text-[9px] text-outline italic font-medium uppercase tracking-widest">
                Optimizing for High-Quality JPEG Master Print
              </p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AdminDashboard;

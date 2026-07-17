import React, { useState, useEffect, useRef } from 'react';
import { User, Trash2, Camera, Check, Edit2, X, MapPin, Lock } from 'lucide-react';
import { useHomeAssistant } from './HomeAssistantProvider';

const ProfileSettings = () => {
  const { entities } = useHomeAssistant();
  const [profiles, setProfiles] = useState([]);
  const [activeProfileId, setActiveProfileId] = useState(null);
  
  // Form state
  const [newProfileName, setNewProfileName] = useState('');
  const [newAvatar, setNewAvatar] = useState(null);
  const [newTrackingEntityId, setNewTrackingEntityId] = useState('');
  const [newPinCode, setNewPinCode] = useState('');
  const [editingProfileId, setEditingProfileId] = useState(null);
  
  // PIN Challenge state
  const [pinChallengeProfile, setPinChallengeProfile] = useState(null);
  const [enteredPin, setEnteredPin] = useState('');
  const [pinError, setPinError] = useState(false);

  // Crop state
  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [cropImageSrc, setCropImageSrc] = useState(null);
  const [cropZoom, setCropZoom] = useState(1);
  const [cropOffset, setCropOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  
  const fileInputRef = useRef(null);

  // Extract assignable trackers
  const trackerEntities = Object.keys(entities).filter(id => id.startsWith('device_tracker.') || id.startsWith('person.'));

  useEffect(() => {
    // Load profiles from localStorage
    const savedProfiles = localStorage.getItem('maya_profiles');
    const savedActive = localStorage.getItem('maya_active_profile');
    
    let loaded = [];
    if (savedProfiles) {
      loaded = JSON.parse(savedProfiles);
      // Migrate existing profiles to have a default PIN
      loaded = loaded.map(p => ({
        ...p,
        pinCode: p.pinCode || '0000'
      }));
    } else {
      // Default profile
      loaded = [{ id: 'default', name: 'Cédric', avatar: null, trackingEntityId: '', pinCode: '0000' }];
    }
    
    // Always resave to ensure migration is persisted
    localStorage.setItem('maya_profiles', JSON.stringify(loaded));
    setProfiles(loaded);
    
    if (savedActive) {
      setActiveProfileId(savedActive);
    } else {
      setActiveProfileId(loaded[0].id);
      localStorage.setItem('maya_active_profile', loaded[0].id);
    }
  }, []);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      setCropImageSrc(event.target.result);
      setCropZoom(1);
      setCropOffset({ x: 0, y: 0 });
      setCropModalOpen(true);
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsDataURL(file);
  };

  const handleMouseDown = (e) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - cropOffset.x, y: e.clientY - cropOffset.y });
  };
  
  const handleMouseMove = (e) => {
    if (!isDragging) return;
    setCropOffset({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y
    });
  };
  
  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleTouchStart = (e) => {
    setIsDragging(true);
    setDragStart({ x: e.touches[0].clientX - cropOffset.x, y: e.touches[0].clientY - cropOffset.y });
  };
  
  const handleTouchMove = (e) => {
    if (!isDragging) return;
    setCropOffset({
      x: e.touches[0].clientX - dragStart.x,
      y: e.touches[0].clientY - dragStart.y
    });
  };

  const handleCropSave = () => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const size = 200; // Output size 200x200
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      
      const viewerSize = 250;
      const scale = size / viewerSize;
      
      // Background
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, size, size);
      
      const imgRatio = img.width / img.height;
      let baseW = viewerSize;
      let baseH = viewerSize;
      if (imgRatio > 1) {
          baseH = viewerSize / imgRatio;
      } else {
          baseW = viewerSize * imgRatio;
      }
      
      const drawW = baseW * cropZoom;
      const drawH = baseH * cropZoom;
      const drawX = cropOffset.x + (viewerSize - drawW) / 2;
      const drawY = cropOffset.y + (viewerSize - drawH) / 2;
      
      ctx.drawImage(img, drawX * scale, drawY * scale, drawW * scale, drawH * scale);
      
      const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
      setNewAvatar(dataUrl);
      setCropModalOpen(false);
    };
    img.src = cropImageSrc;
  };

  const handleCancelEdit = () => {
    setEditingProfileId(null);
    setNewProfileName('');
    setNewAvatar(null);
    setNewTrackingEntityId('');
    setNewPinCode('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSaveProfile = () => {
    if (!newProfileName.trim() || newPinCode.length !== 4) return;

    if (editingProfileId) {
      const updatedProfiles = profiles.map(p => {
        if (p.id === editingProfileId) {
          return { ...p, name: newProfileName.trim(), avatar: newAvatar, trackingEntityId: newTrackingEntityId, pinCode: newPinCode };
        }
        return p;
      });
      setProfiles(updatedProfiles);
      localStorage.setItem('maya_profiles', JSON.stringify(updatedProfiles));
      
      if (activeProfileId === editingProfileId) {
        window.dispatchEvent(new Event('maya_profile_updated'));
      }
      
      handleCancelEdit();
    } else {
      const newProfile = {
        id: Date.now().toString(),
        name: newProfileName.trim(),
        avatar: newAvatar,
        trackingEntityId: newTrackingEntityId,
        pinCode: newPinCode
      };

      const updatedProfiles = [...profiles, newProfile];
      setProfiles(updatedProfiles);
      localStorage.setItem('maya_profiles', JSON.stringify(updatedProfiles));
      
      handleCancelEdit();
      // Auto-select but require PIN
      handleSelectProfile(newProfile.id);
    }
  };

  const handleSelectProfile = (id) => {
    if (editingProfileId) return; // Prevent selecting while editing
    if (id === activeProfileId) return; // Already active
    
    const profile = profiles.find(p => p.id === id);
    if (profile) {
      setPinChallengeProfile(profile);
      setEnteredPin('');
      setPinError(false);
    }
  };

  const handlePinSubmit = () => {
    if (enteredPin === pinChallengeProfile.pinCode) {
      // Success
      setActiveProfileId(pinChallengeProfile.id);
      localStorage.setItem('maya_active_profile', pinChallengeProfile.id);
      window.dispatchEvent(new Event('maya_profile_updated'));
      setPinChallengeProfile(null);
    } else {
      // Error
      setPinError(true);
      setEnteredPin('');
    }
  };

  const handleEditClick = (profile, e) => {
    e.stopPropagation();
    setEditingProfileId(profile.id);
    setNewProfileName(profile.name);
    setNewAvatar(profile.avatar);
    setNewTrackingEntityId(profile.trackingEntityId || '');
    setNewPinCode(profile.pinCode || '0000');
    
    // Smooth scroll to top to see the form
    const scrollContainer = e.target.closest('div[style*="overflow-y"]') || document.documentElement;
    if (scrollContainer) scrollContainer.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteProfile = (id, e) => {
    e.stopPropagation();
    if (profiles.length <= 1) return; // Need at least one
    
    const updatedProfiles = profiles.filter(p => p.id !== id);
    setProfiles(updatedProfiles);
    localStorage.setItem('maya_profiles', JSON.stringify(updatedProfiles));
    
    if (activeProfileId === id) {
      const newActive = updatedProfiles[0].id;
      setActiveProfileId(newActive);
      localStorage.setItem('maya_active_profile', newActive);
      window.dispatchEvent(new Event('maya_profile_updated'));
    }
    
    if (editingProfileId === id) {
      handleCancelEdit();
    }
  };

  const isFormValid = newProfileName.trim() && newPinCode.length === 4;

  return (
    <div style={{ padding: '1rem', position: 'relative' }}>
      <h2 style={{ marginBottom: '1.5rem', color: 'var(--text-primary)' }}>Gestion des Profils</h2>
      
      {/* Form Section */}
      <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '2rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          {editingProfileId ? 'Éditer le profil' : 'Nouveau Profil'}
          {editingProfileId && (
            <button onClick={handleCancelEdit} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.9rem' }}>
              <X size={16} /> Annuler
            </button>
          )}
        </h3>
        <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'flex-start', flexWrap: 'wrap' }}>
          
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
            <div 
              style={{
                width: '80px', height: '80px', borderRadius: '50%', background: 'rgba(255,255,255,0.1)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
                border: '2px dashed var(--glass-border)', cursor: 'pointer', position: 'relative'
              }}
              onClick={() => fileInputRef.current?.click()}
            >
              {newAvatar ? (
                <img src={newAvatar} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <Camera size={32} color="var(--text-secondary)" />
              )}
            </div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Photo</span>
            <input type="file" accept="image/*" ref={fileInputRef} onChange={handleFileChange} style={{ display: 'none' }} />
          </div>

          <div style={{ flex: 1, minWidth: '200px', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: '200px' }}>
                <label style={{ display: 'block', fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                  Nom du profil
                </label>
                <input 
                  type="text" 
                  value={newProfileName}
                  onChange={(e) => setNewProfileName(e.target.value)}
                  placeholder="Ex: Alice"
                  style={{
                    width: '100%', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid var(--glass-border)',
                    background: 'rgba(0,0,0,0.2)', color: 'var(--text-primary)', fontSize: '1rem'
                  }}
                />
              </div>

              <div style={{ flex: 1, minWidth: '120px' }}>
                <label style={{ display: 'block', fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                  Code PIN (4 chiffres)
                </label>
                <input 
                  type="password" 
                  inputMode="numeric"
                  maxLength={4}
                  value={newPinCode}
                  onChange={(e) => setNewPinCode(e.target.value.replace(/[^0-9]/g, ''))}
                  placeholder="0000"
                  style={{
                    width: '100%', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid var(--glass-border)',
                    background: 'rgba(0,0,0,0.2)', color: 'var(--text-primary)', fontSize: '1rem', letterSpacing: '0.2rem', textAlign: 'center'
                  }}
                />
              </div>

              <div style={{ flex: 1, minWidth: '200px' }}>
                <label style={{ display: 'block', fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                  Entité de présence (Optionnel)
                </label>
                <select 
                  value={newTrackingEntityId}
                  onChange={(e) => setNewTrackingEntityId(e.target.value)}
                  style={{
                    width: '100%', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid var(--glass-border)',
                    background: 'rgba(0,0,0,0.2)', color: 'var(--text-primary)', fontSize: '1rem', appearance: 'none'
                  }}
                >
                  <option value="">-- Aucune entité liée --</option>
                  {trackerEntities.map(id => {
                    const friendlyName = entities[id]?.attributes?.friendly_name || id;
                    return (
                      <option key={id} value={id}>
                        {friendlyName} ({id})
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>

            <button 
              onClick={handleSaveProfile}
              disabled={!isFormValid}
              className="glass-button"
              style={{ 
                padding: '0.75rem 1.5rem', background: isFormValid ? 'var(--accent-cyan)' : 'rgba(255,255,255,0.05)',
                color: isFormValid ? '#000' : 'var(--text-secondary)', alignSelf: 'flex-start', fontWeight: 600, marginTop: '0.5rem'
              }}
            >
              {editingProfileId ? 'Enregistrer les modifications' : 'Ajouter le profil'}
            </button>
          </div>
        </div>
      </div>

      {/* Profile List */}
      <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem' }}>Profils Existants</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem' }}>
        {profiles.map(profile => {
          const isActive = profile.id === activeProfileId;
          const isEditing = profile.id === editingProfileId;
          
          let presenceStatus = null;
          let presenceBorder = isActive ? '2px solid var(--accent-cyan)' : '1px solid transparent';
          if (profile.trackingEntityId && entities[profile.trackingEntityId]) {
            const state = entities[profile.trackingEntityId].state;
            if (state === 'home') {
              presenceStatus = 'À la maison';
            } else if (state === 'not_home') {
              presenceStatus = 'Absent';
            } else {
              presenceStatus = state;
            }
            presenceBorder = (state === 'home') ? '2px solid var(--accent-green)' : '2px solid var(--accent-red)';
          }
          
          return (
            <div 
              key={profile.id}
              onClick={() => handleSelectProfile(profile.id)}
              className="glass-panel"
              style={{
                padding: '1.5rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem',
                cursor: editingProfileId || isActive ? 'default' : 'pointer', 
                border: isActive ? '2px solid var(--accent-cyan)' : (isEditing ? '2px solid var(--text-secondary)' : '1px solid var(--glass-border)'),
                background: isActive ? 'rgba(6, 182, 212, 0.1)' : 'var(--glass-bg)',
                position: 'relative', transition: 'all 0.3s',
                opacity: editingProfileId && !isEditing ? 0.5 : 1
              }}
            >
              {isActive && (
                <div style={{ position: 'absolute', top: '0.5rem', left: '0.5rem', background: 'var(--accent-cyan)', borderRadius: '50%', padding: '2px', color: '#000' }}>
                  <Check size={16} />
                </div>
              )}
              
              <div style={{ position: 'absolute', top: '0.5rem', right: '0.5rem', display: 'flex', gap: '0.5rem' }}>
                <button 
                  onClick={(e) => handleEditClick(profile, e)}
                  style={{ background: 'rgba(0,0,0,0.3)', border: 'none', color: isEditing ? 'var(--accent-cyan)' : 'var(--text-secondary)', cursor: 'pointer', padding: '0.4rem', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s' }}
                  title="Éditer"
                >
                  <Edit2 size={16} />
                </button>
                {profiles.length > 1 && (
                  <button 
                    onClick={(e) => handleDeleteProfile(profile.id, e)}
                    style={{ background: 'rgba(0,0,0,0.3)', border: 'none', color: 'var(--accent-red)', cursor: 'pointer', padding: '0.4rem', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s' }}
                    title="Supprimer"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>

              <div style={{ 
                width: '80px', height: '80px', borderRadius: '50%', overflow: 'hidden',
                background: 'rgba(0,0,0,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                border: presenceBorder,
                marginTop: '1rem'
              }}>
                {profile.avatar ? (
                  <img src={profile.avatar} alt={profile.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <User size={32} color={isActive ? "var(--accent-cyan)" : "var(--text-secondary)"} />
                )}
              </div>
              
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontWeight: 600, fontSize: '1.1rem', color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                  {profile.name} {!isActive && <Lock size={14} color="var(--text-secondary)" />}
                </div>
                {presenceStatus && (
                  <div style={{ 
                    marginTop: '0.5rem', 
                    fontSize: '0.8rem', 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center', 
                    gap: '0.25rem',
                    color: presenceStatus === 'À la maison' ? 'var(--accent-green)' : 'var(--text-secondary)',
                    background: 'rgba(0,0,0,0.2)',
                    padding: '0.25rem 0.5rem',
                    borderRadius: '100px'
                  }}>
                    <MapPin size={12} /> {presenceStatus}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* PIN Challenge Modal */}
      {pinChallengeProfile && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(10px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000
        }}>
          <div className="glass-panel" style={{
            padding: '2rem', width: '90%', maxWidth: '350px',
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.5rem',
            border: '1px solid var(--accent-cyan)'
          }}>
            <div style={{ width: '64px', height: '64px', borderRadius: '50%', overflow: 'hidden', border: '2px solid var(--accent-cyan)' }}>
               {pinChallengeProfile.avatar ? (
                <img src={pinChallengeProfile.avatar} alt={pinChallengeProfile.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <div style={{ width: '100%', height: '100%', background: 'rgba(0,0,0,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <User size={32} color="var(--accent-cyan)" />
                </div>
              )}
            </div>
            
            <h3 style={{ fontSize: '1.2rem', textAlign: 'center' }}>
              Entrez le code PIN de <br/>
              <span style={{ color: 'var(--accent-cyan)' }}>{pinChallengeProfile.name}</span>
            </h3>

            <div>
              <input 
                type="password"
                inputMode="numeric"
                maxLength={4}
                autoFocus
                value={enteredPin}
                onChange={(e) => {
                  setEnteredPin(e.target.value.replace(/[^0-9]/g, ''));
                  setPinError(false);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handlePinSubmit();
                }}
                style={{
                  width: '100%', padding: '1rem', borderRadius: '8px',
                  background: 'rgba(0,0,0,0.3)', border: pinError ? '2px solid var(--accent-red)' : '2px solid var(--glass-border)',
                  color: '#fff', fontSize: '2rem', letterSpacing: '0.5rem', textAlign: 'center',
                  outline: 'none', transition: 'all 0.2s'
                }}
              />
              {pinError && (
                <div style={{ color: 'var(--accent-red)', fontSize: '0.85rem', textAlign: 'center', marginTop: '0.5rem' }}>
                  Code PIN incorrect
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: '1rem', width: '100%' }}>
              <button 
                onClick={() => setPinChallengeProfile(null)}
                className="glass-button"
                style={{ flex: 1, padding: '0.75rem', background: 'rgba(255,255,255,0.05)', color: 'var(--text-primary)' }}
              >
                Annuler
              </button>
              <button 
                onClick={handlePinSubmit}
                disabled={enteredPin.length !== 4}
                className="glass-button"
                style={{ flex: 1, padding: '0.75rem', background: enteredPin.length === 4 ? 'var(--accent-cyan)' : 'rgba(255,255,255,0.05)', color: enteredPin.length === 4 ? '#000' : 'var(--text-secondary)' }}
              >
                Valider
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Crop Modal */}
      {cropModalOpen && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(10px)',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000
        }}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleMouseUp}
        >
          <div className="glass-panel" style={{
            padding: '2rem', width: '90%', maxWidth: '400px',
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem',
          }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: 0, fontSize: '1.2rem' }}>Ajuster la photo</h3>
            <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-secondary)', textAlign: 'center' }}>
              Glissez l'image pour la centrer sur le visage, et utilisez le curseur pour zoomer.
            </p>
            
            <div 
              style={{
                width: '250px', height: '250px', borderRadius: '50%',
                background: '#000', overflow: 'hidden',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: isDragging ? 'grabbing' : 'grab',
                border: '2px solid var(--accent-cyan)'
              }}
              onMouseDown={handleMouseDown}
              onTouchStart={handleTouchStart}
            >
               <img 
                 src={cropImageSrc} 
                 alt="Crop preview" 
                 draggable={false}
                 style={{ 
                   maxWidth: '100%', maxHeight: '100%', 
                   transform: `translate(${cropOffset.x}px, ${cropOffset.y}px) scale(${cropZoom})`,
                   transformOrigin: 'center',
                   pointerEvents: 'none'
                 }} 
               />
            </div>
            
            <div style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '1rem' }}>
               <span style={{ fontSize: '1.2rem' }}>-</span>
               <input 
                 type="range" 
                 min="1" max="5" step="0.05" 
                 value={cropZoom} 
                 onChange={(e) => setCropZoom(parseFloat(e.target.value))} 
                 style={{ flex: 1 }}
               />
               <span style={{ fontSize: '1.2rem' }}>+</span>
            </div>
            
            <div style={{ display: 'flex', gap: '1rem', width: '100%', marginTop: '1rem' }}>
              <button 
                onClick={() => setCropModalOpen(false)}
                className="glass-button"
                style={{ flex: 1, padding: '0.75rem', background: 'rgba(255,255,255,0.05)' }}
              >
                Annuler
              </button>
              <button 
                onClick={handleCropSave}
                className="glass-button"
                style={{ flex: 1, padding: '0.75rem', background: 'var(--accent-cyan)', color: '#000', fontWeight: 'bold' }}
              >
                Valider
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfileSettings;

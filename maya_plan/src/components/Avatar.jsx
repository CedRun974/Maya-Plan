import React, { useState, useEffect } from 'react';

const Avatar = () => {
  const [profileName, setProfileName] = useState('Cédric');

  useEffect(() => {
    const loadProfile = () => {
      const activeId = localStorage.getItem('maya_active_profile');
      const savedProfiles = localStorage.getItem('maya_profiles');
      if (activeId && savedProfiles) {
        const profiles = JSON.parse(savedProfiles);
        const active = profiles.find(p => p.id === activeId);
        if (active) setProfileName(active.name);
      }
    };
    loadProfile();
    window.addEventListener('maya_profile_updated', loadProfile);
    return () => window.removeEventListener('maya_profile_updated', loadProfile);
  }, []);

  return (
    <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      
      {/* Background glow for Avatar */}
      <div className="animate-glow" style={{
        position: 'absolute',
        width: '150px',
        height: '150px',
        background: 'radial-gradient(circle, rgba(20, 184, 166, 0.4), transparent 60%)',
        borderRadius: '50%',
        zIndex: 0
      }} />

      <img 
        src="/maya_avatar.png" 
        alt="Maya Avatar" 
        className="animate-float"
        style={{ 
          width: '140px', 
          height: '140px', 
          objectFit: 'cover',
          borderRadius: '50%',
          zIndex: 1,
          border: '2px solid rgba(255, 255, 255, 0.1)',
          boxShadow: '0 0 40px rgba(6, 182, 212, 0.3)'
        }} 
      />

      <div className="glass-panel" style={{
        position: 'absolute',
        top: '10%',
        right: '-140px',
        padding: '0.75rem',
        width: '200px',
        zIndex: 2,
        borderBottomLeftRadius: '0px',
        boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
        border: '1px solid rgba(20, 184, 166, 0.3)'
      }}>
        <p style={{ fontSize: '0.8rem', lineHeight: '1.4', color: 'var(--text-primary)' }}>
          Bonjour {profileName} ! Je suis Maya,<br/>
          ton assistante intelligente.<br/>
          Simplifions ta vie ensemble !
        </p>
      </div>

    </div>
  );
};

export default Avatar;

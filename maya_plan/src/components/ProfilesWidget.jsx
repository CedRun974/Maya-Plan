import React, { useState, useEffect } from 'react';
import { useHomeAssistant } from './HomeAssistantProvider';
import { Users, X, MapPin } from 'lucide-react';

const ProfilesWidget = () => {
  const { entities, connected } = useHomeAssistant();
  const [allProfiles, setAllProfiles] = useState([]);
  const [enabled, setEnabled] = useState(true);
  const [selectedProfile, setSelectedProfile] = useState(null);

  useEffect(() => {
    const checkEnabled = () => {
      const savedProfiles = localStorage.getItem('maya_widget_profiles');
      setEnabled(savedProfiles !== 'false');
    };
    checkEnabled();
    window.addEventListener('maya_widgets_updated', checkEnabled);
    return () => window.removeEventListener('maya_widgets_updated', checkEnabled);
  }, []);

  useEffect(() => {
    const loadProfile = () => {
      const savedProfiles = localStorage.getItem('maya_profiles');
      if (savedProfiles) {
        setAllProfiles(JSON.parse(savedProfiles));
      }
    };
    loadProfile();
    window.addEventListener('maya_profile_updated', loadProfile);
    return () => window.removeEventListener('maya_profile_updated', loadProfile);
  }, []);

  if (!enabled || !connected || allProfiles.length === 0) return null;

  return (
    <>
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '0.5rem',
        padding: '1.25rem',
        background: 'rgba(15, 23, 42, 0.6)',
        borderRadius: '24px',
        border: '1px solid var(--glass-border)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        pointerEvents: 'auto',
        color: 'white',
        width: '165px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.5rem' }}>
          <Users size={18} color="var(--accent-cyan)" />
          <h3 style={{ margin: 0, fontSize: '1rem', color: 'var(--text-primary)' }}>Famille</h3>
        </div>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {allProfiles.map(p => {
            let isHome = false;
            let isAbsent = false;
            let entityState = null;
            if (p.trackingEntityId && entities[p.trackingEntityId]) {
              entityState = entities[p.trackingEntityId].state;
              isHome = entityState === 'home';
              isAbsent = !isHome;
            }
            const statusColor = isHome ? 'var(--accent-cyan)' : (isAbsent ? '#ef4444' : 'var(--text-secondary)');
            
            let statusText = 'Inconnu';
            if (isHome) {
              statusText = 'Présent(e)';
            } else if (entityState === 'not_home') {
              statusText = 'Absent(e)';
            } else if (entityState) {
              statusText = entityState;
            }

            return (
              <div 
                key={p.id} 
                onClick={() => setSelectedProfile(p)}
                style={{ display: 'flex', alignItems: 'center', gap: '1rem', cursor: 'pointer' }}
                title="Cliquer pour voir la position"
              >
                <div style={{ position: 'relative' }}>
                  {p.avatar ? (
                    <img src={p.avatar} alt={p.name} style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }} />
                  ) : (
                    <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '1rem', fontWeight: 'bold' }}>
                      {p.name ? p.name.charAt(0).toUpperCase() : '?'}
                    </div>
                  )}
                  <div style={{
                    position: 'absolute', bottom: '0', right: '0', width: '12px', height: '12px',
                    borderRadius: '50%', background: statusColor, border: '2px solid rgba(15, 23, 42, 1)'
                  }} />
                </div>
                <div style={{ flex: 1, overflow: 'hidden' }}>
                  <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {p.name}
                  </p>
                  <p style={{ margin: 0, fontSize: '0.8rem', color: statusColor }}>
                    {statusText}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {selectedProfile && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0, 0, 0, 0.5)',
          backdropFilter: 'blur(4px)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          pointerEvents: 'auto'
        }} onClick={() => setSelectedProfile(null)}>
          <div style={{
            background: 'rgba(15, 23, 42, 0.9)',
            border: '1px solid var(--glass-border)',
            borderRadius: '24px',
            width: '95%',
            maxWidth: '900px',
            padding: '1.5rem',
            color: 'white',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)'
          }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <MapPin size={20} color="var(--accent-cyan)" />
                Position de {selectedProfile.name}
              </h3>
              <button onClick={() => setSelectedProfile(null)} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}>
                <X size={24} />
              </button>
            </div>
            
            <div style={{ height: '70vh', maxHeight: '700px', minHeight: '400px', width: '100%', background: 'rgba(255,255,255,0.05)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
              {(() => {
                const entity = entities[selectedProfile.trackingEntityId];
                const lat = entity?.attributes?.latitude;
                const lon = entity?.attributes?.longitude;
                if (lat && lon) {
                  return (
                    <iframe
                      width="100%"
                      height="100%"
                      frameBorder="0"
                      scrolling="no"
                      marginHeight="0"
                      marginWidth="0"
                      src={`https://maps.google.com/maps?q=${lat},${lon}&t=k&z=16&output=embed`}
                      style={{ border: 'none' }}
                    />
                  );
                } else {
                  return (
                    <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '2rem' }}>
                      Position géographique inconnue ou non partagée pour cet utilisateur.
                    </p>
                  );
                }
              })()}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ProfilesWidget;
